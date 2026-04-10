import client from './client';

export const getHospitals = (params) => client.get('/hospitals', { params }).then(r => r.data);
export const searchHospitals = (q) => client.get('/hospitals/search', { params: { q } }).then(r => r.data);
export const getHospital = (id) => client.get(`/hospitals/${id}`).then(r => r.data);
