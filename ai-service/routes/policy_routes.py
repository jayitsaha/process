from flask import Blueprint, request, jsonify
from engines.policybrain import extract_rules_from_pdf, check_coverage, calculate_settlement

policy_bp = Blueprint('policy', __name__)

@policy_bp.route('/extract-rules', methods=['POST'])
def extract_rules():
    data = request.json
    file_path = data.get('filePath')
    if not file_path:
        return jsonify({'success': False, 'error': 'filePath is required'}), 400
    result = extract_rules_from_pdf(file_path)
    return jsonify({'success': result.get('status') != 'error', 'data': result})

@policy_bp.route('/check-coverage', methods=['POST'])
def coverage():
    data = request.json
    claim_data = data.get('claimData', {})
    policy_config = data.get('policyConfig', {})
    result = check_coverage(claim_data, policy_config)
    return jsonify({'success': result.get('status') != 'error', 'data': result})

@policy_bp.route('/calculate-settlement', methods=['POST'])
def settlement():
    data = request.json
    line_items = data.get('lineItems', [])
    policy_rules = data.get('policyRules', {})
    coverage_verdict = data.get('coverageVerdict', {})
    result = calculate_settlement(line_items, policy_rules, coverage_verdict)
    return jsonify({'success': result.get('status') != 'error', 'data': result})
