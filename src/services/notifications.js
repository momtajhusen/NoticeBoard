// =======================
// services/notifications.js
// =======================
import apiClient from './apiClient';

/* =======================
   IN-APP NOTIFICATIONS
======================= */

export const getNotifications = (params) => {
  return apiClient.get('/notifications', { params });
};

export const getUnreadNotifications = () => {
  return apiClient.get('/notifications/unread');
};

export const getUnreadCount = () => {
  return apiClient.get('/notifications/unread-count');
};

export const markNotificationAsRead = (id) => {
  return apiClient.post(`/notifications/${id}/read`);
};

export const markAllNotificationsAsRead = () => {
  return apiClient.post('/notifications/mark-all-read');
};

export const deleteNotification = (id) => {
  return apiClient.delete(`/notifications/${id}`);
};
