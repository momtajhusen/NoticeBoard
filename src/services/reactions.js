// services/reactions.js
import apiClient from './apiClient';

// React to a notice
export const reactToNotice = async (noticeId, reactionType) => {
  console.log("📤 [API] reactToNotice:", { noticeId, reactionType });
  try {
    const res = await apiClient.post(`/student/notices/${noticeId}/react`, {
      reaction_type: reactionType, // Laravel expects 'reaction_type'
    });
    console.log("✅ [API] reactToNotice success:", res.data);
    return res.data;
  } catch (error) {
    console.error("❌ [API] reactToNotice failed:", error.response?.data || error.message);
    throw error;
  }
};

// Remove a reaction
export const removeReaction = async (noticeId) => {
  try {
    const res = await apiClient.delete(`/student/notices/${noticeId}/react`);
    console.log("✅ [API] removeReaction success:", res.data);
    return res.data;
  } catch (error) {
    console.error("❌ [API] removeReaction failed:", error.response?.data || error.message);
    throw error;
  }
};

// Get reactions for a notice
export const getNoticeReactions = async (noticeId) => {
  try {
    const res = await apiClient.get(`/student/notices/${noticeId}/reactions`);
    return res.data;
  } catch (error) {
    console.error("❌ [API] getNoticeReactions failed:", error.response?.data || error.message);
    throw error;
  }
};
