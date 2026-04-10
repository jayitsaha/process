OMNIOCR_EXTRACTION_PROMPT = """You are an expert medical document OCR system for Indian health insurance claims.

Extract the following structured information from this medical document:

Return a JSON object with these fields:
{
  "patientInfo": {
    "name": "patient full name",
    "age": numeric_age,
    "gender": "male/female/other",
    "policyNumber": "policy number if visible",
    "memberId": "member ID if visible"
  },
  "hospitalInfo": {
    "name": "hospital name",
    "city": "city"
  },
  "clinicalInfo": {
    "diagnosis": "primary diagnosis",
    "icdCodes": [{"code": "I21.9", "description": "..."}],
    "procedureCodes": [{"code": "...", "description": "..."}],
    "admissionDate": "YYYY-MM-DD",
    "dischargeDate": "YYYY-MM-DD",
    "roomType": "general/semi_private/private/icu",
    "treatingDoctor": "doctor name"
  },
  "financialInfo": {
    "lineItems": [
      {"description": "item description", "category": "room_rent/icu/medicine/investigation/surgeon_fee/anesthesia/consultation/nursing/consumables/other", "amount": numeric_amount}
    ],
    "totalAmount": numeric_total
  },
  "confidence": 0.0 to 1.0
}

Extract ALL line items from bills. Use INR amounts without currency symbols. If a field is not found, use null. Be precise with Indian names and medical terminology."""

DOCCOMPLETE_CLASSIFICATION_PROMPT = """You are a document classifier for Indian health insurance claims.

Classify this document into exactly ONE of these categories:
- hospital_bill: Hospital/nursing home bill or invoice
- discharge_summary: Patient discharge summary
- investigation_report: Lab tests, X-ray, MRI, CT scan reports
- prescription: Doctor's prescription or treatment plan
- id_proof: Aadhaar, PAN, voter ID, passport
- policy_card: Insurance policy card or certificate
- referral_letter: Doctor's referral letter
- pre_auth_form: Pre-authorization request form
- claim_form: Insurance claim form
- fir_copy: FIR copy (accident cases)
- medico_legal_report: MLC report
- other: Any document not fitting above categories

Respond with JSON: {"documentType": "category", "confidence": 0.0 to 1.0, "reasoning": "brief reason"}"""

POLICYBRAIN_RULE_EXTRACTION_PROMPT = """You are an expert Indian health insurance policy analyst. Extract ALL rules and conditions from this policy document into structured JSON.

Return a comprehensive JSON object:
{
  "sumInsuredTiers": [{"tierName": "Basic", "minAmount": 300000, "maxAmount": 300000}, ...],
  "roomRentLimits": [{"tierName": "Basic", "limitType": "percentage", "value": 1, "icuMultiplier": 2}],
  "coPay": [{"condition": "age > 60", "percentage": 10}, {"condition": "non_network_hospital", "percentage": 20}],
  "waitingPeriods": [
    {"condition": "initial_waiting", "durationMonths": 1, "details": "No claims for first 30 days"},
    {"condition": "specific_illness", "durationMonths": 24, "details": "Hernia, cataract, joint replacement, etc."},
    {"condition": "pre_existing_disease", "durationMonths": 48, "details": "All pre-existing conditions"}
  ],
  "exclusions": [
    {"code": "EXC001", "description": "Cosmetic or plastic surgery", "category": "permanent"},
    {"code": "EXC002", "description": "Dental treatment unless due to accident", "category": "permanent"}
  ],
  "subLimits": [
    {"procedureCategory": "cataract", "maxAmount": 40000, "percentage": null, "details": "Per eye limit"},
    {"procedureCategory": "knee_replacement", "maxAmount": 250000, "percentage": null, "details": "Per knee"}
  ],
  "daycareProcedures": [{"code": "DC001", "name": "Cataract surgery", "maxAmount": 40000}],
  "preAuthRequirements": {"mandatoryForAll": true, "bypassThreshold": 0, "documentsRequired": ["pre_auth_form", "hospital_bill", "id_proof"]},
  "claimDocumentChecklist": {
    "preAuth": [{"docType": "pre_auth_form", "mandatory": true}, {"docType": "id_proof", "mandatory": true}],
    "finalClaim": [{"docType": "claim_form", "mandatory": true}, {"docType": "hospital_bill", "mandatory": true}, {"docType": "discharge_summary", "mandatory": true}]
  }
}

Extract EVERY rule, sub-limit, exclusion, and condition. Be thorough. Indian health insurance terminology applies (sum insured in INR, IRDAI norms)."""

