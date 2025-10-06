import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Modal, ActivityIndicator, Alert } from 'react-native';
import { useTheme } from '../themes/ThemeContext';
import { rw, rh, rf } from '../constants/responsive';
import { Ionicons } from '@expo/vector-icons';
import { getNotice, approveNotice, rejectNotice } from '../services';
import FileViewer from './FileViewer';

const HodNoticeDetailModal = ({
    visible,
    noticeId,
    onClose,
    onActionComplete
}) => {
    const { theme } = useTheme();
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [notice, setNotice] = useState(null);
    const [additionalInfo, setAdditionalInfo] = useState('');
    const [rejectionReason, setRejectionReason] = useState('');
    
    // File viewer states
    const [fileViewerVisible, setFileViewerVisible] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);

    useEffect(() => {
        if (visible && noticeId) {
            fetchNoticeDetails();
        }
    }, [visible, noticeId]);

    const fetchNoticeDetails = async () => {
        try {
            setLoading(true);
            console.log('Fetching notice details for ID:', noticeId);
            
            const response = await getNotice(noticeId);
            console.log('Notice Detail Response:', response.data);
            
            if (response.data.success) {
                const detailedNotice = response.data.data;
                setNotice({
                    id: detailedNotice.id,
                    title: detailedNotice.title,
                    lecturer: detailedNotice.creator?.full_name || 'Unknown',
                    category: detailedNotice.category?.name || 'General',
                    criticality: detailedNotice.criticality || 'medium',
                    status: detailedNotice.status || 'pending', // Add status
                    submittedAt: new Date(detailedNotice.created_at).toLocaleString('en-GB', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                    }),
                    expiryDate: detailedNotice.expiry_date ? new Date(detailedNotice.expiry_date).toLocaleDateString('en-GB') : 'N/A',
                    semester: detailedNotice.target_semesters?.join(', ') || 'All',
                    section: detailedNotice.target_sections?.join(', ') || 'All',
                    content: detailedNotice.content || '',
                    language: detailedNotice.language || 'English',
                    hodComment: detailedNotice.hod_additional_info || null,
                    rejectionReason: detailedNotice.rejection_reason || null,
                    // File information
                    fileUrl: detailedNotice.file_url,
                    fileName: detailedNotice.file_name,
                    fileType: detailedNotice.notice_type || 'text',
                });
            }
        } catch (error) {
            console.error('Error fetching notice details:', error);
            Alert.alert('Error', 'Failed to load notice details');
        } finally {
            setLoading(false);
        }
    };

    const handleViewFile = () => {
        if (notice?.fileUrl) {
            setSelectedFile({
                url: notice.fileUrl,
                name: notice.fileName || 'Attachment',
                type: notice.fileType
            });
            setFileViewerVisible(true);
        }
    };

    const handleApprove = async () => {
        if (submitting || !notice) return;
        
        Alert.alert(
            'Approve Notice',
            'Are you sure you want to approve this notice?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Approve',
                    onPress: async () => {
                        try {
                            setSubmitting(true);
                            
                            const payload = {};
                            if (additionalInfo.trim()) {
                                payload.hod_additional_info = additionalInfo.trim();
                            }
                            
                            const response = await approveNotice(notice.id, payload);
                            
                            if (response.data.success) {
                                Alert.alert('Success', 'Notice approved successfully!');
                                onClose();
                                setAdditionalInfo('');
                                setRejectionReason('');
                                if (onActionComplete) onActionComplete();
                            } else {
                                Alert.alert('Error', response.data.message || 'Failed to approve notice');
                            }
                        } catch (error) {
                            console.error('Error approving notice:', error);
                            Alert.alert('Error', error.response?.data?.message || 'Failed to approve notice');
                        } finally {
                            setSubmitting(false);
                        }
                    }
                }
            ]
        );
    };

    const handleReject = async () => {
        if (submitting || !notice) return;
        
        if (!rejectionReason.trim()) {
            Alert.alert('Error', 'Please provide a reason for rejection');
            return;
        }
        
        Alert.alert(
            'Reject Notice',
            'Are you sure you want to reject this notice?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Reject',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            setSubmitting(true);
                            
                            const response = await rejectNotice(notice.id, {
                                rejection_reason: rejectionReason.trim()
                            });
                            
                            if (response.data.success) {
                                Alert.alert('Success', 'Notice rejected successfully!');
                                onClose();
                                setAdditionalInfo('');
                                setRejectionReason('');
                                if (onActionComplete) onActionComplete();
                            } else {
                                Alert.alert('Error', response.data.message || 'Failed to reject notice');
                            }
                        } catch (error) {
                            console.error('Error rejecting notice:', error);
                            Alert.alert('Error', error.response?.data?.message || 'Failed to reject notice');
                        } finally {
                            setSubmitting(false);
                        }
                    }
                }
            ]
        );
    };

    const getFileIcon = (type) => {
        switch (type?.toLowerCase()) {
            case 'image': return 'image';
            case 'video': return 'videocam';
            case 'pdf': return 'document-text';
            case 'audio': return 'musical-notes';
            case 'csv':
            case 'text': return 'document';
            default: return 'document-attach';
        }
    };

    const getCriticalityColor = (criticality) => {
        switch (criticality?.toLowerCase()) {
            case 'high': return '#FF4444';
            case 'medium': 
            case 'moderate': return '#FFB800';
            case 'low': return '#00C853';
            default: return theme.subtext;
        }
    };

    const getStatusColor = (status) => {
        switch (status?.toLowerCase()) {
            case 'approved': return '#00C853';
            case 'pending': return '#FFB800';
            case 'rejected': return '#FF4444';
            default: return theme.subtext;
        }
    };

    // Check if notice can be approved/rejected (only pending notices)
    const canModify = notice && notice.status?.toLowerCase() === 'pending';

    return (
        <>
            <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: theme.background }]}>
                        <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
                            <Text style={[styles.modalTitle, { color: theme.text }]}>Notice Details</Text>
                            <TouchableOpacity onPress={onClose}>
                                <Ionicons name="close" size={rf(2.5)} color={theme.text} />
                            </TouchableOpacity>
                        </View>

                        {loading ? (
                            <View style={styles.modalLoading}>
                                <ActivityIndicator size="large" color={theme.accent} />
                                <Text style={[styles.loadingText, { color: theme.subtext }]}>Loading details...</Text>
                            </View>
                        ) : (
                            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                                {notice && (
                                    <>
                                        {/* Status Badge */}
                                        <View style={[styles.statusBadge, { 
                                            backgroundColor: getStatusColor(notice.status) + '20' 
                                        }]}>
                                            <Text style={[styles.statusText, { 
                                                color: getStatusColor(notice.status) 
                                            }]}>
                                                {notice.status?.toUpperCase()}
                                            </Text>
                                        </View>

                                        <Text style={[styles.modalNoticeTitle, { color: theme.text }]}>
                                            {notice.title}
                                        </Text>

                                        <View style={[styles.modalInfoCard, { backgroundColor: theme.secondary, borderColor: theme.border }]}>
                                            <View style={styles.modalInfoRow}>
                                                <Text style={[styles.modalLabel, { color: theme.subtext }]}>Lecturer:</Text>
                                                <Text style={[styles.modalValue, { color: theme.text }]}>{notice.lecturer}</Text>
                                            </View>
                                            <View style={styles.modalInfoRow}>
                                                <Text style={[styles.modalLabel, { color: theme.subtext }]}>Category:</Text>
                                                <Text style={[styles.modalValue, { color: theme.text }]}>{notice.category}</Text>
                                            </View>
                                            <View style={styles.modalInfoRow}>
                                                <Text style={[styles.modalLabel, { color: theme.subtext }]}>Criticality:</Text>
                                                <View style={[styles.criticalityBadge, { 
                                                    backgroundColor: getCriticalityColor(notice.criticality) + '20' 
                                                }]}>
                                                    <Text style={[styles.criticalityText, { 
                                                        color: getCriticalityColor(notice.criticality) 
                                                    }]}>
                                                        {notice.criticality.toUpperCase()}
                                                    </Text>
                                                </View>
                                            </View>
                                            <View style={styles.modalInfoRow}>
                                                <Text style={[styles.modalLabel, { color: theme.subtext }]}>Target:</Text>
                                                <Text style={[styles.modalValue, { color: theme.text }]} numberOfLines={1}>
                                                    Sem {notice.semester} • Sec {notice.section}
                                                </Text>
                                            </View>
                                            <View style={styles.modalInfoRow}>
                                                <Text style={[styles.modalLabel, { color: theme.subtext }]}>Expiry:</Text>
                                                <Text style={[styles.modalValue, { color: theme.text }]}>{notice.expiryDate}</Text>
                                            </View>
                                            <View style={styles.modalInfoRow}>
                                                <Text style={[styles.modalLabel, { color: theme.subtext }]}>Language:</Text>
                                                <Text style={[styles.modalValue, { color: theme.text }]}>{notice.language}</Text>
                                            </View>
                                        </View>

                                        <Text style={[styles.modalSectionTitle, { color: theme.text }]}>Content</Text>
                                        <Text style={[styles.modalContentText, { color: theme.text }]}>
                                            {notice.content}
                                        </Text>

                                        {notice.fileUrl && notice.fileType !== 'text' && (
                                            <>
                                                <Text style={[styles.modalSectionTitle, { color: theme.text }]}>Attachment</Text>
                                                <TouchableOpacity
                                                    style={[styles.attachmentCard, { 
                                                        backgroundColor: theme.secondary, 
                                                        borderColor: theme.border 
                                                    }]}
                                                    onPress={handleViewFile}
                                                >
                                                    <View style={[styles.fileIconContainer, { backgroundColor: theme.accent + '20' }]}>
                                                        <Ionicons 
                                                            name={getFileIcon(notice.fileType)} 
                                                            size={rf(3)} 
                                                            color={theme.accent} 
                                                        />
                                                    </View>
                                                    <View style={styles.fileInfo}>
                                                        <Text style={[styles.fileName, { color: theme.text }]} numberOfLines={1}>
                                                            {notice.fileName || 'Attachment'}
                                                        </Text>
                                                        <Text style={[styles.fileType, { color: theme.subtext }]}>
                                                            {notice.fileType?.toUpperCase()} File
                                                        </Text>
                                                    </View>
                                                    <Ionicons name="eye-outline" size={rf(2.5)} color={theme.accent} />
                                                </TouchableOpacity>
                                            </>
                                        )}

                                        {/* Show HOD Comment if exists */}
                                        {notice.hodComment && (
                                            <>
                                                <Text style={[styles.modalSectionTitle, { color: theme.text }]}>HOD Comment</Text>
                                                <View style={[styles.commentBox, { 
                                                    backgroundColor: theme.secondary, 
                                                    borderColor: theme.border 
                                                }]}>
                                                    <Text style={[styles.commentText, { color: theme.text }]}>
                                                        {notice.hodComment}
                                                    </Text>
                                                </View>
                                            </>
                                        )}

                                        {/* Show Rejection Reason if rejected */}
                                        {notice.rejectionReason && (
                                            <>
                                                <Text style={[styles.modalSectionTitle, { color: '#FF4444' }]}>Rejection Reason</Text>
                                                <View style={[styles.commentBox, { 
                                                    backgroundColor: '#FF444420', 
                                                    borderColor: '#FF4444' 
                                                }]}>
                                                    <Text style={[styles.commentText, { color: theme.text }]}>
                                                        {notice.rejectionReason}
                                                    </Text>
                                                </View>
                                            </>
                                        )}

                                        {/* Only show input fields for pending notices */}
                                        {canModify && (
                                            <>
                                                <Text style={[styles.modalSectionTitle, { color: theme.text }]}>Add Comment (Optional)</Text>
                                                <TextInput
                                                    style={[styles.textArea, { 
                                                        backgroundColor: theme.secondary,
                                                        borderColor: theme.border,
                                                        color: theme.text 
                                                    }]}
                                                    placeholder="Add any additional information..."
                                                    placeholderTextColor={theme.subtext}
                                                    multiline
                                                    numberOfLines={4}
                                                    value={additionalInfo}
                                                    onChangeText={setAdditionalInfo}
                                                    editable={!submitting}
                                                />

                                                <Text style={[styles.modalSectionTitle, { color: theme.text }]}>Rejection Reason (Required if rejecting)</Text>
                                                <TextInput
                                                    style={[styles.textArea, { 
                                                        backgroundColor: theme.secondary,
                                                        borderColor: theme.border,
                                                        color: theme.text 
                                                    }]}
                                                    placeholder="Provide reason for rejection..."
                                                    placeholderTextColor={theme.subtext}
                                                    multiline
                                                    numberOfLines={4}
                                                    value={rejectionReason}
                                                    onChangeText={setRejectionReason}
                                                    editable={!submitting}
                                                />
                                            </>
                                        )}
                                    </>
                                )}
                            </ScrollView>
                        )}

                        {/* Only show action buttons for pending notices */}
                        {canModify && (
                            <View style={[styles.modalFooter, { borderTopColor: theme.border }]}>
                                <TouchableOpacity 
                                    style={[styles.modalButton, styles.rejectBtn, submitting && styles.disabledBtn]}
                                    onPress={handleReject}
                                    disabled={submitting}
                                >
                                    {submitting ? (
                                        <ActivityIndicator color="#FFFFFF" size="small" />
                                    ) : (
                                        <>
                                            <Ionicons name="close" size={rf(2)} color="#FFFFFF" />
                                            <Text style={styles.rejectBtnText}>Reject</Text>
                                        </>
                                    )}
                                </TouchableOpacity>
                                <TouchableOpacity 
                                    style={[styles.modalButton, styles.approveBtn, submitting && styles.disabledBtn]}
                                    onPress={handleApprove}
                                    disabled={submitting}
                                >
                                    {submitting ? (
                                        <ActivityIndicator color="#FFFFFF" size="small" />
                                    ) : (
                                        <>
                                            <Ionicons name="checkmark" size={rf(2)} color="#FFFFFF" />
                                            <Text style={styles.approveBtnText}>Approve</Text>
                                        </>
                                    )}
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>
                </View>
            </Modal>

            <FileViewer
                visible={fileViewerVisible}
                fileUrl={selectedFile?.url}
                fileType={selectedFile?.type}
                fileName={selectedFile?.name}
                onClose={() => {
                    setFileViewerVisible(false);
                    setSelectedFile(null);
                }}
            />
        </>
    );
};

