from flask import Blueprint, request, jsonify
from engines.omniocr import extract_from_document

ocr_bp = Blueprint('ocr', __name__)

@ocr_bp.route('/extract', methods=['POST'])
def extract():
    data = request.json
    file_path = data.get('filePath')
    if not file_path:
        return jsonify({'success': False, 'error': 'filePath is required'}), 400

    result = extract_from_document(file_path)
    return jsonify({'success': result.get('status') != 'error', 'data': result})
