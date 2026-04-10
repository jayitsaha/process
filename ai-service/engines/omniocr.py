import json
import os
from services.groq_client import vision_completion, chat_completion
from services.pdf_extractor import extract_text_from_pdf, pdf_pages_to_images, image_to_base64
from services.prompt_templates import OMNIOCR_EXTRACTION_PROMPT

def extract_from_document(file_path):
    """Extract structured data from a medical document (PDF or image)."""
    if not os.path.exists(file_path):
        return {'error': f'File not found: {file_path}', 'status': 'error'}

    ext = os.path.splitext(file_path)[1].lower()

    if ext == '.pdf':
        return _extract_from_pdf(file_path)
    elif ext in ['.jpg', '.jpeg', '.png', '.tiff']:
        return _extract_from_image(file_path)
    else:
        return {'error': f'Unsupported file type: {ext}', 'status': 'error'}

def _extract_from_pdf(file_path):
    """Extract from PDF - try text first, fall back to vision."""
    pdf_result = extract_text_from_pdf(file_path)

    if pdf_result.get('is_text_based') and len(pdf_result.get('text', '')) > 100:
        # Text-based PDF - use text extraction with LLM
        # Truncate to 4000 chars to fit within fast model limits
        text_content = pdf_result["text"][:4000]
        messages = [
            {'role': 'system', 'content': OMNIOCR_EXTRACTION_PROMPT},
            {'role': 'user', 'content': f'Extract structured data from this medical document text:\n\n{text_content}'}
        ]
        # Try fast model first (higher rate limits), fall back to reasoning
        result = chat_completion(messages, model='fast', temperature=0.1)
        if result.get('error') and ('429' in str(result['error']) or '413' in str(result['error'])):
            result = chat_completion(messages, model='reasoning', temperature=0.1)
    else:
        # Scanned/image PDF - use vision
        images = pdf_pages_to_images(file_path, dpi=150)
        if not images:
            return {'error': 'Failed to convert PDF to images', 'status': 'error'}

        # Use first page for vision (most important info usually there)
        img = images[0]
        result = vision_completion(
            messages=[
                {'role': 'user', 'content': [
                    {'type': 'text', 'text': OMNIOCR_EXTRACTION_PROMPT},
                    {'type': 'image_url', 'image_url': {'url': f'data:{img["mime"]};base64,{img["base64"]}'}}
                ]}
            ]
        )

    if result.get('error'):
        return {'error': result['error'], 'status': 'error', 'latency_ms': result.get('latency_ms', 0)}

    try:
        content = result['content']
        # Try to parse JSON from the response
        json_start = content.find('{')
        json_end = content.rfind('}') + 1
        if json_start >= 0 and json_end > json_start:
            extracted = json.loads(content[json_start:json_end])
        else:
            extracted = {'rawText': content, 'confidence': 0.5}

        extracted['rawText'] = pdf_result.get('text', '')[:2000]
        return {
            'status': 'completed',
            'extractedData': extracted,
            'confidence': extracted.get('confidence', 0.8),
            'latency_ms': result.get('latency_ms', 0)
        }
    except json.JSONDecodeError:
        return {
            'status': 'completed',
            'extractedData': {'rawText': result['content'][:2000], 'confidence': 0.5},
            'confidence': 0.5,
            'latency_ms': result.get('latency_ms', 0)
        }

def _extract_from_image(file_path):
    """Extract from an image file using vision."""
    img = image_to_base64(file_path)
    if img.get('error'):
        return {'error': img['error'], 'status': 'error'}

    result = vision_completion(
        messages=[
            {'role': 'user', 'content': [
                {'type': 'text', 'text': OMNIOCR_EXTRACTION_PROMPT},
                {'type': 'image_url', 'image_url': {'url': f'data:{img["mime"]};base64,{img["base64"]}'}}
            ]}
        ]
    )

    if result.get('error'):
        return {'error': result['error'], 'status': 'error', 'latency_ms': result.get('latency_ms', 0)}

    try:
        content = result['content']
        json_start = content.find('{')
        json_end = content.rfind('}') + 1
        if json_start >= 0 and json_end > json_start:
            extracted = json.loads(content[json_start:json_end])
        else:
            extracted = {'rawText': content, 'confidence': 0.5}

        return {
            'status': 'completed',
            'extractedData': extracted,
            'confidence': extracted.get('confidence', 0.8),
            'latency_ms': result.get('latency_ms', 0)
        }
    except json.JSONDecodeError:
        return {
            'status': 'completed',
            'extractedData': {'rawText': result['content'][:2000], 'confidence': 0.5},
            'confidence': 0.5,
            'latency_ms': result.get('latency_ms', 0)
        }
