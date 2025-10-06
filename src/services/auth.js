// =======================
// services/auth.js
// =======================
import apiClient from './apiClient';

/* =======================
   AUTHENTICATION
======================= */

export const register = (data) => {
  return apiClient.post('/register', data);
};

export const login = (credentials) => {
  return apiClient.post('/login', credentials);
};

export const studentLogin = (credentials) => {
  return apiClient.post('/student-login', credentials);
};

export const logout = () => {
  return apiClient.post('/logout');
};

export const getProfile = () => {
  return apiClient.get('/profile');
};

export const updateLanguage = (language) => {
  return apiClient.put('/update-language', { preferred_language: language });
};
