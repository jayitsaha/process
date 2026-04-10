import json
from services.groq_client import chat_completion
from services.pdf_extractor import extract_text_from_pdf
from services.prompt_templates import DOCCOMPLETE_CLASSIFICATION_PROMPT
from models.db import policy_configs_collection

def classify_document(file_path):
    """Classify a document into a type."""
    pdf_result = extract_text_from_pdf(file_path)
    text = pdf_result.get('text', '')[:3000]

    if not text:
        text = f'[Image file: {file_path}]'

    result = chat_completion(
        messages=[
            {'role': 'system', 'content': DOCCOMPLETE_CLASSIFICATION_PROMPT},
            {'role': 'user', 'content': f'Classify this document:\n\n{text}'}
        ],
        model='fast',
        temperature=0.1
    )

    if result.get('error'):
        return {'documentType': 'unclassified', 'confidence': 0, 'error': result['error']}

    try:
        content = result['content']
        json_start = content.find('{')
        json_end = content.rfind('}') + 1
        if json_start >= 0 and json_end > json_start:
            classification = json.loads(content[json_start:json_end])
            return {
                'documentType': classification.get('documentType', 'unclassified'),
                'confidence': classification.get('confidence', 0.7),
                'reasoning': classification.get('reasoning', ''),
                'latency_ms': result.get('latency_ms', 0)
            }
    except json.JSONDecodeError:
        pass

    return {'documentType': 'unclassified', 'confidence': 0.3, 'latency_ms': result.get('latency_ms', 0)}

def check_completeness(classified_documents, phase, policy_config_id=None):
    """Check document completeness against policy checklist."""
    # Load checklist from policy config or use defaults
    checklist_config = _get_checklist(policy_config_id, phase)

    present_types = set(doc.get('classifiedType', doc.get('documentType', '')) for doc in classified_documents)

    checklist = []
    missing = []

    for item in checklist_config:
        doc_type = item['docType']
        is_present = doc_type in present_types
        checklist.append({
            'docType': doc_type,
            'required': item.get('mandatory', True),
            'present': is_present,
            'documentId': next((doc.get('documentId') for doc in classified_documents if doc.get('classifiedType', doc.get('documentType', '')) == doc_type), None)
        })
        if item.get('mandatory', True) and not is_present:
            missing.append(doc_type)

    total_required = sum(1 for item in checklist if item['required'])
    present_required = sum(1 for item in checklist if item['required'] and item['present'])
    score = int((present_required / max(total_required, 1)) * 100)

    return {
        'checklist': checklist,
        'missingDocuments': missing,
        'completenessScore': score,
        'status': 'completed'
    }

def _get_checklist(policy_config_id, phase):
    """Get document checklist from policy config or defaults."""
    if policy_config_id:
        from bson import ObjectId
        config = policy_configs_collection.find_one({'_id': ObjectId(policy_config_id)})
        if config and config.get('rules', {}).get('claimDocumentChecklist', {}).get(phase.replace('_', '')):
            key = 'preAuth' if phase == 'pre_auth' else 'finalClaim'
            return config['rules']['claimDocumentChecklist'].get(key, [])

    # Default checklists
    defaults = {
        'pre_auth': [
            {'docType': 'pre_auth_form', 'mandatory': True},
            {'docType': 'id_proof', 'mandatory': True},
            {'docType': 'hospital_bill', 'mandatory': True},
            {'docType': 'prescription', 'mandatory': False},
            {'docType': 'investigation_report', 'mandatory': False},
        ],
        'final_claim': [
            {'docType': 'claim_form', 'mandatory': True},
            {'docType': 'hospital_bill', 'mandatory': True},
            {'docType': 'discharge_summary', 'mandatory': True},
            {'docType': 'id_proof', 'mandatory': True},
            {'docType': 'investigation_report', 'mandatory': False},
            {'docType': 'prescription', 'mandatory': False},
        ]
    }
    return defaults.get(phase, defaults['pre_auth'])
