// =======================
// services/noticeHistory.js
// =======================
import apiClient from './apiClient';

/* =======================
   NOTICE HISTORY
======================= */

export const getNoticeHistory = (noticeId) => {
  return apiClient.get(`/notices/${noticeId}/history`);
};

export const getHistoryEntry = (id) => {
  return apiClient.get(`/notice-history/${id}`);
};