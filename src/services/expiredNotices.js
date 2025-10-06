// =======================
// services/expiredNotices.js
// =======================
import apiClient from './apiClient';

/* =======================
   EXPIRED NOTICES
======================= */

export const getExpiredNotices = () => {
  return apiClient.get('/expired-notices');
};

export const getExpiredNotice = (id) => {
  return apiClient.get(`/expired-notices/${id}`);
};
