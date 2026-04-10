import os
from dotenv import load_dotenv
from pathlib import Path

load_dotenv(Path(__file__).parent.parent / '.env')

MONGODB_URI = os.getenv('MONGODB_URI', 'mongodb://localhost:27017/claimflow')
GROQ_API_KEY = os.getenv('GROQ_API_KEY', '')
AI_PORT = int(os.getenv('AI_PORT', 5001))
UPLOAD_DIR = os.getenv('UPLOAD_DIR', str(Path(__file__).parent.parent / 'uploads'))
