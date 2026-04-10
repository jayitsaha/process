const Claim = require('../models/Claim');
const ClaimDocument = require('../models/ClaimDocument');
const ClaimActivity = require('../models/ClaimActivity');
const PolicyConfig = require('../models/PolicyConfig');
const aiService = require('./aiService');
const { autoAssignClaim } = require('./autoAssignment');
const socketEmitter = require('./socketEmitter');

const fs = require('fs');
const logFile = require('path').join(__dirname, '..', '..', 'pipeline.log');
function plog(msg) { const ts = new Date().toISOString(); const line = `[${ts}] ${msg}\n`; fs.appendFileSync(logFile, line); console.log(line.trim()); }

async function runClaimPipeline(claimId) {
  plog(`Pipeline started for claim ${claimId}`);
  try {
    const claim = await Claim.findById(claimId);
    if (!claim) throw new Error('Claim not found');

    // Set status to ai_processing
    const oldStatus = claim.status;
    claim.status = 'ai_processing';
    claim.aiResults = claim.aiResults || {};
    claim.aiResults.pipelineStartedAt = new Date();
    await claim.save();

    socketEmitter.emitProcessingStarted(claim);
    await ClaimActivity.create({
      claimId: claim._id,
      activityType: 'ai_pipeline_started',
      details: { fromStatus: oldStatus }
    });

    // Get documents
    const documents = await ClaimDocument.find({ claimId: claim._id });
    const documentPaths = documents.map(d => d.filePath).filter(Boolean);

    // Get policy config
    let policyConfigId = null;
    if (claim.policyProductId) {
      const config = await PolicyConfig.findOne({ policyProductId: claim.policyProductId, isActive: true });
      if (config) policyConfigId = config._id.toString();
    }

    // Run AI pipeline
    let pipelineResult;
    try {
      const result = await aiService.runPipeline(
        claimId.toString(), documentPaths, claim.phase, policyConfigId,
        { patientInfo: claim.patientInfo, clinicalInfo: claim.clinicalInfo, financialInfo: claim.financialInfo, phase: claim.phase, hospitalId: claim.hospitalId?.toString() },
        claim.memberId?.toString(), claim.hospitalId?.toString()
      );
      pipelineResult = result.data;
      plog(`Got AI result: omniOcr=${!!pipelineResult?.omniOcr}, policy=${!!pipelineResult?.policyBrain}, fraud=${!!pipelineResult?.fraudShield}`);
    } catch (error) {
      plog(`AI service call ERROR: ${error.message}`);
      claim.status = 'ready_for_review';
      claim.aiResults.pipelineCompletedAt = new Date();
      await claim.save();
      await ClaimActivity.create({
        claimId: claim._id,
        activityType: 'ai_pipeline_completed',
        details: { error: error.message, status: 'error' }
      });
      await autoAssignClaim(claim);
      socketEmitter.emitProcessingCompleted(claim);
      return claim;
    }

    // Helper: remove undefined/null values from an object to prevent Mongoose cast errors
    function cleanObj(obj) {
      if (!obj || typeof obj !== 'object') return obj;
      const cleaned = {};
      for (const [key, val] of Object.entries(obj)) {
        if (val !== undefined && val !== null && val !== 'undefined') {
          cleaned[key] = val;
        }
      }
      return cleaned;
    }

    // Update claim with AI results
    if (pipelineResult.omniOcr) {
      claim.aiResults.omniOcr = pipelineResult.omniOcr;
      // Update patient/clinical/financial from OCR if not already set
      const extracted = pipelineResult.omniOcr.extractedData || {};
      if (extracted.patientInfo && !claim.patientInfo?.name) {
        claim.patientInfo = { ...(claim.patientInfo || {}), ...cleanObj(extracted.patientInfo) };
      }
      if (extracted.clinicalInfo) {
        claim.clinicalInfo = { ...(claim.clinicalInfo || {}), ...cleanObj(extracted.clinicalInfo) };
      }
      if (extracted.financialInfo) {
        const cleanFinancial = cleanObj(extracted.financialInfo);
        // Only merge simple fields, skip nested objects that may cause cast issues
        if (cleanFinancial.estimatedAmount) claim.financialInfo = { ...(claim.financialInfo || {}), estimatedAmount: cleanFinancial.estimatedAmount };
        if (cleanFinancial.claimedAmount) claim.financialInfo = { ...(claim.financialInfo || {}), claimedAmount: cleanFinancial.claimedAmount };
        if (cleanFinancial.totalAmount) claim.financialInfo = { ...(claim.financialInfo || {}), estimatedAmount: cleanFinancial.totalAmount };
        if (cleanFinancial.lineItems && Array.isArray(cleanFinancial.lineItems)) {
          claim.financialInfo = claim.financialInfo || {};
          claim.financialInfo.lineItems = cleanFinancial.lineItems;
        }
      }
    }
    if (pipelineResult.docComplete) {
      claim.aiResults.docComplete = pipelineResult.docComplete;
      // Update ClaimDocument records with classification results
      try {
        const classifiedDocs = pipelineResult.docComplete.classifiedDocuments || [];
        for (const classified of classifiedDocs) {
          const docType = classified.documentType || classified.classifiedType;
          const confidence = classified.confidence || classified.classificationConfidence;
          if (docType && docType !== 'unclassified') {
            // Match by index — documents were sent in the same order
            const docIndex = classifiedDocs.indexOf(classified);
            if (documents[docIndex]) {
              await ClaimDocument.findByIdAndUpdate(documents[docIndex]._id, {
                documentType: docType,
                classificationConfidence: confidence,
              });
            }
          }
        }
      } catch (classErr) {
        console.log('[Pipeline] Error updating doc classifications:', classErr.message);
      }
    }
    if (pipelineResult.policyBrain) claim.aiResults.policyBrain = pipelineResult.policyBrain;
    if (pipelineResult.fraudShield) claim.aiResults.fraudShield = pipelineResult.fraudShield;
    if (pipelineResult.summary) claim.aiResults.summary = pipelineResult.summary;
    if (pipelineResult.recommendation) claim.aiResults.recommendation = pipelineResult.recommendation;
    claim.aiResults.pipelineCompletedAt = new Date();
    claim.aiResults.totalLatencyMs = pipelineResult.totalLatencyMs;

    // Determine status based on AI results
    const missingDocs = pipelineResult.docComplete?.missingDocuments || [];
    const fraudScore = pipelineResult.fraudShield?.riskScore || 0;
    const insurerSettings = claim.insurerId ? await require('../models/Insurer').findById(claim.insurerId) : null;
    const escalationThreshold = insurerSettings?.settings?.minFraudScoreForEscalation || 70;

    if (missingDocs.length > 0 && pipelineResult.docComplete?.completenessScore < 60) {
      claim.status = 'pending_docs';
    } else if (fraudScore >= escalationThreshold) {
      claim.status = 'escalated';
      claim.tags = [...new Set([...(claim.tags || []), 'fraud_flagged'])];
    } else {
      claim.status = 'ready_for_review';
    }

    // Set SLA for pre-auth (1 hour)
    if (claim.phase === 'pre_auth' && !claim.sla?.deadline) {
      claim.sla = {
        deadline: new Date(Date.now() + 60 * 60 * 1000),
        isBreached: false
      };
    }

    // Use findByIdAndUpdate to avoid Mongoose VersionError from concurrent modifications
    plog(`Saving claim ${claimId} with status ${claim.status}`);
    await Claim.findByIdAndUpdate(claimId, {
      $set: {
        status: claim.status,
        aiResults: claim.aiResults,
        patientInfo: claim.patientInfo,
        clinicalInfo: claim.clinicalInfo,
        financialInfo: claim.financialInfo,
        sla: claim.sla,
        tags: claim.tags,
        assignedProcessorId: claim.assignedProcessorId,
        assignedAt: claim.assignedAt,
      }
    });
    // Re-fetch for downstream use
    const savedClaim = await Claim.findById(claimId);
    Object.assign(claim, savedClaim.toObject());
    plog(`Claim saved successfully`);

    // Log activity
    await ClaimActivity.create({
      claimId: claim._id,
      activityType: 'ai_pipeline_completed',
      details: {
        status: claim.status,
        fraudScore,
        completenessScore: pipelineResult.docComplete?.completenessScore,
        recommendation: pipelineResult.recommendation?.action
      }
    });

    // Auto-assign
    if (claim.status === 'ready_for_review' || claim.status === 'escalated') {
      await autoAssignClaim(claim);
    }

    socketEmitter.emitProcessingCompleted(claim);
    socketEmitter.emitStatusChanged(claim, 'ai_processing', claim.status);

    return claim;
  } catch (error) {
    plog(`PIPELINE FATAL ERROR: ${error.message}\n${error.stack}`);
    throw error;
  }
}

module.exports = { runClaimPipeline };