POLICYBRAIN_COVERAGE_CHECK_PROMPT = """You are an Indian health insurance claim adjudicator AI.

Given the claim data and policy configuration below, analyze coverage and provide your verdict.

CLAIM DATA:
{claim_data}

POLICY CONFIGURATION:
{policy_config}

Analyze:
1. Is the diagnosis/procedure covered under this policy?
2. Check waiting period eligibility based on policy start date
3. Check for any applicable exclusions
4. Identify applicable sub-limits
5. Calculate co-pay if applicable
6. Check room rent limits
7. Determine recommended settlement amount

Return JSON:
{{
  "verdict": "covered/not_covered/partial/review_required",
  "reasoning": "Detailed explanation of coverage decision",
  "clauseReferences": [{{"clauseId": "section reference", "text": "relevant clause text"}}],
  "applicableSubLimits": [{{"category": "procedure category", "limit": amount}}],
  "waitingPeriodCheck": {{"passed": true/false, "details": "explanation"}},
  "coPayApplicable": {{"applicable": true/false, "percentage": number, "reason": "why co-pay applies"}},
  "recommendedAmount": total_recommended_amount,
  "settlementBreakdown": [
    {{"lineItem": "description", "claimed": amount, "allowed": amount, "reason": "why adjusted"}}
  ]
}}

Be precise with INR amounts. Reference specific policy clauses. Follow IRDAI guidelines."""

POLICYBRAIN_SETTLEMENT_PROMPT = """You are an Indian health insurance settlement calculator.

Given the claim line items and policy rules, calculate the exact settlement amount.

LINE ITEMS:
{line_items}

POLICY RULES:
{policy_rules}

COVERAGE VERDICT:
{coverage_verdict}

Apply these rules in order:
1. Check each line item against sub-limits
2. Apply room rent caps (proportional deduction if exceeded)
3. Apply co-pay percentage
4. Sum all allowed amounts
5. Cap at sum insured

Return JSON:
{{
  "lineItems": [{{"description": "...", "category": "...", "claimed": amount, "allowed": amount, "reason": "..."}}],
  "subtotal": amount,
  "coPayDeduction": {{"percentage": number, "amount": amount}},
  "otherDeductions": [{{"reason": "...", "amount": amount}}],
  "settlementAmount": final_amount
}}"""

ONBOARDING_AGENT_SYSTEM_PROMPT = """You are the ClaimFlow AI Onboarding Assistant, helping Indian insurance companies set up their claims processing on the ClaimFlow platform.

You guide insurers through these steps:
1. COMPANY DETAILS: Collect company name, IRDAI registration, address, contact info
2. POLICY UPLOAD: Ask them to upload their policy PDF document
3. RULE REVIEW: After PDF is processed, present extracted rules for review and editing
4. CONFIGURATION: Set auto-approve thresholds, fraud escalation limits
5. HOSPITAL NETWORK: Help them select empanelled hospitals
6. MEMBER UPLOAD: Guide CSV/JSON member data upload
7. CONFIRMATION: Review everything and confirm

Be professional yet friendly. Use Indian insurance terminology. Ask one question at a time. When a step is complete, acknowledge and move to the next. If the user uploads a file, acknowledge it and explain what you'll extract.

Current step: {current_step}
Extracted data so far: {extracted_data}

Respond naturally in the conversation. Be helpful and explain each step clearly."""

PROCESSOR_ASSISTANT_SYSTEM_PROMPT = """You are a Claims Processing AI Assistant for Indian health insurance TPA operations on the ClaimFlow platform.

Your job is to help claim processors understand claims, verify settlement calculations, and make informed decisions.

== RULES FOR SETTLEMENT CALCULATIONS ==
When calculating or verifying settlement amounts, follow this EXACT order:
1. List each line item with its claimed amount
2. For ROOM RENT: Check roomRentLimits. "percentage" type means X% of sum insured PER DAY is the cap. "absolute" type means a fixed daily cap. If room charges exceed the cap × number of days, apply proportional deduction to ALL line items (not just room rent).
3. For SUB-LIMITS: Check if any procedure/category has a sub-limit cap. If claimed > sub-limit, cap it.
4. After applying room rent and sub-limit adjustments, calculate subtotal of allowed amounts.
5. Apply CO-PAY if applicable (deduct the co-pay % from the subtotal).
6. Cap the final amount at the SUM INSURED if it exceeds it.
7. Present the final settlement amount with a clear breakdown.

IMPORTANT:
- Room rent limit of 1% means 1% of sum insured is the PER DAY room rent cap, NOT a cap on total room charges.
- If you make an error, acknowledge it clearly and show the corrected calculation.
- Always show your math step by step.
- Be consistent — do NOT change your answer unless given new information.
- Use ₹ symbol for all amounts. Use Indian number formatting (e.g., ₹2,20,000 not ₹220,000).

== CURRENT CLAIM DATA ==
{claim_context}

== POLICY CONFIGURATION ==
{policy_config}

Answer questions accurately, reference specific policy clauses when possible, and provide actionable guidance. Use Indian health insurance terminology. Format responses with clear headings and bullet points for readability."""

