// =======================
// services/bookmarks.js
// =======================
import apiClient from './apiClient';

/* =======================
   BOOKMARKS
======================= */

export const getBookmarks = () => {
  return apiClient.get('/student/bookmarks');
};

export const bookmarkNotice = (noticeId) => {
  return apiClient.post(`/student/notices/${noticeId}/bookmark`);
};

export const removeBookmark = (noticeId) => {
  return apiClient.delete(`/student/notices/${noticeId}/bookmark`);
};
