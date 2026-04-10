import client from './client';

export const getSessions = (params) => client.get('/onboarding', { params }).then(r => r.data);
export const startOnboarding = () => client.post('/onboarding/start').then(r => r.data);
export const sendChat = (sessionId, message) => client.post(`/onboarding/${sessionId}/chat`, { message }).then(r => r.data);
export const getSession = (sessionId) => client.get(`/onboarding/${sessionId}`).then(r => r.data);
export const uploadPolicy = (sessionId, formData) => client.post(`/onboarding/${sessionId}/upload-policy`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => r.data);
export const uploadMembers = (sessionId, formData) => client.post(`/onboarding/${sessionId}/upload-members`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => r.data);
export const confirmOnboarding = (sessionId) => client.post(`/onboarding/${sessionId}/confirm`).then(r => r.data);
