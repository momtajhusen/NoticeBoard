// =======================
// services/notices.js
// =======================
import apiClient from './apiClient';

/* =======================
   NOTICES - COMMON
======================= */

export const getNotices = (params) => {
  return apiClient.get('/notices', { params });
};

export const getNotice = (id) => {
  return apiClient.get(`/notices/${id}`);
};

export const getMyNotices = () => {
  return apiClient.get('/my-notices');
};

export const getNoticeById = (id) => {
  return apiClient.get(`/notices/${id}`);
};

export const createNotice = (formData) => {
  return apiClient.post('/notices', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
};

export const getExpiredNotices = () => {
  return apiClient.get('/expired-notices');
};

export const updateNotice = (id, data) => {
  return apiClient.put(`/notices/${id}`, data);
};

export const deleteNotice = (id) => {
  return apiClient.delete(`/notices/${id}`);
};

export const getWebsiteNotices = (departmentId) => {
  return apiClient.get('/website/notices', { params: { department_id: departmentId } });
};
