import apiClient from './apiClient';

/* =======================
   HOD SPECIFIC OPERATIONS
======================= */

// Get pending notices for approval
export const getPendingNotices = (params) => {
  return apiClient.get('/hod/pending-notices', { params });
};

// Approve a notice
export const approveNotice = (id, data = {}) => {
  return apiClient.post(`/hod/notices/${id}/approve`, data);
};

// Reject a notice with reason
export const rejectNotice = (id, data) => {
  return apiClient.post(`/hod/notices/${id}/reject`, data);
};

// Add additional information to notice
export const addNoticeInfo = (id, data) => {
  return apiClient.post(`/hod/notices/${id}/add-info`, data);
};

// HOD creates notice (auto-approved)
export const createHodNotice = (formData) => {
  return apiClient.post('/hod/notices', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
};

// Get all notices (approved, pending, rejected)
export const getAllHodNotices = (params) => {
  return apiClient.get('/hod/all-notices', { params });
};

// Get audit trail
export const getAuditTrail = (params) => {
  return apiClient.get('/hod/audit-trail', { params });
};

// Get HOD stats (calculated from notices)
export const getHodStats = async () => {
  try {
    // Fetch all notices to calculate stats
    const [allNoticesRes, pendingRes] = await Promise.all([
      apiClient.get('/hod/all-notices'),
      apiClient.get('/hod/pending-notices')
    ]);

    const allNotices = allNoticesRes.data.data.data || allNoticesRes.data.data || [];
    const pendingNotices = pendingRes.data.data.data || pendingRes.data.data || [];

    const today = new Date().toDateString();
    
    const stats = {
      pending_approvals: pendingNotices.length,
      approved_today: allNotices.filter(n => 
        n.status === 'approved' && 
        new Date(n.approved_at).toDateString() === today
      ).length,
      rejected_today: allNotices.filter(n => 
        n.status === 'rejected' && 
        new Date(n.rejected_at).toDateString() === today
      ).length,
      total_active_notices: allNotices.filter(n => 
        n.status === 'approved' && 
        new Date(n.expiry_date) >= new Date()
      ).length,
      emergency_notices: allNotices.filter(n => 
        n.is_emergency === true && 
        n.status === 'approved'
      ).length,
      draft_notices: allNotices.filter(n => n.status === 'draft').length,
    };

    return {
      data: {
        success: true,
        data: stats
      }
    };
  } catch (error) {
    throw error;
  }
};