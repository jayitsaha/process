import client from './client';

export const loginUser = async (email, password) => {
  const { data } = await client.post('/auth/login', { email, password });
  return data;
};

export const registerUser = async (userData) => {
  const { data } = await client.post('/auth/register', userData);
  return data;
};

export const getMe = async () => {
  const { data } = await client.get('/auth/me');
  return data;
};

export const getUsers = async () => {
  const { data } = await client.get('/auth/users');
  return data;
};

export const updateUserStatus = async (userId, isActive) => {
  const { data } = await client.put(`/auth/users/${userId}/status`, { isActive });
  return data;
};
