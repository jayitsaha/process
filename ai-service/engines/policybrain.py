import json
from services.groq_client import chat_completion
from services.pdf_extractor import extract_text_from_pdf
from services.prompt_templates import (
    POLICYBRAIN_RULE_EXTRACTION_PROMPT,
    POLICYBRAIN_COVERAGE_CHECK_PROMPT,
    POLICYBRAIN_SETTLEMENT_PROMPT
)

def extract_rules_from_pdf(file_path):
    """Extract policy rules from a PDF document."""
    pdf_result = extract_text_from_pdf(file_path)
    text = pdf_result.get('text', '')

    if not text:
        return {'error': 'Could not extract text from PDF', 'status': 'error'}

    # Truncate to fit context window
    text = text[:12000]

    messages = [
        {'role': 'system', 'content': POLICYBRAIN_RULE_EXTRACTION_PROMPT},
        {'role': 'user', 'content': f'Extract all rules from this health insurance policy document:\n\n{text}'}
    ]

    # Try reasoning model first, fall back to fast if rate limited
    result = chat_completion(messages, model='reasoning', temperature=0.1, max_tokens=8000)

    if result.get('error') and ('429' in str(result['error']) or '413' in str(result['error'])):
        print('[PolicyBrain] Reasoning model unavailable, falling back to fast model with truncated text')
        truncated_text = text[:6000]
        fallback_messages = [
            {'role': 'system', 'content': POLICYBRAIN_RULE_EXTRACTION_PROMPT},
            {'role': 'user', 'content': f'Extract all rules from this health insurance policy document:\n\n{truncated_text}'}
        ]
        result = chat_completion(fallback_messages, model='fast', temperature=0.1, max_tokens=4096)

    if result.get('error'):
        return {'error': result['error'], 'status': 'error'}

    try:
        content = result['content']
        json_start = content.find('{')
        json_end = content.rfind('}') + 1
        if json_start >= 0 and json_end > json_start:
            rules = json.loads(content[json_start:json_end])
            return {'status': 'completed', 'rules': rules, 'latency_ms': result.get('latency_ms', 0)}
    except json.JSONDecodeError:
        pass

    return {'status': 'error', 'error': 'Failed to parse extracted rules', 'raw': result.get('content', '')[:1000]}

def check_coverage(claim_data, policy_config):
    """Check if a claim is covered under the policy."""
    prompt = POLICYBRAIN_COVERAGE_CHECK_PROMPT.format(
        claim_data=json.dumps(claim_data, indent=2, default=str),
        policy_config=json.dumps(policy_config, indent=2, default=str)
    )

    msgs = [{'role': 'user', 'content': prompt}]
    result = chat_completion(msgs, model='reasoning', temperature=0.1, max_tokens=4096)

    if result.get('error') and '429' in str(result['error']):
        print('[PolicyBrain] Coverage check: reasoning model rate limited, falling back to fast')
        result = chat_completion(msgs, model='fast', temperature=0.1, max_tokens=4096)

    if result.get('error'):
        return {'error': result['error'], 'status': 'error'}

    try:
        content = result['content']
        json_start = content.find('{')
        json_end = content.rfind('}') + 1
        if json_start >= 0 and json_end > json_start:
            coverage = json.loads(content[json_start:json_end])
            coverage['status'] = 'completed'
            coverage['latency_ms'] = result.get('latency_ms', 0)
            return coverage
    except json.JSONDecodeError:
        pass

    return {'status': 'error', 'error': 'Failed to parse coverage analysis'}

def calculate_settlement(line_items, policy_rules, coverage_verdict):
    """Calculate settlement amount based on policy rules."""
    prompt = POLICYBRAIN_SETTLEMENT_PROMPT.format(
        line_items=json.dumps(line_items, indent=2, default=str),
        policy_rules=json.dumps(policy_rules, indent=2, default=str),
        coverage_verdict=json.dumps(coverage_verdict, indent=2, default=str)
    )

    result = chat_completion(
        messages=[
            {'role': 'user', 'content': prompt}
        ],
        model='reasoning',
        temperature=0.1
    )

    if result.get('error'):
        return {'error': result['error'], 'status': 'error'}

    try:
        content = result['content']
        json_start = content.find('{')
        json_end = content.rfind('}') + 1
        if json_start >= 0 and json_end > json_start:
            settlement = json.loads(content[json_start:json_end])
            settlement['status'] = 'completed'
            settlement['latency_ms'] = result.get('latency_ms', 0)
            return settlement
    except json.JSONDecodeError:
        pass

    return {'status': 'error', 'error': 'Failed to calculate settlement'}
