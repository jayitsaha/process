from flask import Flask, jsonify
from flask_cors import CORS
from config import AI_PORT

app = Flask(__name__)
CORS(app)

# Register blueprints
from routes.ocr_routes import ocr_bp
from routes.document_routes import document_bp
from routes.policy_routes import policy_bp
from routes.fraud_routes import fraud_bp
from routes.pipeline_routes import pipeline_bp
from routes.chat_routes import chat_bp
from routes.search_routes import search_bp
from routes.analytics_routes import analytics_bp

app.register_blueprint(ocr_bp, url_prefix='/api/ai/ocr')
app.register_blueprint(document_bp, url_prefix='/api/ai/documents')
app.register_blueprint(policy_bp, url_prefix='/api/ai/policy')
app.register_blueprint(fraud_bp, url_prefix='/api/ai/fraud')
app.register_blueprint(pipeline_bp, url_prefix='/api/ai/pipeline')
app.register_blueprint(chat_bp, url_prefix='/api/ai/chat')
app.register_blueprint(search_bp, url_prefix='/api/ai/search')
app.register_blueprint(analytics_bp, url_prefix='/api/ai/analytics')

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({
        'success': True,
        'message': 'ClaimFlow AI Service is running',
        'engines': ['omniocr', 'doccomplete', 'policybrain', 'fraudshield'],
        'features': ['pipeline', 'onboarding_chat', 'assistant', 'nl_search', 'analytics', 'document_suggestions']
    })

if __name__ == '__main__':
    print(f'ClaimFlow AI Service running on port {AI_PORT}')
    app.run(host='0.0.0.0', port=AI_PORT, debug=True)
