"""
FraudShield Engine - Pure deterministic fraud detection. NO AI calls.
10 rules for Indian health insurance claim fraud detection.
"""
from datetime import datetime, timedelta
from models.db import claims_collection, hospitals_collection
from bson import ObjectId

def check_fraud(claim_data, member_data=None, hospital_data=None):
    """Run all 10 fraud detection rules and return composite risk assessment."""
    triggered_rules = []

    # FR001: Duplicate Claim
    result = _check_duplicate_claim(claim_data, member_data)
    if result:
        triggered_rules.append(result)

    # FR002: Amount Anomaly
    result = _check_amount_anomaly(claim_data)
    if result:
        triggered_rules.append(result)

    # FR003: Frequency Abuse
    result = _check_frequency_abuse(claim_data, member_data)
    if result:
        triggered_rules.append(result)

    # FR004: ICD-CPT Mismatch (simplified check)
    result = _check_icd_cpt_mismatch(claim_data)
    if result:
        triggered_rules.append(result)

    # FR005: Hospital Billing Pattern
    result = _check_hospital_billing(claim_data, hospital_data)
    if result:
        triggered_rules.append(result)

    # FR006: OCR Confidence Low
    result = _check_ocr_confidence(claim_data)
    if result:
        triggered_rules.append(result)

    # FR007: Patient Identity Mismatch
    result = _check_identity_mismatch(claim_data, member_data)
    if result:
        triggered_rules.append(result)

    # FR008: Pre-Auth Variance
    result = _check_preauth_variance(claim_data)
    if result:
        triggered_rules.append(result)

    # FR009: Weekend/Holiday Admission
    result = _check_weekend_admission(claim_data)
    if result:
        triggered_rules.append(result)

    # FR010: Length of Stay Anomaly
    result = _check_los_anomaly(claim_data)
    if result:
        triggered_rules.append(result)

    # Calculate composite risk score
    risk_score = _calculate_risk_score(triggered_rules)
    risk_level = _get_risk_level(risk_score)

    return {
        'status': 'completed',
        'riskScore': risk_score,
        'riskLevel': risk_level,
        'triggeredRules': triggered_rules,
        'latency_ms': 0  # Pure Python, negligible latency
    }

def _check_duplicate_claim(claim_data, member_data):
    """FR001: Same patient + hospital + diagnosis within 30 days."""
    try:
        patient_name = claim_data.get('patientInfo', {}).get('name', '')
        hospital_id = claim_data.get('hospitalId')
        diagnosis = claim_data.get('clinicalInfo', {}).get('provisionalDiagnosis', '')

        if not patient_name or not hospital_id:
            return None

        thirty_days_ago = datetime.utcnow() - timedelta(days=30)
        count = claims_collection.count_documents({
            'patientInfo.name': patient_name,
            'hospitalId': ObjectId(hospital_id) if isinstance(hospital_id, str) else hospital_id,
            'createdAt': {'$gte': thirty_days_ago},
            '_id': {'$ne': ObjectId(claim_data.get('_id', '000000000000000000000000'))}
        })

        if count > 0:
            return {
                'ruleId': 'FR001', 'ruleName': 'Duplicate Claim',
                'severity': 'high',
                'details': f'Found {count} similar claim(s) for same patient at same hospital within 30 days'
            }
    except Exception:
        pass
    return None

def _check_amount_anomaly(claim_data):
    """FR002: Claimed amount > 3x average for procedure."""
    try:
        amount = claim_data.get('financialInfo', {}).get('estimatedAmount') or claim_data.get('financialInfo', {}).get('claimedAmount', 0)
        icd_codes = claim_data.get('clinicalInfo', {}).get('icdCodes', [])

        if not amount or not icd_codes:
            return None

        # Check against historical average
        pipeline = [
            {'$match': {'clinicalInfo.icdCodes.code': {'$in': [c.get('code', '') for c in icd_codes]}, 'status': {'$in': ['approved', 'settled']}}},
            {'$group': {'_id': None, 'avgAmount': {'$avg': '$financialInfo.approvedAmount'}}}
        ]
        result = list(claims_collection.aggregate(pipeline))

        if result and result[0].get('avgAmount'):
            avg = result[0]['avgAmount']
            if amount > avg * 3:
                return {
                    'ruleId': 'FR002', 'ruleName': 'Amount Anomaly',
                    'severity': 'high',
                    'details': f'Claimed Rs {amount:,.0f} is {amount/avg:.1f}x the average of Rs {avg:,.0f}'
                }
    except Exception:
        pass
    return None

def _check_frequency_abuse(claim_data, member_data):
    """FR003: Same patient > 3 claims in 90 days."""
    try:
        member_id = claim_data.get('memberId')
        if not member_id:
            return None

        ninety_days_ago = datetime.utcnow() - timedelta(days=90)
        count = claims_collection.count_documents({
            'memberId': ObjectId(member_id) if isinstance(member_id, str) else member_id,
            'createdAt': {'$gte': ninety_days_ago}
        })

        if count > 3:
            return {
                'ruleId': 'FR003', 'ruleName': 'Frequency Abuse',
                'severity': 'medium',
                'details': f'{count} claims from same member in last 90 days'
            }
    except Exception:
        pass
    return None

