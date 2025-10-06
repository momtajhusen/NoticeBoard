// =======================
// services/reactions.js
// =======================
import apiClient from './apiClient';

/* =======================
   NOTICE REACTIONS
======================= */

export const reactToNotice = async (noticeId, reactionType) => {
  console.log("📤 [API] reactToNotice:", { noticeId, reactionType });
  try {
    const res = await apiClient.post(`/student/notices/${noticeId}/react`, { reaction: reactionType });
    console.log("✅ [API] reactToNotice success:", res.data);
    return res;
  } catch (error) {
    console.error("❌ [API] reactToNotice failed:", {
      url: `/student/notices/${noticeId}/react`,
      error: error.response?.data || error.message,
    });
    throw error;
  }
};

export const removeReaction = (noticeId) => {
  return apiClient.delete(`/student/notices/${noticeId}/react`);
};

export const getNoticeReactions = (noticeId) => {
  return apiClient.get(`/student/notices/${noticeId}/reactions`);
};