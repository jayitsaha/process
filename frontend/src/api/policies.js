import client from './client';

export const getPolicies = () => client.get('/policies').then(r => r.data);
export const getPolicy = (id) => client.get(`/policies/${id}`).then(r => r.data);
export const createPolicy = (data) => client.post('/policies', data).then(r => r.data);
export const updatePolicyConfig = (id, config) => client.put(`/policies/${id}/config`, config).then(r => r.data);
export const uploadPolicyPdf = (id, formData) => client.post(`/policies/${id}/upload-pdf`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => r.data);
