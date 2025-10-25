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

/* =======================
   PASSWORD RESET FLOW
======================= */

// Step 1: Request password reset (sends OTP to email)
export const forgotPassword = (email) => {
  return apiClient.post('/forgot-password', { email });
};

// Step 2: Verify OTP
export const verifyOtp = (email, otp) => {
  return apiClient.post('/verify-otp', { 
    email, 
    otp 
  });
};

// Step 3: Resend OTP
export const resendOtp = (email) => {
  return apiClient.post('/resend-otp', { email });
};

// Step 4: Reset password with verified OTP
// IMPORTANT: Backend expects 'password' and 'password_confirmation' (not 'confirm_password')
export const resetPassword = (email, otp, password, passwordConfirmation) => {
  return apiClient.post('/reset-password', { 
    email, 
    otp, 
    password: password,
    password_confirmation: passwordConfirmation // Laravel naming convention
  });
};

/* =======================
   PROFILE UPDATE WITH IMAGE
======================= */

// Get Image URL Helper - Profile pictures ke liye
export const getImageUrl = (path) => {
    if (!path) return null;
    
    // If already a full URL, return as is
    if (path.startsWith('http://') || path.startsWith('https://')) {
        return path;
    }
    
    // Remove 'profiles/' if present in path
    const cleanPath = path.replace(/^profiles\//, '');
    
    // Get base URL from apiClient
    const baseURL = apiClient.defaults.baseURL.replace('/api', '');
    
    // Return full URL: http://yourapi.com/storage/profiles/filename.jpg
    return `${baseURL}/storage/profiles/${cleanPath}`;
};

// Update Profile with Image Upload
export const updateProfile = async (profileData) => {
    try {
        // Create FormData for multipart/form-data
        const formData = new FormData();
        
        // Add text fields
        if (profileData.fullName) formData.append('full_name', profileData.fullName);
        if (profileData.email) formData.append('email', profileData.email);
        if (profileData.phoneNumber) formData.append('phone_number', profileData.phoneNumber);
        if (profileData.dateOfBirth) formData.append('date_of_birth', profileData.dateOfBirth);
        if (profileData.address) formData.append('address', profileData.address);
        if (profileData.semester) formData.append('semester', profileData.semester);
        if (profileData.section) formData.append('section', profileData.section);
        
        // Add profile picture if exists (only new images with file:// URI)
        if (profileData.profileImage && profileData.profileImage.startsWith('file://')) {
            const uri = profileData.profileImage;
            const filename = uri.split('/').pop();
            const match = /\.(\w+)$/.exec(filename);
            const type = match ? `image/${match[1]}` : 'image/jpeg';
            
            formData.append('profile_picture', {
                uri: uri,
                name: filename,
                type: type
            });
        }
        
        // Use apiClient with multipart/form-data
        const response = await apiClient.post('/profile/update', formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
        
        return response;
    } catch (error) {
        console.error('Update profile error:', error.response?.data || error.message);
        throw error;
    }
};

// Delete Profile Picture
export const deleteProfilePicture = () => {
    return apiClient.delete('/profile/picture');
};