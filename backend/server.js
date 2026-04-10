const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const connectDB = require('./config/db');
const { PORT, UPLOAD_DIR } = require('./config/env');
const errorHandler = require('./middleware/errorHandler');
const requestLogger = require('./middleware/requestLogger');
const setupSocket = require('./config/socket');
const socketEmitter = require('./services/socketEmitter');
const { startSLATracker } = require('./services/slaTracker');

const app = express();
const server = http.createServer(app);

// Connect to MongoDB
connectDB();

// Setup Socket.io
const io = setupSocket(server);
socketEmitter.setIO(io);

// Middleware
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

// Static file serving for uploads
const fs = require('fs');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}
app.use('/uploads', express.static(UPLOAD_DIR));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'ClaimFlow AI Backend is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// Routes
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/hospitals', require('./routes/hospital.routes'));
app.use('/api/insurers', require('./routes/insurer.routes'));
app.use('/api/claims', require('./routes/claim.routes'));
app.use('/api/policies', require('./routes/policy.routes'));
app.use('/api/members', require('./routes/member.routes'));
app.use('/api/onboarding', require('./routes/onboarding.routes'));
app.use('/api/processors', require('./routes/processor.routes'));
app.use('/api/reports', require('./routes/reports.routes'));
app.use('/api/search', require('./routes/search.routes'));
app.use('/api/ai', require('./routes/ai-proxy.routes'));

// Error handler
app.use(errorHandler);

// Start SLA tracker (check every 5 minutes)
startSLATracker(5);

// Start server
server.listen(PORT, () => {
  console.log(`ClaimFlow AI Backend running on port ${PORT}`);
  console.log(`Socket.io attached and listening`);
});

module.exports = { app, server, io };
