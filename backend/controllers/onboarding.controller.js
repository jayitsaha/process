const axios = require('axios');
const fs = require('fs');
const OnboardingSession = require('../models/OnboardingSession');
const Insurer = require('../models/Insurer');
const PolicyProduct = require('../models/PolicyProduct');
const PolicyConfig = require('../models/PolicyConfig');
const Member = require('../models/Member');
const ApiResponse = require('../utils/apiResponse');
const { AI_SERVICE_URL } = require('../config/env');

// ---------- listSessions ----------
exports.listSessions = async (req, res) => {
  try {
    const filter = {};
    if (req.query.insurerId) filter.insurerId = req.query.insurerId;
    if (req.user.role === 'insurer_admin') filter.userId = req.user._id;
    const sessions = await OnboardingSession.find(filter)
      .populate('insurerId', 'name')
      .populate('policyProductId', 'name')
      .sort({ createdAt: -1 });
    return ApiResponse.success(res, sessions);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- startSession ----------
exports.startSession = async (req, res) => {
  try {
    const insurerId = req.body.insurerId || req.user.insurerId || undefined;

    const session = await OnboardingSession.create({
      insurerId: insurerId || undefined,
      userId: req.user._id,
      status: 'in_progress',
      currentStep: 'company_details',
      chatHistory: [
        {
          role: 'assistant',
          content: 'Welcome to ClaimFlow AI onboarding! I\'ll help you set up a new insurer on our platform. Let\'s start with the company details. What is the name of the insurance company?',
          timestamp: new Date(),
        },
      ],
    });

    // Link session to insurer if provided
    if (insurerId) {
      await Insurer.findByIdAndUpdate(insurerId, { onboardingSessionId: session._id });
    }

    return ApiResponse.success(res, session, 'Onboarding session started', 201);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- chat ----------
exports.chat = async (req, res) => {
  try {
    const { message } = req.body;
    const session = await OnboardingSession.findById(req.params.sessionId);
    if (!session) return ApiResponse.error(res, 'Session not found', 404);
    if (session.status === 'completed') {
      return ApiResponse.error(res, 'Session is already completed', 400);
    }

    // Add user message
    session.chatHistory.push({
      role: 'user',
      content: message,
      timestamp: new Date(),
    });

    // Proxy to AI service for conversational onboarding
    let assistantMessage = '';
    let metadata = {};

    try {
      const aiResponse = await axios.post(`${AI_SERVICE_URL}/api/ai/chat/onboarding`, {
        messages: session.chatHistory.slice(-10).map((m) => ({
          role: m.role,
          content: m.content,
        })),
        currentStep: session.currentStep,
        extractedData: session.extractedData,
      });

      assistantMessage = aiResponse.data?.data?.message || aiResponse.data?.response || 'I understand. Could you provide more details?';
      metadata = aiResponse.data?.data?.metadata || aiResponse.data?.metadata || {};

      // Update extracted data if AI returned any
      if (aiResponse.data.extractedData) {
        const currentData = session.extractedData || {};
        session.extractedData = {
          ...currentData.toObject ? currentData.toObject() : currentData,
          ...aiResponse.data.extractedData,
        };
      }

      // Step advancement
      if (aiResponse.data.nextStep && aiResponse.data.nextStep !== session.currentStep) {
        session.currentStep = aiResponse.data.nextStep;
        metadata.stepAdvanced = true;
      }
    } catch (aiErr) {
      console.error('AI onboarding chat error:', aiErr.message);
      assistantMessage = 'I apologize, I\'m having trouble processing that. Could you please rephrase or provide the information again?';
    }

    session.chatHistory.push({
      role: 'assistant',
      content: assistantMessage,
      timestamp: new Date(),
      metadata,
    });

    await session.save();

    return ApiResponse.success(res, {
      message: assistantMessage,
      currentStep: session.currentStep,
      extractedData: session.extractedData,
      metadata,
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- getSession ----------
exports.getSession = async (req, res) => {
  try {
    const session = await OnboardingSession.findById(req.params.sessionId)
      .populate('insurerId')
      .populate('policyProductId');

    if (!session) return ApiResponse.error(res, 'Session not found', 404);

    return ApiResponse.success(res, session);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- uploadPolicy ----------
exports.uploadPolicy = async (req, res) => {
  try {
    const session = await OnboardingSession.findById(req.params.sessionId);
    if (!session) return ApiResponse.error(res, 'Session not found', 404);

    if (!req.file) return ApiResponse.error(res, 'No policy PDF uploaded', 400);

    // If session doesn't have an insurerId yet, use the logged-in user's insurerId
    if (!session.insurerId && req.user.insurerId) {
      session.insurerId = req.user.insurerId;
      await session.save();
    }
    if (!session.insurerId) {
      return ApiResponse.error(res, 'Insurer must be set before uploading a policy. Please provide company details first.', 400);
    }

    // Create policy product
    const policy = await PolicyProduct.create({
      insurerId: session.insurerId,
      name: req.body.policyName || 'Uploaded Policy',
      policyType: req.body.policyType || 'individual',
      policyPdfPath: req.file.path,
      policyPdfOriginalName: req.file.originalname,
      status: 'extracting',
    });

    session.policyProductId = policy._id;
    session.currentStep = 'rule_review';
    session.chatHistory.push({
      role: 'system',
      content: `Policy PDF "${req.file.originalname}" uploaded. Extraction in progress...`,
      timestamp: new Date(),
    });
    await session.save();

    // Trigger AI extraction in background
    const sessionId = session._id;
    const policyId = policy._id;
    const insurerId = session.insurerId;
    const filePath = req.file.path;

    setImmediate(async () => {
      try {
        console.log(`[Onboarding] Starting policy extraction for session ${sessionId}, file: ${filePath}`);
        const response = await axios.post(`${AI_SERVICE_URL}/api/ai/policy/extract-rules`, {
          filePath,
        });

        console.log(`[Onboarding] Extraction response success: ${response.data?.success}, has rules: ${!!response.data?.data?.rules}`);

        const rules = response.data?.data?.rules;
        if (rules) {
          const config = await PolicyConfig.create({
            policyProductId: policyId,
            insurerId: insurerId,
            version: 1,
            isActive: true,
            rules: rules,
            rawExtractionJson: response.data.data,
          });

          await PolicyProduct.findByIdAndUpdate(policyId, { status: 'review' });

          // Re-fetch session fresh from DB to avoid stale doc issues
          const freshSession = await OnboardingSession.findById(sessionId);
          if (freshSession) {
            freshSession.extractedData = {
              ...(freshSession.extractedData || {}),
              policyRules: rules,
            };
            // Build a formatted summary of extracted rules
            const tiers = (rules.sumInsuredTiers || []).map(t => `Rs ${(t.maxAmount || t.minAmount || 0).toLocaleString('en-IN')}`).join(', ');
            const exclusionCount = (rules.exclusions || []).length;
            const subLimitItems = (rules.subLimits || []).map(s => `${s.procedureCategory}: Rs ${(s.maxAmount || 0).toLocaleString('en-IN')}`).join(', ');
            const waitingItems = (rules.waitingPeriods || []).map(w => `${w.condition}: ${w.durationMonths} months`).join(', ');
            const roomRentItems = (rules.roomRentLimits || []).map(r => `${r.tierName}: ${r.limitType === 'percentage' ? r.value + '% of SI' : r.limitType === 'no_limit' || r.limitType === 'none' ? 'No limit' : 'Rs ' + (r.value || 0).toLocaleString('en-IN')}`).join(', ');

            const summary = `I've successfully extracted the policy rules. Here's what I found:\n\n` +
              `**Sum Insured Tiers:** ${tiers || 'Not specified'}\n\n` +
              `**Room Rent Limits:** ${roomRentItems || 'Not specified'}\n\n` +
              `**Sub-Limits:** ${subLimitItems || 'None'}\n\n` +
              `**Waiting Periods:** ${waitingItems || 'None'}\n\n` +
              `**Exclusions:** ${exclusionCount} items found\n\n` +
              `**Co-Pay Rules:** ${(rules.coPay || []).length} rules\n\n` +
              `Please review the above details. Type **"confirm"** if everything looks correct, or let me know what needs to be changed.`;

            freshSession.chatHistory.push({
              role: 'assistant',
              content: summary,
              timestamp: new Date(),
              metadata: { extractionComplete: true, configId: config._id, extractedRules: rules },
            });
            freshSession.markModified('extractedData');
            await freshSession.save();
            console.log(`[Onboarding] Session ${sessionId} updated with extracted rules`);
          }
        } else {
          console.log(`[Onboarding] No rules in extraction response:`, JSON.stringify(response.data).slice(0, 200));
          // Still update session to indicate completion (with error)
          await OnboardingSession.findByIdAndUpdate(sessionId, {
            $push: {
              chatHistory: {
                role: 'assistant',
                content: 'I was able to read your policy document but had trouble structuring all the rules automatically. You can proceed by entering the policy details manually through our chat.',
                timestamp: new Date(),
                metadata: { extractionComplete: true, extractionError: true },
              },
            },
          });
          await PolicyProduct.findByIdAndUpdate(policyId, { status: 'review' });
        }
      } catch (err) {
        console.error('[Onboarding] Policy extraction error:', err.message);
        await PolicyProduct.findByIdAndUpdate(policyId, { status: 'review' });
        await OnboardingSession.findByIdAndUpdate(sessionId, {
          $push: {
            chatHistory: {
              role: 'assistant',
              content: 'I encountered an issue while extracting policy rules. This could be due to the document format. You can try uploading again or provide the rules manually.',
              timestamp: new Date(),
              metadata: { extractionComplete: true, extractionError: true },
            },
          },
        });
      }
    });

    return ApiResponse.success(res, { session, policy }, 'Policy uploaded, extraction started');
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- uploadMembers ----------
exports.uploadMembers = async (req, res) => {
  try {
    const session = await OnboardingSession.findById(req.params.sessionId);
    if (!session) return ApiResponse.error(res, 'Session not found', 404);

    if (!req.file) return ApiResponse.error(res, 'No member CSV uploaded', 400);

    if (!session.insurerId || !session.policyProductId) {
      return ApiResponse.error(res, 'Insurer and policy must be set before uploading members', 400);
    }

    // Parse CSV
    const fileContent = fs.readFileSync(req.file.path, 'utf8');
    const lines = fileContent.split('\n').filter((l) => l.trim());
    if (lines.length < 2) {
      return ApiResponse.error(res, 'CSV must have a header and data rows', 400);
    }

    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
    let created = 0;
    const errors = [];

    // Parse DD/MM/YYYY or DD-MM-YYYY dates common in Indian documents
    function parseDate(str) {
      if (!str) return undefined;
      str = str.trim();
      // DD/MM/YYYY or DD-MM-YYYY
      const match = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
      if (match) {
        const [, day, month, year] = match;
        return new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
      }
      // YYYY-MM-DD (ISO)
      const iso = new Date(str);
      return isNaN(iso.getTime()) ? undefined : iso;
    }

    for (let i = 1; i < lines.length; i++) {
      try {
        const values = lines[i].split(',').map((v) => v.trim());
        const row = {};
        headers.forEach((h, idx) => { row[h] = values[idx] || ''; });

        if (!row.name) {
          errors.push({ row: i + 1, error: 'Missing name' });
          continue;
        }

        await Member.create({
          insurerId: session.insurerId,
          policyProductId: session.policyProductId,
          name: row.name,
          policyNumber: row.policynumber || row.policy_number || `POL-${Date.now()}-${i}`,
          customerId: row.customerid || row.customer_id || undefined,
          dob: parseDate(row.dob),
          gender: row.gender || undefined,
          relationship: row.relationship || 'self',
          contactPhone: row.phone || undefined,
          contactEmail: row.email || undefined,
          address: row.address || undefined,
          planName: row.planname || row.plan_name || undefined,
          sumInsured: row.suminsured || row.sum_insured ? parseFloat(row.suminsured || row.sum_insured) : undefined,
          preExistingConditions: row.preexistingconditions ? row.preexistingconditions.split('|').map(s => s.trim()).filter(Boolean) : [],
          policyStartDate: parseDate(row.startdate || row.policystartdate),
          policyEndDate: parseDate(row.enddate || row.policyenddate),
        });
        created++;
      } catch (rowErr) {
        errors.push({ row: i + 1, error: rowErr.message });
      }
    }

    session.extractedData = {
      ...session.extractedData?.toObject?.() || session.extractedData || {},
      memberCount: created,
    };
    session.currentStep = 'confirmation';
    session.chatHistory.push({
      role: 'system',
      content: `${created} members uploaded successfully.${errors.length ? ` ${errors.length} rows had errors.` : ''}`,
      timestamp: new Date(),
    });
    await session.save();

    return ApiResponse.success(res, { created, errors }, `${created} members uploaded`);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- confirm ----------
exports.confirm = async (req, res) => {
  try {
    const session = await OnboardingSession.findById(req.params.sessionId);
    if (!session) return ApiResponse.error(res, 'Session not found', 404);

    if (session.status === 'completed') {
      return ApiResponse.error(res, 'Session already completed', 400);
    }

    // Activate the insurer
    if (session.insurerId) {
      await Insurer.findByIdAndUpdate(session.insurerId, { status: 'active' });
    }

    // Activate the policy
    if (session.policyProductId) {
      await PolicyProduct.findByIdAndUpdate(session.policyProductId, { status: 'active' });

      // Mark config as confirmed
      await PolicyConfig.updateMany(
        { policyProductId: session.policyProductId, isActive: true },
        { confirmedByInsurer: true, confirmedAt: new Date() }
      );
    }

    session.status = 'completed';
    session.chatHistory.push({
      role: 'assistant',
      content: 'Onboarding is now complete! The insurer, policy, and members have been activated. You can start processing claims right away.',
      timestamp: new Date(),
    });
    await session.save();

    return ApiResponse.success(res, session, 'Onboarding confirmed and activated');
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};
