const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { UPLOAD_DIR } = require('../config/env');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let subDir = 'general';
    if (req.uploadType === 'claim-documents') {
      subDir = `claim-documents/${req.params.id || 'temp'}`;
    } else if (req.uploadType === 'policy-pdfs') {
      subDir = `policy-pdfs/${req.params.insurerId || 'temp'}`;
    } else if (req.uploadType === 'member-data') {
      subDir = `member-data/${req.params.insurerId || 'temp'}`;
    }
    const dir = path.join(UPLOAD_DIR, subDir);
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname.replace(/\s+/g, '_')}`;
    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  const allowed = ['.pdf', '.jpg', '.jpeg', '.png', '.tiff', '.csv', '.json'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`File type ${ext} not allowed`), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB
});

module.exports = upload;
