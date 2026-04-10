import certifi
from pymongo import MongoClient
from config import MONGODB_URI

client = MongoClient(MONGODB_URI, tlsCAFile=certifi.where())
db = client.get_default_database() if '/' in MONGODB_URI.split('://')[-1] else client['claimflow']

# Collection references (Mongoose lowercases model names for collection names)
claims_collection = db['claims']
policy_configs_collection = db['policyconfigs']
hospitals_collection = db['hospitals']
members_collection = db['members']
insurers_collection = db['insurers']
claim_documents_collection = db['claimdocuments']
