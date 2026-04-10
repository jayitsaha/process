const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const path = require('path');

// Config
const { MONGODB_URI } = require('../config/env');

// Models
const Hospital = require('../models/Hospital');
const Insurer = require('../models/Insurer');
const User = require('../models/User');
const Member = require('../models/Member');
const PolicyProduct = require('../models/PolicyProduct');
const PolicyConfig = require('../models/PolicyConfig');
const Claim = require('../models/Claim');
const ClaimDocument = require('../models/ClaimDocument');
const ClaimActivity = require('../models/ClaimActivity');
const OnboardingSession = require('../models/OnboardingSession');

// Seed data
const hospitalsData = require('../../seed-data/hospitals.json');
const insurersData = require('../../seed-data/insurers.json');
const usersData = require('../../seed-data/users.json');
const membersData = require('../../seed-data/members.json');
const policyConfigsData = require('../../seed-data/policy_configs.json');

const DEFAULT_PASSWORD = 'ClaimFlow@2026';

async function seedDatabase() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // ─── Drop all collections ───
    console.log('\n--- Dropping all collections ---');
    const collections = await mongoose.connection.db.listCollections().toArray();
    for (const col of collections) {
      await mongoose.connection.db.dropCollection(col.name);
      console.log(`  Dropped: ${col.name}`);
    }

    // ─── 1. Create Insurers ───
    console.log('\n--- Creating Insurers ---');
    const insurerMap = {};
    for (const data of insurersData) {
      const insurer = await Insurer.create(data);
      insurerMap[data.name] = insurer;
      console.log(`  Created insurer: ${insurer.name} (${insurer._id})`);
    }

    // ─── 2. Create Hospitals (link all insurers as empanelled) ───
    console.log('\n--- Creating Hospitals ---');
    const allInsurerIds = Object.values(insurerMap).map((i) => i._id);
    const hospitalMap = {};
    for (const data of hospitalsData) {
      const hospital = await Hospital.create({
        ...data,
        empanelledInsurers: allInsurerIds,
      });
      hospitalMap[data.rohiniId] = hospital;
      console.log(`  Created hospital: ${hospital.name} (${hospital.rohiniId})`);
    }

    // ─── 3. Create Policy Products ───
    console.log('\n--- Creating Policy Products ---');
    const productMap = {};
    for (const configData of policyConfigsData) {
      const insurer = insurerMap[configData.insurerName];
      if (!insurer) {
        console.log(`  WARNING: Insurer not found for product: ${configData.productName}`);
        continue;
      }

      const product = await PolicyProduct.create({
        insurerId: insurer._id,
        name: configData.productName,
        policyType: configData.policyType,
        status: 'active',
      });
      productMap[configData.productName] = product;
      console.log(`  Created product: ${product.name} -> ${insurer.name}`);
    }

    // ─── 4. Create Policy Configs ───
    console.log('\n--- Creating Policy Configs ---');
    for (const configData of policyConfigsData) {
      const insurer = insurerMap[configData.insurerName];
      const product = productMap[configData.productName];
      if (!insurer || !product) continue;

      const policyConfig = await PolicyConfig.create({
        policyProductId: product._id,
        insurerId: insurer._id,
        version: 1,
        isActive: true,
        rules: configData.rules,
        confirmedByInsurer: true,
        confirmedAt: new Date(),
      });
      console.log(`  Created config: ${product.name} v${policyConfig.version}`);
    }

    // ─── 5. Create Members ───
    console.log('\n--- Creating Members ---');
    const memberMap = {};
    for (const data of membersData) {
      const insurer = insurerMap[data.insurer];
      if (!insurer) {
        console.log(`  WARNING: Insurer not found for member: ${data.name}`);
        continue;
      }

      const product = productMap[data.planName];
      if (!product) {
        console.log(`  WARNING: Product not found for member: ${data.name}`);
        continue;
      }

      const member = await Member.create({
        insurerId: insurer._id,
        policyProductId: product._id,
        policyNumber: data.policyNumber,
        customerId: data.customerId,
        name: data.name,
        dob: new Date(data.dob),
        gender: data.gender,
        relationship: data.relationship,
        contactPhone: data.contactPhone,
        contactEmail: data.contactEmail,
        address: data.address,
        planName: data.planName,
        sumInsured: data.sumInsured,
        policyStartDate: new Date(data.policyStartDate),
        policyEndDate: new Date(data.policyEndDate),
        preExistingConditions: data.preExistingConditions || [],
      });
      memberMap[data.name] = member;
      console.log(`  Created member: ${member.name} (${data.policyNumber})`);
    }

    // ─── 6. Create Users ───
    console.log('\n--- Creating Users ---');
    const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 12);
    const userMap = {};
    for (const data of usersData) {
      const userData = {
        email: data.email,
        passwordHash,
        name: data.name,
        role: data.role,
        isActive: true,
      };

      // Link insurer admins to their insurer
      if (data.role === 'insurer_admin' && data.insurer) {
        const insurer = insurerMap[data.insurer];
        if (insurer) {
          userData.insurerId = insurer._id;
        }
      }

      const user = await User.create(userData);
      userMap[data.email] = user;
      console.log(`  Created user: ${user.name} (${user.email}) [${user.role}]`);
    }

    // ─── 7. Create Sample Claims ───
    console.log('\n--- Creating Sample Claims ---');

    const intakeUser = userMap['intake1@claimflow.ai'];
    const processorUser = userMap['proc1@claimflow.ai'];
    const hospitalIds = Object.values(hospitalMap).map((h) => h._id);
    const memberList = Object.values(memberMap);

    const claimTemplates = [
      {
        phase: 'pre_auth',
        status: 'intake',
        memberIdx: 0,
        hospitalIdx: 0,
        diagnosis: 'Acute Myocardial Infarction',
        icdCode: 'I21.0',
        estimatedAmount: 350000,
        roomType: 'ICU',
        los: 7,
      },
      {
        phase: 'pre_auth',
        status: 'ai_processing',
        memberIdx: 2,
        hospitalIdx: 2,
        diagnosis: 'Lumbar Disc Herniation',
        icdCode: 'M51.1',
        estimatedAmount: 180000,
        roomType: 'Semi-Private',
        los: 4,
      },
      {
        phase: 'pre_auth',
        status: 'ready_for_review',
        memberIdx: 3,
        hospitalIdx: 8,
        diagnosis: 'Bilateral Cataract',
        icdCode: 'H25.1',
        estimatedAmount: 80000,
        roomType: 'General',
        los: 1,
        aiComplete: true,
      },
      {
        phase: 'pre_auth',
        status: 'in_review',
        memberIdx: 4,
        hospitalIdx: 1,
        diagnosis: 'Cholecystitis with Cholelithiasis',
        icdCode: 'K80.1',
        estimatedAmount: 220000,
        roomType: 'Private',
        los: 3,
        aiComplete: true,
        assigned: true,
      },
      {
        phase: 'pre_auth',
        status: 'approved',
        memberIdx: 8,
        hospitalIdx: 9,
        diagnosis: 'Total Knee Replacement - Right',
        icdCode: 'M17.1',
        estimatedAmount: 300000,
        approvedAmount: 250000,
        roomType: 'Semi-Private',
        los: 5,
        aiComplete: true,
        assigned: true,
      },
      {
        phase: 'pre_auth',
        status: 'rejected',
        memberIdx: 5,
        hospitalIdx: 5,
        diagnosis: 'Cosmetic Rhinoplasty',
        icdCode: 'Z41.1',
        estimatedAmount: 150000,
        roomType: 'Private',
        los: 2,
        aiComplete: true,
        assigned: true,
      },
      {
        phase: 'pre_auth',
        status: 'query_raised',
        memberIdx: 6,
        hospitalIdx: 4,
        diagnosis: 'Coronary Artery Bypass Graft',
        icdCode: 'I25.1',
        estimatedAmount: 650000,
        roomType: 'ICU',
        los: 10,
        aiComplete: true,
        assigned: true,
      },
      {
        phase: 'pre_auth',
        status: 'escalated',
        memberIdx: 10,
        hospitalIdx: 3,
        diagnosis: 'Brain Tumor Excision',
        icdCode: 'C71.9',
        estimatedAmount: 800000,
        roomType: 'ICU',
        los: 14,
        aiComplete: true,
        assigned: true,
      },
      {
        phase: 'final_claim',
        status: 'intake',
        memberIdx: 11,
        hospitalIdx: 7,
        diagnosis: 'Appendectomy (Laparoscopic)',
        icdCode: 'K35.8',
        estimatedAmount: 95000,
        claimedAmount: 92000,
        roomType: 'Semi-Private',
        los: 2,
      },
      {
        phase: 'final_claim',
        status: 'ai_processing',
        memberIdx: 13,
        hospitalIdx: 0,
        diagnosis: 'Dengue Hemorrhagic Fever',
        icdCode: 'A91',
        estimatedAmount: 120000,
        claimedAmount: 115000,
        roomType: 'Private',
        los: 5,
      },
      {
        phase: 'final_claim',
        status: 'ready_for_review',
        memberIdx: 16,
        hospitalIdx: 6,
        diagnosis: 'Renal Calculus - ESWL',
        icdCode: 'N20.0',
        estimatedAmount: 75000,
        claimedAmount: 72000,
        roomType: 'General',
        los: 1,
        aiComplete: true,
      },
      {
        phase: 'final_claim',
        status: 'in_review',
        memberIdx: 17,
        hospitalIdx: 2,
        diagnosis: 'Cesarean Section',
        icdCode: 'O82',
        estimatedAmount: 180000,
        claimedAmount: 175000,
        roomType: 'Private',
        los: 4,
        aiComplete: true,
        assigned: true,
      },
      {
        phase: 'final_claim',
        status: 'approved',
        memberIdx: 18,
        hospitalIdx: 4,
        diagnosis: 'Inguinal Hernia Repair',
        icdCode: 'K40.9',
        estimatedAmount: 110000,
        claimedAmount: 105000,
        approvedAmount: 95000,
        roomType: 'Semi-Private',
        los: 2,
        aiComplete: true,
        assigned: true,
      },
      {
        phase: 'final_claim',
        status: 'settled',
        memberIdx: 20,
        hospitalIdx: 6,
        diagnosis: 'Percutaneous Coronary Intervention (Angioplasty)',
        icdCode: 'I25.1',
        estimatedAmount: 450000,
        claimedAmount: 420000,
        approvedAmount: 380000,
        roomType: 'ICU',
        los: 3,
        aiComplete: true,
        assigned: true,
      },
      {
        phase: 'pre_auth',
        status: 'pending_docs',
        memberIdx: 22,
        hospitalIdx: 8,
        diagnosis: 'Fracture Femur - ORIF',
        icdCode: 'S72.0',
        estimatedAmount: 200000,
        roomType: 'Semi-Private',
        los: 6,
        aiComplete: true,
      },
    ];

    let claimCounter = 1;
    for (const tmpl of claimTemplates) {
      const member = memberList[tmpl.memberIdx % memberList.length];
      const hospitalId = hospitalIds[tmpl.hospitalIdx % hospitalIds.length];

      const claimNumber = `CLM-${String(claimCounter).padStart(6, '0')}`;
      const admDate = new Date('2026-03-15');
      admDate.setDate(admDate.getDate() - Math.floor(Math.random() * 30));
      const dischDate = new Date(admDate);
      dischDate.setDate(dischDate.getDate() + tmpl.los);

      const now = new Date();
      const slaDeadline = new Date(now);
      slaDeadline.setHours(slaDeadline.getHours() + (tmpl.phase === 'pre_auth' ? 4 : 24));

      const claimData = {
        claimNumber,
        phase: tmpl.phase,
        status: tmpl.status,
        insurerId: member.insurerId,
        policyProductId: member.policyProductId,
        hospitalId,
        memberId: member._id,
        submittedById: intakeUser._id,
        patientInfo: {
          name: member.name,
          age: Math.floor((Date.now() - new Date(member.dob).getTime()) / (365.25 * 24 * 60 * 60 * 1000)),
          gender: member.gender,
          policyNumber: member.policyNumber,
          memberId: member.customerId,
        },
        clinicalInfo: {
          provisionalDiagnosis: tmpl.diagnosis,
          icdCodes: [{ code: tmpl.icdCode, description: tmpl.diagnosis }],
          admissionDate: admDate,
          dischargeDate: tmpl.phase === 'final_claim' ? dischDate : undefined,
          lengthOfStay: tmpl.los,
          roomType: tmpl.roomType,
          treatingDoctor: 'Dr. ' + ['Anand Kumar', 'Meera Sharma', 'Suresh Babu', 'Priya Nair', 'Rajesh Gupta'][claimCounter % 5],
        },
        financialInfo: {
          estimatedAmount: tmpl.estimatedAmount,
          claimedAmount: tmpl.claimedAmount || undefined,
          approvedAmount: tmpl.approvedAmount || undefined,
          preAuthApprovedAmount: tmpl.phase === 'pre_auth' && tmpl.approvedAmount ? tmpl.approvedAmount : undefined,
          lineItems: [
            { description: 'Room charges', category: 'room', amount: Math.round(tmpl.estimatedAmount * 0.2), approvedAmount: tmpl.approvedAmount ? Math.round(tmpl.approvedAmount * 0.2) : undefined },
            { description: 'Doctor/Surgeon fees', category: 'professional_fees', amount: Math.round(tmpl.estimatedAmount * 0.3), approvedAmount: tmpl.approvedAmount ? Math.round(tmpl.approvedAmount * 0.3) : undefined },
            { description: 'Medicines & consumables', category: 'pharmacy', amount: Math.round(tmpl.estimatedAmount * 0.25), approvedAmount: tmpl.approvedAmount ? Math.round(tmpl.approvedAmount * 0.25) : undefined },
            { description: 'Investigation & diagnostics', category: 'diagnostics', amount: Math.round(tmpl.estimatedAmount * 0.15), approvedAmount: tmpl.approvedAmount ? Math.round(tmpl.approvedAmount * 0.15) : undefined },
            { description: 'Miscellaneous', category: 'misc', amount: Math.round(tmpl.estimatedAmount * 0.1), approvedAmount: tmpl.approvedAmount ? Math.round(tmpl.approvedAmount * 0.1) : undefined },
          ],
          settlementAmount: tmpl.status === 'settled' ? tmpl.approvedAmount : undefined,
        },
        sla: {
          deadline: slaDeadline,
          isBreached: tmpl.status === 'escalated',
          breachedAt: tmpl.status === 'escalated' ? new Date() : undefined,
        },
        tags: [],
      };

      // Add assignment for certain statuses
      if (tmpl.assigned) {
        claimData.assignedProcessorId = processorUser._id;
        claimData.assignedAt = new Date(Date.now() - 2 * 60 * 60 * 1000);
      }

      // Add AI results for completed pipelines
      if (tmpl.aiComplete) {
        const pipelineStart = new Date(Date.now() - 3 * 60 * 60 * 1000);
        const pipelineEnd = new Date(pipelineStart.getTime() + 45000);

        claimData.aiResults = {
          omniOcr: {
            status: 'completed',
            extractedData: {
              patientName: member.name,
              diagnosis: tmpl.diagnosis,
              hospitalName: 'Seeded Hospital',
              totalAmount: tmpl.estimatedAmount,
            },
            confidence: 0.87 + Math.random() * 0.1,
            processedAt: new Date(pipelineStart.getTime() + 8000),
            latencyMs: 8000 + Math.floor(Math.random() * 4000),
          },
          docComplete: {
            status: 'completed',
            checklist: [
              { docType: 'pre_auth_form', required: true, present: true },
              { docType: 'id_proof', required: true, present: true },
              { docType: 'prescription', required: true, present: true },
              { docType: 'investigation_report', required: false, present: tmpl.status !== 'pending_docs' },
            ],
            missingDocuments: tmpl.status === 'pending_docs' ? ['investigation_report'] : [],
            completenessScore: tmpl.status === 'pending_docs' ? 75 : 100,
            processedAt: new Date(pipelineStart.getTime() + 15000),
            latencyMs: 7000 + Math.floor(Math.random() * 3000),
          },
          policyBrain: {
            status: 'completed',
            verdict: tmpl.status === 'rejected' ? 'not_covered' : tmpl.approvedAmount && tmpl.approvedAmount < tmpl.estimatedAmount ? 'partial' : 'covered',
            reasoning: tmpl.status === 'rejected'
              ? 'Cosmetic procedures are excluded under permanent exclusion EX-001'
              : `Treatment for ${tmpl.diagnosis} is covered under the policy. Sub-limits and co-pay rules have been applied where applicable.`,
            clauseReferences: [
              { clauseId: 'CL-001', text: 'Inpatient hospitalization coverage' },
            ],
            applicableSubLimits: tmpl.approvedAmount && tmpl.approvedAmount < tmpl.estimatedAmount
              ? [{ category: tmpl.diagnosis, limit: tmpl.approvedAmount }]
              : [],
            waitingPeriodCheck: {
              passed: tmpl.status !== 'rejected',
              details: 'Waiting period requirements satisfied',
            },
            coPayApplicable: {
              applicable: false,
              percentage: 0,
              reason: 'No co-pay applicable for this claim',
            },
            recommendedAmount: tmpl.approvedAmount || tmpl.estimatedAmount,
            processedAt: new Date(pipelineStart.getTime() + 30000),
            latencyMs: 15000 + Math.floor(Math.random() * 5000),
          },
          fraudShield: {
            status: 'completed',
            riskScore: tmpl.status === 'escalated' ? 82 : 10 + Math.floor(Math.random() * 30),
            riskLevel: tmpl.status === 'escalated' ? 'high' : 'low',
            triggeredRules: tmpl.status === 'escalated'
              ? [
                  {
                    ruleId: 'FR-005',
                    ruleName: 'High-value claim threshold',
                    severity: 'high',
                    details: `Claim amount Rs. ${tmpl.estimatedAmount} exceeds escalation threshold`,
                  },
                ]
              : [],
            processedAt: new Date(pipelineStart.getTime() + 40000),
            latencyMs: 10000 + Math.floor(Math.random() * 5000),
          },
          summary: `${tmpl.phase === 'pre_auth' ? 'Pre-authorization' : 'Final claim'} for ${tmpl.diagnosis}. Patient: ${member.name}. Estimated: Rs. ${tmpl.estimatedAmount.toLocaleString('en-IN')}.`,
          recommendation: {
            action: tmpl.status === 'rejected' ? 'reject' : tmpl.status === 'escalated' ? 'review' : 'approve',
            amount: tmpl.approvedAmount || tmpl.estimatedAmount,
            reasoning: tmpl.status === 'rejected'
              ? 'Excluded procedure under policy terms'
              : tmpl.status === 'escalated'
                ? 'High fraud risk score requires manual review'
                : 'All checks passed. Recommended for approval.',
          },
          pipelineStartedAt: pipelineStart,
          pipelineCompletedAt: pipelineEnd,
          totalLatencyMs: pipelineEnd.getTime() - pipelineStart.getTime(),
        };
      }

      // Add decision for decided claims
      if (['approved', 'rejected', 'settled'].includes(tmpl.status)) {
        claimData.decision = {
          action: tmpl.status === 'rejected' ? 'rejected' : 'approved',
          decidedById: processorUser._id,
          decidedAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
          approvedAmount: tmpl.approvedAmount || 0,
          rejectionReason: tmpl.status === 'rejected' ? 'Procedure falls under permanent exclusion - cosmetic surgery' : undefined,
          comments: tmpl.status === 'rejected'
            ? 'Cosmetic rhinoplasty is not covered as it is not medically necessary.'
            : `Approved based on AI recommendation and policy verification. Amount: Rs. ${(tmpl.approvedAmount || tmpl.estimatedAmount).toLocaleString('en-IN')}`,
        };
      }

      // Add query for query_raised claims
      if (tmpl.status === 'query_raised') {
        claimData.queries = [
          {
            queryType: 'cost_justification',
            raisedById: processorUser._id,
            raisedAt: new Date(Date.now() - 30 * 60 * 1000),
            message: 'Please provide detailed cost breakdown for the CABG procedure including implant costs and ICU charges justification.',
            responses: [],
            status: 'open',
          },
        ];
      }

      const claim = await Claim.create(claimData);

      // Create activity log for each claim
      await ClaimActivity.create({
        claimId: claim._id,
        activityType: 'claim_created',
        performedById: intakeUser._id,
        details: { claimNumber, phase: tmpl.phase },
        timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000),
      });

      if (tmpl.aiComplete) {
        await ClaimActivity.create({
          claimId: claim._id,
          activityType: 'ai_pipeline_completed',
          details: { totalLatencyMs: 45000 },
          timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000),
        });
      }

      console.log(`  Created claim: ${claimNumber} [${tmpl.phase}/${tmpl.status}] - ${tmpl.diagnosis}`);
      claimCounter++;
    }

    // ─── Summary ───
    console.log('\n========================================');
    console.log('        SEED DATABASE COMPLETE');
    console.log('========================================');
    const counts = {
      Insurers: await Insurer.countDocuments(),
      Hospitals: await Hospital.countDocuments(),
      'Policy Products': await PolicyProduct.countDocuments(),
      'Policy Configs': await PolicyConfig.countDocuments(),
      Members: await Member.countDocuments(),
      Users: await User.countDocuments(),
      Claims: await Claim.countDocuments(),
      'Claim Activities': await ClaimActivity.countDocuments(),
    };

    Object.entries(counts).forEach(([name, count]) => {
      console.log(`  ${name}: ${count}`);
    });

    console.log('\n  Default password for all users: ' + DEFAULT_PASSWORD);
    console.log('========================================\n');
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

seedDatabase();
