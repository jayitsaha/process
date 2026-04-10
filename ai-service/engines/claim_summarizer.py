import json
from services.groq_client import chat_completion
from services.prompt_templates import CLAIM_SUMMARY_PROMPT

def generate_summary(claim_data, ai_results):
    """Generate a plain-English claim summary."""
    prompt = CLAIM_SUMMARY_PROMPT.format(
        claim_data=json.dumps(claim_data, indent=2, default=str)[:3000],
        ai_results=json.dumps(ai_results, indent=2, default=str)[:3000]
    )

    result = chat_completion(
        messages=[{'role': 'user', 'content': prompt}],
        model='fast',
        temperature=0.3,
        max_tokens=500
    )

    if result.get('error'):
        return 'Unable to generate summary.'

    return result.get('content', 'Summary not available.')

def generate_recommendation(ai_results):
    """Generate aggregated recommendation based on all engine results."""
    doc_complete = ai_results.get('docComplete', {})
    policy_brain = ai_results.get('policyBrain', {})
    fraud_shield = ai_results.get('fraudShield', {})

    # Decision logic
    fraud_score = fraud_shield.get('riskScore', 0)
    completeness = doc_complete.get('completenessScore', 100)
    verdict = policy_brain.get('verdict', 'review_required')
    recommended_amount = policy_brain.get('recommendedAmount', 0)

    if fraud_score >= 70:
        action = 'review'
        reasoning = f'High fraud risk (score: {fraud_score}). Manual review recommended.'
    elif completeness < 80:
        action = 'query'
        missing = doc_complete.get('missingDocuments', [])
        reasoning = f'Missing documents: {", ".join(missing)}. Completeness: {completeness}%.'
    elif verdict == 'not_covered':
        action = 'reject'
        reasoning = policy_brain.get('reasoning', 'Not covered under policy.')
    elif verdict == 'covered':
        action = 'approve'
        reasoning = policy_brain.get('reasoning', 'Claim is covered under policy.')
    else:
        action = 'review'
        reasoning = 'Manual review recommended due to partial coverage or complex conditions.'

    return {
        'action': action,
        'amount': recommended_amount,
        'reasoning': reasoning
    }
