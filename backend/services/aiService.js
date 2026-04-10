const axios = require('axios');
const { AI_SERVICE_URL } = require('../config/env');

const aiClient = axios.create({
  baseURL: AI_SERVICE_URL,
  timeout: 300000, // 5 minutes for AI operations (pipeline makes multiple Groq calls)
});

const aiService = {
  async runPipeline(claimId, documentPaths, phase, policyConfigId, claimData, memberId, hospitalId) {
    const { data } = await aiClient.post('/api/ai/pipeline/run', {
      claimId, documentPaths, phase, policyConfigId, claimData, memberId, hospitalId
    });
    return data;
  },

  async extractOcr(filePath) {
    const { data } = await aiClient.post('/api/ai/ocr/extract', { filePath });
    return data;
  },

  async classifyDocument(filePath) {
    const { data } = await aiClient.post('/api/ai/documents/classify', { filePath });
    return data;
  },

  async checkCompleteness(documents, phase, policyConfigId) {
    const { data } = await aiClient.post('/api/ai/documents/check-completeness', {
      documents, phase, policyConfigId
    });
    return data;
  },

  async extractPolicyRules(filePath) {
    const { data } = await aiClient.post('/api/ai/policy/extract-rules', { filePath });
    return data;
  },

  async checkCoverage(claimData, policyConfig) {
    const { data } = await aiClient.post('/api/ai/policy/check-coverage', { claimData, policyConfig });
    return data;
  },

  async checkFraud(claimData, memberData, hospitalData) {
    const { data } = await aiClient.post('/api/ai/fraud/check', { claimData, memberData, hospitalData });
    return data;
  },

  async onboardingChat(messages, currentStep, extractedData) {
    const { data } = await aiClient.post('/api/ai/chat/onboarding', {
      messages, currentStep, extractedData
    });
    return data;
  },

  async assistantChat(messages, claimContext, policyConfig) {
    const { data } = await aiClient.post('/api/ai/chat/assistant', {
      messages, claimContext, policyConfig
    });
    return data;
  },

  async nlSearch(query) {
    const { data } = await aiClient.post('/api/ai/search', { query });
    return data;
  },

  async getAnalytics(type, analyticsData) {
    const { data } = await aiClient.post(`/api/ai/analytics/${type}`, { data: analyticsData });
    return data;
  },

  async suggestDocuments(diagnosis, claimType, icdCodes) {
    const { data } = await aiClient.post('/api/ai/documents/suggest', {
      diagnosis, claimType, icdCodes
    });
    return data;
  },

  async generateReport(insurerName, period, reportData) {
    const { data } = await aiClient.post('/api/ai/analytics/generate-report', {
      insurerName, period, data: reportData
    });
    return data;
  }
};

module.exports = aiService;
