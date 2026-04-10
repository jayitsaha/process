import json
from flask import Blueprint, request, jsonify
from services.groq_client import chat_completion
from services.prompt_templates import ANALYTICS_TRENDS_PROMPT, REPORT_GENERATION_PROMPT

analytics_bp = Blueprint('analytics', __name__)

@analytics_bp.route('/trends', methods=['POST'])
def trends():
    data = request.json
    analytics_data = data.get('data', {})

    prompt = ANALYTICS_TRENDS_PROMPT.format(
        analytics_data=json.dumps(analytics_data, indent=2, default=str)[:4000]
    )
    result = chat_completion(
        messages=[{'role': 'user', 'content': prompt}],
        model='reasoning', temperature=0.3
    )

    if result.get('error'):
        return jsonify({'success': False, 'error': result['error']})

    try:
        content = result['content']
        json_start = content.find('{')
        json_end = content.rfind('}') + 1
        if json_start >= 0 and json_end > json_start:
            trends_data = json.loads(content[json_start:json_end])
            return jsonify({'success': True, 'data': trends_data})
    except (json.JSONDecodeError, ValueError):
        pass

    return jsonify({'success': True, 'data': {'summary': result.get('content', '')}})

@analytics_bp.route('/fraud-patterns', methods=['POST'])
def fraud_patterns():
    data = request.json
    result = chat_completion(
        messages=[{'role': 'user', 'content': f'Analyze these fraud detection results and identify patterns:\n\n{json.dumps(data.get("data", {}), indent=2, default=str)[:4000]}'}],
        model='reasoning', temperature=0.3
    )

    if result.get('error'):
        return jsonify({'success': False, 'error': result['error']})

    return jsonify({'success': True, 'data': {'analysis': result.get('content', '')}})

@analytics_bp.route('/generate-report', methods=['POST'])
def generate_report():
    data = request.json
    prompt = REPORT_GENERATION_PROMPT.format(
        insurer_name=data.get('insurerName', 'Unknown'),
        period=data.get('period', 'Current Period'),
        report_data=json.dumps(data.get('data', {}), indent=2, default=str)[:5000]
    )

    result = chat_completion(
        messages=[{'role': 'user', 'content': prompt}],
        model='reasoning', temperature=0.4, max_tokens=4000
    )

    if result.get('error'):
        return jsonify({'success': False, 'error': result['error']})

    return jsonify({'success': True, 'data': {'report': result.get('content', '')}})
