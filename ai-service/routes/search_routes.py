import json
from flask import Blueprint, request, jsonify
from services.groq_client import chat_completion
from services.prompt_templates import NL_SEARCH_PROMPT

search_bp = Blueprint('search', __name__)

@search_bp.route('/', methods=['POST'])
def nl_search():
    data = request.json
    query = data.get('query', '')

    if not query:
        return jsonify({'success': False, 'error': 'query is required'}), 400

    prompt = NL_SEARCH_PROMPT.format(query=query)
    result = chat_completion(
        messages=[{'role': 'user', 'content': prompt}],
        model='fast', temperature=0.1
    )

    if result.get('error'):
        return jsonify({'success': False, 'error': result['error']})

    try:
        content = result['content']
        json_start = content.find('{')
        json_end = content.rfind('}') + 1
        if json_start >= 0 and json_end > json_start:
            mongo_filter = json.loads(content[json_start:json_end])
            return jsonify({'success': True, 'data': {'filter': mongo_filter}})
    except (json.JSONDecodeError, ValueError):
        pass

    return jsonify({'success': True, 'data': {'filter': {}}})
