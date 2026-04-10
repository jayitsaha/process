import json
from flask import Blueprint, request, jsonify
from services.groq_client import chat_completion
from services.prompt_templates import ONBOARDING_AGENT_SYSTEM_PROMPT, PROCESSOR_ASSISTANT_SYSTEM_PROMPT

chat_bp = Blueprint('chat', __name__)

@chat_bp.route('/onboarding', methods=['POST'])
def onboarding_chat():
    data = request.json
    messages = data.get('messages', [])
    current_step = data.get('currentStep', 'company_details')
    extracted_data = data.get('extractedData', {})

    system_prompt = ONBOARDING_AGENT_SYSTEM_PROMPT.format(
        current_step=current_step,
        extracted_data=json.dumps(extracted_data, indent=2, default=str)[:2000]
    )

    llm_messages = [{'role': 'system', 'content': system_prompt}]
    for msg in messages[-20:]:  # Keep last 20 messages
        llm_messages.append({'role': msg.get('role', 'user'), 'content': msg.get('content', '')})

    result = chat_completion(llm_messages, model='reasoning', temperature=0.5, max_tokens=2000)

    if result.get('error'):
        return jsonify({'success': False, 'error': result['error']})

    return jsonify({
        'success': True,
        'data': {
            'message': result['content'],
            'latency_ms': result.get('latency_ms', 0)
        }
    })

@chat_bp.route('/assistant', methods=['POST'])
def assistant_chat():
    data = request.json
    messages = data.get('messages', [])
    claim_context = data.get('claimContext', {})
    policy_config = data.get('policyConfig', {})

    system_prompt = PROCESSOR_ASSISTANT_SYSTEM_PROMPT.format(
        claim_context=json.dumps(claim_context, indent=2, default=str)[:3000],
        policy_config=json.dumps(policy_config, indent=2, default=str)[:3000]
    )

    llm_messages = [{'role': 'system', 'content': system_prompt}]
    for msg in messages[-10:]:
        llm_messages.append({'role': msg.get('role', 'user'), 'content': msg.get('content', '')})

    result = chat_completion(llm_messages, model='fast', temperature=0.3, max_tokens=1000)

    if result.get('error'):
        return jsonify({'success': False, 'error': result['error']})

    return jsonify({
        'success': True,
        'data': {
            'message': result['content'],
            'latency_ms': result.get('latency_ms', 0)
        }
    })
