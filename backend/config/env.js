const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '..', '..', '.env') });

module.exports = {
  PORT: process.env.PORT || 5000,
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/claimflow',
  JWT_SECRET: process.env.JWT_SECRET || 'claimflow-super-secret-key-2026',
  AI_SERVICE_URL: process.env.AI_SERVICE_URL || 'http://localhost:5001',
  UPLOAD_DIR: path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads')),
  NODE_ENV: process.env.NODE_ENV || 'development',
};
