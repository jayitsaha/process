import fitz  # PyMuPDF
import base64
from pathlib import Path

def extract_text_from_pdf(file_path):
    """Extract text from a PDF file. Returns text and whether it's text-based."""
    try:
        doc = fitz.open(file_path)
        text = ''
        is_text_based = False

        for page in doc:
            page_text = page.get_text()
            if page_text.strip():
                is_text_based = True
                text += page_text + '\n'

        page_count = len(doc)
        doc.close()
        return {'text': text.strip(), 'is_text_based': is_text_based, 'page_count': page_count}
    except Exception as e:
        return {'text': '', 'is_text_based': False, 'error': str(e)}

def pdf_pages_to_images(file_path, dpi=150):
    """Convert PDF pages to base64-encoded images."""
    try:
        doc = fitz.open(file_path)
        images = []

        for page_num in range(len(doc)):
            page = doc[page_num]
            mat = fitz.Matrix(dpi / 72, dpi / 72)
            pix = page.get_pixmap(matrix=mat)
            img_bytes = pix.tobytes('png')
            b64 = base64.b64encode(img_bytes).decode('utf-8')
            images.append({'page': page_num + 1, 'base64': b64, 'mime': 'image/png'})

        doc.close()
        return images
    except Exception as e:
        return []

def image_to_base64(file_path):
    """Convert an image file to base64."""
    try:
        with open(file_path, 'rb') as f:
            data = f.read()

        ext = Path(file_path).suffix.lower()
        mime_map = {'.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.tiff': 'image/tiff'}
        mime = mime_map.get(ext, 'image/png')

        b64 = base64.b64encode(data).decode('utf-8')
        return {'base64': b64, 'mime': mime}
    except Exception as e:
        return {'error': str(e)}
