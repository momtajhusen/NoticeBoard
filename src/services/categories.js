// =======================
// services/categories.js
// =======================
import apiClient from './apiClient';

/* =======================
   CATEGORIES
======================= */

export const getCategories = () => {
  return apiClient.get('/categories');
};

export const createCategory = (data) => {
  return apiClient.post('/categories', data);
};

export const updateCategory = (id, data) => {
  return apiClient.put(`/categories/${id}`, data);
};

export const deleteCategory = (id) => {
  return apiClient.delete(`/categories/${id}`);
};
