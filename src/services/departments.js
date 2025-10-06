// =======================
// services/departments.js
// =======================
import apiClient from './apiClient';

/* =======================
   DEPARTMENTS
======================= */

export const getDepartments = () => {
  return apiClient.get('/departments');
};

export const getDepartment = (id) => {
  return apiClient.get(`/departments/${id}`);
};

export const createDepartment = (data) => {
  return apiClient.post('/hod/departments', data);
};

export const updateDepartment = (id, data) => {
  return apiClient.put(`/hod/departments/${id}`, data);
};

export const deleteDepartment = (id) => {
  return apiClient.delete(`/hod/departments/${id}`);
};