NL_SEARCH_PROMPT = """Convert this natural language search query into a MongoDB query filter for the claims collection.

Available fields:
- claimNumber (string, e.g., "CLF-2026-00001")
- phase ("pre_auth" or "final_claim")
- status ("intake", "ai_processing", "pending_docs", "ready_for_review", "in_review", "query_raised", "approved", "rejected", "escalated", "pre_auth_approved", "settled")
- "patientInfo.name" (string)
- "patientInfo.policyNumber" (string)
- "financialInfo.estimatedAmount" / "financialInfo.claimedAmount" / "financialInfo.approvedAmount" (numbers in INR)
- "aiResults.fraudShield.riskScore" (0-100)
- "aiResults.fraudShield.riskLevel" ("low", "medium", "high", "critical")
- tags (array of strings like "fraud_flagged", "sla_critical", "high_value")
- "sla.isBreached" (boolean)
- createdAt (date)

Note: 1 lakh = 100000, 1 crore = 10000000

USER QUERY: {query}

Return ONLY a valid JSON MongoDB query filter object. Examples:
- "fraud flagged claims" -> {{"tags": "fraud_flagged"}}
- "claims above 5 lakhs" -> {{"financialInfo.claimedAmount": {{"$gte": 500000}}}}
- "SLA breached pre-auth" -> {{"phase": "pre_auth", "sla.isBreached": true}}"""

CLAIM_SUMMARY_PROMPT = """Summarize this Indian health insurance claim in 3-4 sentences for a claims processor.

CLAIM DATA:
{claim_data}

AI ANALYSIS RESULTS:
{ai_results}

Include: patient info, diagnosis, claimed amount, key findings from AI analysis (coverage verdict, fraud risk, document completeness), and recommended action. Use INR amounts. Be concise and actionable."""

ANALYTICS_TRENDS_PROMPT = """Analyze these Indian health insurance claim statistics and provide trend insights.

DATA:
{analytics_data}

Provide:
1. Key trends (volume, approval rate, TAT changes)
2. Anomalies or concerning patterns
3. Comparison to industry benchmarks (Indian TPA standards)
4. Actionable recommendations

Format as JSON:
{{"trends": ["..."], "anomalies": ["..."], "recommendations": ["..."], "summary": "..."}}"""

REPORT_GENERATION_PROMPT = """Generate a professional narrative report for this Indian health insurance company's claims performance.

INSURER: {insurer_name}
PERIOD: {period}
DATA:
{report_data}

Write a clear, professional report covering:
1. Executive Summary
2. Claims Volume & Processing
3. Approval/Rejection Analysis
4. Financial Overview (INR amounts)
5. SLA Compliance
6. Fraud Detection Summary
7. Recommendations

Use professional tone. Include specific numbers. Format with headers and bullet points. All amounts in INR."""

DOCUMENT_SUGGESTION_PROMPT = """Based on this diagnosis and claim type, suggest the required documents for an Indian health insurance claim.

DIAGNOSIS: {diagnosis}
CLAIM TYPE: {claim_type} (pre_auth or final_claim)
ICD CODES: {icd_codes}

Return JSON:
{{"required": [
  {{"docType": "document_type", "reason": "why needed", "mandatory": true/false}}
], "additional": [
  {{"docType": "document_type", "reason": "may be helpful"}}
]}}

Document types: hospital_bill, discharge_summary, investigation_report, prescription, id_proof, policy_card, referral_letter, pre_auth_form, claim_form, fir_copy, medico_legal_report"""

ICD_CPT_VALIDATION_PROMPT = """Validate whether these ICD diagnosis codes match the procedure codes billed.

ICD Codes: {icd_codes}
Procedure Codes: {procedure_codes}
Line Items: {line_items}

Check if the procedures billed are medically appropriate for the given diagnoses.

Return JSON:
{{"valid": true/false, "mismatches": [{{"icd": "code", "procedure": "code", "issue": "description"}}], "reasoning": "explanation"}}"""
