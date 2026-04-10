from flask import Blueprint, request, jsonify
from engines.fraudshield import check_fraud

fraud_bp = Blueprint('fraud', __name__)

@fraud_bp.route('/check', methods=['POST'])
def check():
    data = request.json
    claim_data = data.get('claimData', {})
    member_data = data.get('memberData')
    hospital_data = data.get('hospitalData')
    result = check_fraud(claim_data, member_data, hospital_data)
    return jsonify({'success': True, 'data': result})
