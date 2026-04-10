import time
from groq import Groq
from config import GROQ_API_KEY

client = Groq(api_key=GROQ_API_KEY) if GROQ_API_KEY else None

MODELS = {
    'vision': 'llama-3.2-90b-vision-preview',
    'reasoning': 'llama-3.3-70b-versatile',
    'fast': 'llama-3.1-8b-instant',
}

MAX_RETRIES = 3

def _call_with_retry(create_fn, retries=MAX_RETRIES):
    """Call Groq API with automatic retry on rate limit (429)."""
    for attempt in range(retries):
        try:
            start = time.time()
            response = create_fn()
            latency = int((time.time() - start) * 1000)
            content = response.choices[0].message.content
            return {'content': content, 'latency_ms': latency}
        except Exception as e:
            err_str = str(e)
            if '429' in err_str and attempt < retries - 1:
                wait = (attempt + 1) * 15  # 15s, 30s, 45s
                print(f'[Groq] Rate limited, retrying in {wait}s (attempt {attempt + 1}/{retries})')
                time.sleep(wait)
                continue
            return {'error': err_str, 'content': '', 'latency_ms': 0}
    return {'error': 'Max retries exceeded', 'content': '', 'latency_ms': 0}

def chat_completion(messages, model='fast', temperature=0.3, max_tokens=4096):
    if not client:
        return {'error': 'Groq API key not configured', 'content': ''}

    model_id = MODELS.get(model, model)
    result = _call_with_retry(lambda: client.chat.completions.create(
        model=model_id,
        messages=messages,
        temperature=temperature,
        max_tokens=max_tokens,
    ))
    result['model'] = model_id
    return result

def vision_completion(messages, temperature=0.2, max_tokens=4096):
    if not client:
        return {'error': 'Groq API key not configured', 'content': ''}

    result = _call_with_retry(lambda: client.chat.completions.create(
        model=MODELS['vision'],
        messages=messages,
        temperature=temperature,
        max_tokens=max_tokens,
    ))
    result['model'] = MODELS['vision']
    return result
