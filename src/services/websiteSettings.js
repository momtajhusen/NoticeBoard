// =======================
// services/websiteSettings.js
// =======================
import apiClient from './apiClient';

/* =======================
   WEBSITE DISPLAY SETTINGS
======================= */

export const getDisplaySettings = () => {
  return apiClient.get('/hod/display-settings');
};

export const getPublicDisplaySettings = (departmentId) => {
  return apiClient.get(`/website/settings/${departmentId}`);
};

export const updateDisplaySettings = (data) => {
  return apiClient.put('/hod/display-settings', data);
};