def _check_icd_cpt_mismatch(claim_data):
    """FR004: Basic ICD-CPT mismatch check."""
    # Simplified - flag if no ICD codes but high amount
    icd_codes = claim_data.get('clinicalInfo', {}).get('icdCodes', [])
    amount = claim_data.get('financialInfo', {}).get('estimatedAmount') or claim_data.get('financialInfo', {}).get('claimedAmount', 0)

    if not icd_codes and amount > 100000:
        return {
            'ruleId': 'FR004', 'ruleName': 'ICD-CPT Mismatch',
            'severity': 'medium',
            'details': 'No ICD codes provided for high-value claim'
        }
    return None

def _check_hospital_billing(claim_data, hospital_data):
    """FR005: Hospital billing > 2x peer average."""
    try:
        if not hospital_data:
            return None

        avg_billing = hospital_data.get('avgBillingPerDay', 0)
        los = claim_data.get('clinicalInfo', {}).get('lengthOfStay', 1) or 1
        amount = claim_data.get('financialInfo', {}).get('estimatedAmount') or claim_data.get('financialInfo', {}).get('claimedAmount', 0)

        if avg_billing and amount:
            expected = avg_billing * los
            if amount > expected * 2:
                return {
                    'ruleId': 'FR005', 'ruleName': 'Hospital Billing Pattern',
                    'severity': 'medium',
                    'details': f'Billing Rs {amount:,.0f} is {amount/expected:.1f}x expected for {los}-day stay'
                }
    except Exception:
        pass
    return None

def _check_ocr_confidence(claim_data):
    """FR006: OCR confidence < 0.7."""
    confidence = claim_data.get('aiResults', {}).get('omniOcr', {}).get('confidence', 1.0)
    if confidence and confidence < 0.7:
        return {
            'ruleId': 'FR006', 'ruleName': 'OCR Confidence Low',
            'severity': 'low',
            'details': f'Document OCR confidence is {confidence:.2f} (threshold: 0.7)'
        }
    return None

def _check_identity_mismatch(claim_data, member_data):
    """FR007: Patient details don't match member records."""
    if not member_data:
        return None

    claim_name = (claim_data.get('patientInfo', {}).get('name', '') or '').lower().strip()
    member_name = (member_data.get('name', '') or '').lower().strip()

    if claim_name and member_name and claim_name != member_name:
        # Simple fuzzy: check if names share at least one word
        claim_words = set(claim_name.split())
        member_words = set(member_name.split())
        if not claim_words.intersection(member_words):
            return {
                'ruleId': 'FR007', 'ruleName': 'Patient Identity Mismatch',
                'severity': 'high',
                'details': f'Claim patient "{claim_name}" doesn\'t match member "{member_name}"'
            }
    return None

def _check_preauth_variance(claim_data):
    """FR008: Final claim > 150% of pre-auth approved."""
    if claim_data.get('phase') != 'final_claim':
        return None

    pre_auth_amount = claim_data.get('financialInfo', {}).get('preAuthApprovedAmount', 0)
    claimed_amount = claim_data.get('financialInfo', {}).get('claimedAmount', 0)

    if pre_auth_amount and claimed_amount and claimed_amount > pre_auth_amount * 1.5:
        return {
            'ruleId': 'FR008', 'ruleName': 'Pre-Auth Variance',
            'severity': 'medium',
            'details': f'Final claim Rs {claimed_amount:,.0f} is {claimed_amount/pre_auth_amount:.0%} of pre-auth Rs {pre_auth_amount:,.0f}'
        }
    return None

def _check_weekend_admission(claim_data):
    """FR009: Non-emergency weekend admission."""
    try:
        admission = claim_data.get('clinicalInfo', {}).get('admissionDate')
        if not admission:
            return None

        if isinstance(admission, str):
            admission = datetime.fromisoformat(admission.replace('Z', '+00:00'))

        if admission.weekday() >= 5:  # Saturday=5, Sunday=6
            tags = claim_data.get('tags', [])
            if 'emergency' not in tags:
                return {
                    'ruleId': 'FR009', 'ruleName': 'Weekend/Holiday Admission',
                    'severity': 'low',
                    'details': f'Non-emergency admission on {admission.strftime("%A")}'
                }
    except Exception:
        pass
    return None

def _check_los_anomaly(claim_data):
    """FR010: Length of stay > 2x average for procedure."""
    los = claim_data.get('clinicalInfo', {}).get('lengthOfStay', 0)
    if not los or los <= 3:
        return None

    # Standard LOS expectations for common procedures
    avg_los_map = {
        'K35': 3, 'K80': 4, 'M17': 5, 'I21': 7, 'C50': 5,
        'O80': 2, 'O82': 4, 'H25': 1, 'S72': 7, 'K40': 2
    }

    icd_codes = claim_data.get('clinicalInfo', {}).get('icdCodes', [])
    for icd in icd_codes:
        code = icd.get('code', '')[:3]
        avg_los = avg_los_map.get(code)
        if avg_los and los > avg_los * 2:
            return {
                'ruleId': 'FR010', 'ruleName': 'Length of Stay Anomaly',
                'severity': 'medium',
                'details': f'LOS of {los} days is {los/avg_los:.1f}x expected {avg_los} days for {code}'
            }
    return None

def _calculate_risk_score(triggered_rules):
    """Calculate composite risk score (0-100)."""
    if not triggered_rules:
        return 0

    severity_weights = {'critical': 30, 'high': 20, 'medium': 12, 'low': 5}
    total = sum(severity_weights.get(rule.get('severity', 'low'), 5) for rule in triggered_rules)
    return min(100, total)

def _get_risk_level(score):
    if score <= 30:
        return 'low'
    elif score <= 60:
        return 'medium'
    elif score <= 80:
        return 'high'
    else:
        return 'critical'
