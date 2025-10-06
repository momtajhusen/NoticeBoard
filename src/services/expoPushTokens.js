// =======================
// services/expoPushTokens.js
// =======================
import apiClient from './apiClient';

/* =======================
   EXPO PUSH TOKENS
======================= */

// Push Notification APIs
export const registerPushToken = (data) => {
  return apiClient.post('/expo-tokens', {
    expo_token: data.token,
    device_type: data.deviceType,
    device_name: data.deviceName,
    app_version: data.appVersion
  });
};

export const getPushTokens = () => {
  return apiClient.get('/expo-tokens');
};

export const deletePushToken = (id) => {
  return apiClient.delete(`/expo-tokens/${id}`);
};