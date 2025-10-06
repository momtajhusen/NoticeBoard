import apiClient from './apiClient';

/* =======================
   STUDENT REACTIONS & INTERACTIONS
======================= */

// React to notice (thumbs_up, heart, smile, celebrate)
export const reactToNotice = (noticeId, reactionType) => {
  return apiClient.post(`/student/notices/${noticeId}/react`, {
    reaction_type: reactionType
  });
};

// Remove reaction
export const removeReaction = (noticeId) => {
  return apiClient.delete(`/student/notices/${noticeId}/react`);
};

// Get notice reactions breakdown
export const getNoticeReactions = (noticeId) => {
  return apiClient.get(`/student/notices/${noticeId}/reactions`);
};

// Mark notice as viewed
export const markNoticeAsViewed = (noticeId) => {
  return apiClient.post(`/student/notices/${noticeId}/view`);
};

/* =======================
   BOOKMARKS
======================= */

// Bookmark notice
export const bookmarkNotice = (noticeId) => {
  return apiClient.post(`/student/notices/${noticeId}/bookmark`);
};

// Remove bookmark
export const removeBookmark = (noticeId) => {
  return apiClient.delete(`/student/notices/${noticeId}/bookmark`);
};

// Get my bookmarks
export const getMyBookmarks = (params) => {
  return apiClient.get('/student/bookmarks', { params });
};