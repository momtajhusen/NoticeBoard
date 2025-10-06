// =======================
// services/pushLogs.js
// =======================
import apiClient from './apiClient';

/* =======================
   PUSH NOTIFICATION LOGS
======================= */

export const getPushLogs = (params) => {
  return apiClient.get('/push-logs', { params });
};

export const getPushLog = (id) => {
  return apiClient.get(`/push-logs/${id}`);
};

export const getPushLogStats = (params) => {
  return apiClient.get('/push-logs/stats', { params });
};
