import client from './client';

export const getInsurers = () => client.get('/insurers').then(r => r.data);
export const getInsurer = (id) => client.get(`/insurers/${id}`).then(r => r.data);
export const updateInsurer = (id, data) => client.put(`/insurers/${id}`, data).then(r => r.data);
export const getInsurerStats = (id) => client.get(`/insurers/${id}/stats`).then(r => r.data);
