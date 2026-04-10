import client from './client';

export const getInsurerReport = (insurerId) => client.get(`/reports/insurer/${insurerId}`).then(r => r.data);
export const getPipelineData = () => client.get('/reports/pipeline').then(r => r.data);
export const getOverview = () => client.get('/reports/overview').then(r => r.data);
export const generateNarrative = (data) => client.post('/reports/generate-narrative', data).then(r => r.data);
export const getProcessorWorkload = () => client.get('/processors/workload').then(r => r.data);
export const getProcessorPerformance = (id) => client.get(`/processors/${id}/performance`).then(r => r.data);
export const getTrends = () => client.get('/ai/analytics/trends').then(r => r.data);
