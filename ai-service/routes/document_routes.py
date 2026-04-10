from flask import Blueprint, request, jsonify
from engines.doccomplete import classify_document, check_completeness

document_bp = Blueprint('document', __name__)

@document_bp.route('/classify', methods=['POST'])
def classify():
    data = request.json
    file_path = data.get('filePath')
    if not file_path:
        return jsonify({'success': False, 'error': 'filePath is required'}), 400
    result = classify_document(file_path)
    return jsonify({'success': True, 'data': result})

@document_bp.route('/check-completeness', methods=['POST'])
def completeness():
    data = request.json
    documents = data.get('documents', [])
    phase = data.get('phase', 'pre_auth')
    policy_config_id = data.get('policyConfigId')
    result = check_completeness(documents, phase, policy_config_id)
    return jsonify({'success': True, 'data': result})

@document_bp.route('/suggest', methods=['POST'])
def suggest():
    import json
    from services.groq_client import chat_completion
    from services.prompt_templates import DOCUMENT_SUGGESTION_PROMPT

    data = request.json
    prompt = DOCUMENT_SUGGESTION_PROMPT.format(
        diagnosis=data.get('diagnosis', ''),
        claim_type=data.get('claimType', 'pre_auth'),
        icd_codes=json.dumps(data.get('icdCodes', []))
    )
    result = chat_completion(
        messages=[{'role': 'user', 'content': prompt}],
        model='fast', temperature=0.2
    )

    if result.get('error'):
        return jsonify({'success': False, 'error': result['error']})

    try:
        content = result['content']
        json_start = content.find('{')
        json_end = content.rfind('}') + 1
        suggestions = json.loads(content[json_start:json_end])
        return jsonify({'success': True, 'data': suggestions})
    except (json.JSONDecodeError, ValueError):
        return jsonify({'success': True, 'data': {'required': [], 'additional': []}})