const styles = StyleSheet.create({
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalContent: { height: '90%', borderTopLeftRadius: rw(5), borderTopRightRadius: rw(5) },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: rw(4), paddingVertical: rh(2), borderBottomWidth: 1 },
    modalTitle: { fontSize: rf(2.2), fontWeight: '700' },
    modalLoading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    loadingText: { fontSize: rf(1.6), fontWeight: '500', marginTop: rh(1) },
    modalBody: { flex: 1, paddingHorizontal: rw(4), paddingVertical: rh(2) },
    statusBadge: {
        alignSelf: 'flex-start',
        paddingHorizontal: rw(3),
        paddingVertical: rh(0.8),
        borderRadius: rw(2),
        marginBottom: rh(1.5),
    },
    statusText: { fontSize: rf(1.3), fontWeight: '700' },
    modalNoticeTitle: { fontSize: rf(2), fontWeight: '700', marginBottom: rh(2) },
    modalInfoCard: { padding: rw(4), borderRadius: rw(3), borderWidth: 1, marginBottom: rh(2), gap: rh(1.5) },
    modalInfoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    modalLabel: { fontSize: rf(1.5), fontWeight: '600' },
    modalValue: { fontSize: rf(1.5), fontWeight: '500', flex: 1, textAlign: 'right' },
    criticalityBadge: { flexDirection: 'row', alignItems: 'center', gap: rw(1), paddingHorizontal: rw(2), paddingVertical: rh(0.5), borderRadius: rw(1.5) },
    criticalityText: { fontSize: rf(1.2), fontWeight: '600' },
    modalSectionTitle: { fontSize: rf(1.8), fontWeight: '700', marginTop: rh(2), marginBottom: rh(1) },
    modalContentText: { fontSize: rf(1.6), lineHeight: rf(2.4), marginBottom: rh(2) },
    attachmentCard: { flexDirection: 'row', alignItems: 'center', padding: rw(3), borderRadius: rw(2.5), borderWidth: 1, marginBottom: rh(2), gap: rw(3) },
    fileIconContainer: { width: rw(14), height: rw(14), borderRadius: rw(2), justifyContent: 'center', alignItems: 'center' },
    fileInfo: { flex: 1 },
    fileName: { fontSize: rf(1.5), fontWeight: '600', marginBottom: rh(0.3) },
    fileType: { fontSize: rf(1.3) },
    commentBox: {
        padding: rw(3),
        borderRadius: rw(2),
        borderWidth: 1,
        marginBottom: rh(2),
    },
    commentText: { fontSize: rf(1.5), lineHeight: rf(2.2) },
    textArea: { borderWidth: 1, borderRadius: rw(2), padding: rw(3), fontSize: rf(1.5), marginBottom: rh(2), textAlignVertical: 'top' },
    modalFooter: { flexDirection: 'row', gap: rw(3), paddingHorizontal: rw(4), paddingVertical: rh(2), borderTopWidth: 1 },
    modalButton: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: rw(2), paddingVertical: rh(1.8), borderRadius: rw(3) },
    rejectBtn: { backgroundColor: '#FF4444' },
    rejectBtnText: { color: '#FFFFFF', fontSize: rf(1.6), fontWeight: '700' },
    approveBtn: { backgroundColor: '#00C853' },
    approveBtnText: { color: '#FFFFFF', fontSize: rf(1.6), fontWeight: '700' },
    disabledBtn: { opacity: 0.6 },
});

export default HodNoticeDetailModal;