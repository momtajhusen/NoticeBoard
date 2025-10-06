// =======================
// services/users.js
// =======================
import apiClient from './apiClient';

/* =======================
   USER MANAGEMENT
======================= */

export const getUsers = (params) => {
  return apiClient.get('/hod/users', { params });
};

export const getUser = (id) => {
  return apiClient.get(`/hod/users/${id}`);
};

export const updateUser = (id, data) => {
  return apiClient.put(`/hod/users/${id}`, data);
};

export const deleteUser = (id) => {
  return apiClient.delete(`/hod/users/${id}`);
};
