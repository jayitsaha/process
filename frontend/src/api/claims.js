import client from './client';

// Intake
export const createClaim = (formData) => client.post('/claims', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => r.data);
export const getMySubmissions = () => client.get('/claims/my-submissions').then(r => r.data);
export const getMyQueries = () => client.get('/claims/my-queries').then(r => r.data);
export const respondToQuery = (claimId, queryId, data) => client.post(`/claims/${claimId}/query/${queryId}/respond`, data).then(r => r.data);
export const convertToFinal = (claimId, formData) => client.post(`/claims/${claimId}/convert-to-final`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => r.data);

// Processor
export const getMyQueue = () => client.get('/claims/my-queue').then(r => r.data);
export const getPreAuthQueue = () => client.get('/claims/pre-auth-queue').then(r => r.data);
export const getFinalClaimsQueue = () => client.get('/claims/final-claims-queue').then(r => r.data);
export const getClaimById = (id) => client.get(`/claims/${id}`).then(r => r.data);
export const makeDecision = (id, decision) => client.put(`/claims/${id}/decision`, decision).then(r => r.data);
export const raiseQuery = (id, query) => client.post(`/claims/${id}/query`, query).then(r => r.data);
export const escalateClaim = (id, data) => client.post(`/claims/${id}/escalate`, data).then(r => r.data);
export const uploadDocuments = (id, formData) => client.post(`/claims/${id}/documents`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => r.data);
export const getActivities = (id) => client.get(`/claims/${id}/activities`).then(r => r.data);
export const getHistory = () => client.get('/claims/history').then(r => r.data);

// Manager
export const getAllClaims = (params) => client.get('/claims', { params }).then(r => r.data);
export const getEscalated = () => client.get('/claims/escalated').then(r => r.data);
export const assignClaim = (id, processorId) => client.put(`/claims/${id}/assign`, { processorId }).then(r => r.data);
export const reassignClaim = (id, processorId) => client.put(`/claims/${id}/reassign`, { processorId }).then(r => r.data);
export const overrideClaim = (id, data) => client.put(`/claims/${id}/override`, data).then(r => r.data);
export const getClaimStats = () => client.get('/claims/stats').then(r => r.data);
export const getSLAStatus = () => client.get('/claims/sla-status').then(r => r.data);

// AI
export const suggestDocuments = (data) => client.post('/ai/documents/suggest', data).then(r => r.data);
export const assistantChat = (data) => client.post('/ai/assistant/chat', data).then(r => r.data);
