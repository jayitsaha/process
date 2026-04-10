import time
from flask import Blueprint, request, jsonify
from engines.omniocr import extract_from_document
from engines.doccomplete import classify_document, check_completeness
from engines.policybrain import check_coverage
from engines.fraudshield import check_fraud
from engines.claim_summarizer import generate_summary, generate_recommendation
from models.db import claims_collection, policy_configs_collection, members_collection, hospitals_collection
from bson import ObjectId

pipeline_bp = Blueprint('pipeline', __name__)

@pipeline_bp.route('/run', methods=['POST'])
def run_pipeline():
    data = request.json
    claim_id = data.get('claimId')
    document_paths = data.get('documentPaths', [])
    phase = data.get('phase', 'pre_auth')
    policy_config_id = data.get('policyConfigId')

    start_time = time.time()
    results = {}

    # Step 1: OmniOCR - Extract from each document
    ocr_results = []
    for doc_path in document_paths:
        ocr = extract_from_document(doc_path)
        ocr_results.append(ocr)

    # Merge OCR results
    merged_extraction = _merge_ocr_results(ocr_results)
    results['omniOcr'] = {
        'status': 'completed',
        'extractedData': merged_extraction,
        'confidence': merged_extraction.get('confidence', 0.8),
        'processedAt': time.strftime('%Y-%m-%dT%H:%M:%SZ'),
        'latencyMs': sum(r.get('latency_ms', 0) for r in ocr_results)
    }

    # Step 2: DocComplete - Classify and check completeness
    classified_docs = []
    for doc_path in document_paths:
        classification = classify_document(doc_path)
        classified_docs.append(classification)

    completeness = check_completeness(classified_docs, phase, policy_config_id)
    results['docComplete'] = {
        'status': 'completed',
        'classifiedDocuments': classified_docs,
        'checklist': completeness.get('checklist', []),
        'missingDocuments': completeness.get('missingDocuments', []),
        'completenessScore': completeness.get('completenessScore', 0),
        'processedAt': time.strftime('%Y-%m-%dT%H:%M:%SZ'),
        'latencyMs': 0
    }

    # Step 3: PolicyBrain - Check coverage
    policy_config = None
    print(f'[Pipeline] PolicyBrain: policyConfigId={policy_config_id}')
    if policy_config_id:
        try:
            config_doc = policy_configs_collection.find_one({'_id': ObjectId(policy_config_id)})
            if config_doc:
                policy_config = config_doc.get('rules', {})
                print(f'[Pipeline] Found policy config with {len(policy_config)} rule categories')
            else:
                print(f'[Pipeline] No config found for ID {policy_config_id}')
        except Exception as e:
            print(f'[Pipeline] Error looking up config: {e}')

    claim_data_for_coverage = {
        'patientInfo': merged_extraction.get('patientInfo', {}),
        'clinicalInfo': merged_extraction.get('clinicalInfo', {}),
        'financialInfo': merged_extraction.get('financialInfo', {}),
        'phase': phase
    }

    if policy_config:
        coverage = check_coverage(claim_data_for_coverage, policy_config)
    else:
        coverage = {'status': 'completed', 'verdict': 'review_required', 'reasoning': 'No policy config available', 'latency_ms': 0}

    results['policyBrain'] = {
        'status': coverage.get('status', 'completed'),
        'verdict': coverage.get('verdict', 'review_required'),
        'reasoning': coverage.get('reasoning', ''),
        'clauseReferences': coverage.get('clauseReferences', []),
        'applicableSubLimits': coverage.get('applicableSubLimits', []),
        'waitingPeriodCheck': coverage.get('waitingPeriodCheck', {}),
        'coPayApplicable': coverage.get('coPayApplicable', {}),
        'recommendedAmount': coverage.get('recommendedAmount', 0),
        'settlementBreakdown': coverage.get('settlementBreakdown', []),
        'processedAt': time.strftime('%Y-%m-%dT%H:%M:%SZ'),
        'latencyMs': coverage.get('latency_ms', 0)
    }

    # Step 4: FraudShield - Check for fraud
    claim_for_fraud = data.get('claimData', claim_data_for_coverage)
    # Merge OCR-extracted data into fraud check for better analysis
    claim_for_fraud['hospitalId'] = data.get('hospitalId') or claim_for_fraud.get('hospitalId')
    claim_for_fraud['_id'] = data.get('claimId', 'unknown')
    if merged_extraction.get('financialInfo'):
        if not claim_for_fraud.get('financialInfo', {}).get('estimatedAmount'):
            total = merged_extraction.get('financialInfo', {}).get('totalAmount', 0)
            if total:
                claim_for_fraud.setdefault('financialInfo', {})['estimatedAmount'] = total
                claim_for_fraud['financialInfo']['claimedAmount'] = total

    member_data = None
    hospital_data = None

    try:
        if data.get('memberId'):
            member_data = members_collection.find_one({'_id': ObjectId(data['memberId'])})
        hospital_id = data.get('hospitalId') or claim_for_fraud.get('hospitalId')
        if hospital_id:
            hospital_data = hospitals_collection.find_one({'_id': ObjectId(hospital_id)})
    except Exception as e:
        pass

    fraud = check_fraud(claim_for_fraud, member_data, hospital_data)
    results['fraudShield'] = {
        'status': 'completed',
        'riskScore': fraud.get('riskScore', 0),
        'riskLevel': fraud.get('riskLevel', 'low'),
        'triggeredRules': fraud.get('triggeredRules', []),
        'processedAt': time.strftime('%Y-%m-%dT%H:%M:%SZ'),
        'latencyMs': fraud.get('latency_ms', 0)
    }

    # Step 5: Generate summary and recommendation
    results['summary'] = generate_summary(claim_data_for_coverage, results)
    results['recommendation'] = generate_recommendation(results)

    total_latency = int((time.time() - start_time) * 1000)
    results['pipelineStartedAt'] = time.strftime('%Y-%m-%dT%H:%M:%SZ')
    results['pipelineCompletedAt'] = time.strftime('%Y-%m-%dT%H:%M:%SZ')
    results['totalLatencyMs'] = total_latency

    results['_debug'] = {
        'policyConfigIdReceived': policy_config_id,
        'policyConfigFound': policy_config is not None,
        'policyConfigRuleCount': len(policy_config) if policy_config else 0,
    }
    return jsonify({'success': True, 'data': results})

def _merge_ocr_results(ocr_results):
    """Merge multiple OCR results into one."""
    if not ocr_results:
        return {}

    if len(ocr_results) == 1:
        return ocr_results[0].get('extractedData', {})

    # Use the first result as base, merge financial line items from others
    base = ocr_results[0].get('extractedData', {})
    for r in ocr_results[1:]:
        ext = r.get('extractedData', {})
        if ext.get('financialInfo', {}).get('lineItems'):
            base.setdefault('financialInfo', {}).setdefault('lineItems', []).extend(ext['financialInfo']['lineItems'])

    return base
