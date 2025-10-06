// =======================
// services/views.js
// =======================
import apiClient from './apiClient';

/* =======================
   NOTICE VIEWS
======================= */

export const markNoticeAsViewed = (noticeId) => {
  return apiClient.post(`/student/notices/${noticeId}/view`);
};

export const getNoticeViewCount = (noticeId) => {
  return apiClient.get(`/notices/${noticeId}/view-count`);
};

export const getNoticeViews = (noticeId) => {
  return apiClient.get(`/notices/${noticeId}/views`);
};