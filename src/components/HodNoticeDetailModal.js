import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Modal, ActivityIndicator, Alert } from 'react-native';
import { useTheme } from '../themes/ThemeContext';
import { rw, rh, rf } from '../constants/responsive';
import { Ionicons } from '@expo/vector-icons';
import { getNotice, approveNotice, rejectNotice } from '../services';
import AttachmentCard from './AttachmentCard';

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
                    status: detailedNotice.status || 'pending',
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
                    // Attachment information
                    attachment: detailedNotice.file_path || null,
                    fileName: detailedNotice.file_name || null,
                    noticeType: detailedNotice.notice_type || 'text',
                    fileMimeType: detailedNotice.file_mime_type || null,
                    // Reaction counts
                    viewCount: detailedNotice.view_count || 0,
                    thumbsUpCount: detailedNotice.thumbs_up_count || 0,
                    smileCount: detailedNotice.smile_count || 0,
                    reactionCount: detailedNotice.reaction_count || 0,
                    isEmergency: detailedNotice.is_emergency || false,
                });
            }
        } catch (error) {
            console.error('Error fetching notice details:', error);
            Alert.alert('Error', 'Failed to load notice details');
        } finally {
            setLoading(false);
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

    const getCriticalityColor = (criticality) => {
        switch (criticality?.toLowerCase()) {
            case 'high': return '#FF4444';
            case 'medium': 
            case 'moderate': return '#FFB800';
            case 'low': return '#00C853';
            default: return theme.subtext;
        }
    };

    const getCriticalityLabel = (criticality) => {
        switch (criticality?.toLowerCase()) {
            case 'high': return 'Urgent';
            case 'medium':
            case 'moderate': return 'Moderate';
            case 'low': return 'Normal';
            default: return 'Normal';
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

    const canModify = notice && notice.status?.toLowerCase() === 'pending';

    return (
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
                                    {/* Emergency Banner */}
                                    {notice.isEmergency && (
                                        <View style={styles.emergencyBanner}>
                                            <Ionicons name="warning" size={rf(1.8)} color="#FFFFFF" />
                                            <Text style={styles.emergencyText}>EMERGENCY NOTICE</Text>
                                        </View>
                                    )}

                                    {/* Status & Criticality Badges */}
                                    <View style={styles.badgesContainer}>
                                        <View style={[styles.statusBadge, { 
                                            backgroundColor: getStatusColor(notice.status) + '20' 
                                        }]}>
                                            <Text style={[styles.statusText, { 
                                                color: getStatusColor(notice.status) 
                                            }]}>
                                                {notice.status?.toUpperCase()}
                                            </Text>
                                        </View>

                                        <View style={[styles.categoryBadge, { backgroundColor: theme.accent + '20' }]}>
                                            <Text style={[styles.categoryLabel, { color: theme.accent }]}>
                                                {notice.category}
                                            </Text>
                                        </View>

                                        <View style={[styles.criticalityBadge, { 
                                            backgroundColor: getCriticalityColor(notice.criticality) + '20' 
                                        }]}>
                                            <View style={[styles.criticalityDot, { 
                                                backgroundColor: getCriticalityColor(notice.criticality) 
                                            }]} />
                                            <Text style={[styles.criticalityText, { 
                                                color: getCriticalityColor(notice.criticality) 
                                            }]}>
                                                {getCriticalityLabel(notice.criticality)}
                                            </Text>
                                        </View>
                                    </View>

                                    {/* Title */}
                                    <Text style={[styles.modalNoticeTitle, { color: theme.text }]}>
                                        {notice.title}
                                    </Text>

                                    {/* Content */}
                                    <Text style={[styles.modalContentText, { color: theme.text }]}>
                                        {notice.content}
                                    </Text>

                                    {/* Attachment */}
                                    {notice.attachment && (
                                        <AttachmentCard
                                            attachment={notice.attachment}
                                            fileName={notice.fileName}
                                            noticeType={notice.noticeType}
                                            fileMimeType={notice.fileMimeType}
                                            theme={theme}
                                        />
                                    )}

                                    {/* Reactions Section (Read-only) */}
                                    <View style={[styles.reactionsSection, { backgroundColor: theme.secondary }]}>
                                        <Text style={[styles.sectionTitle, { color: theme.text }]}>
                                            Student Engagement
                                        </Text>
                                        <View style={styles.statsRow}>
                                            <View style={styles.statBox}>
                                                <Ionicons name="eye-outline" size={rf(2.5)} color={theme.accent} />
                                                <Text style={[styles.statValue, { color: theme.text }]}>
                                                    {notice.viewCount}
                                                </Text>
                                                <Text style={[styles.statLabel, { color: theme.subtext }]}>Views</Text>
                                            </View>
                                            <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
                                            <View style={styles.statBox}>
                                                <Ionicons name="thumbs-up-outline" size={rf(2.5)} color={theme.accent} />
                                                <Text style={[styles.statValue, { color: theme.text }]}>
                                                    {notice.thumbsUpCount}
                                                </Text>
                                                <Text style={[styles.statLabel, { color: theme.subtext }]}>Likes</Text>
                                            </View>
                                            <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
                                            <View style={styles.statBox}>
                                                <Ionicons name="happy-outline" size={rf(2.5)} color="#FFB800" />
                                                <Text style={[styles.statValue, { color: theme.text }]}>
                                                    {notice.smileCount}
                                                </Text>
                                                <Text style={[styles.statLabel, { color: theme.subtext }]}>Smiles</Text>
                                            </View>
                                        </View>
                                    </View>

                                    {/* Notice Information */}
                                    <View style={[styles.infoCard, { backgroundColor: theme.secondary, borderColor: theme.border }]}>
                                        <Text style={[styles.sectionTitle, { color: theme.text, marginBottom: rh(1.5) }]}>
                                            Notice Information
                                        </Text>
                                        <InfoRow 
                                            icon="person" 
                                            label="Created By" 
                                            value={notice.lecturer} 
                                            theme={theme} 
                                        />
                                        <InfoRow 
                                            icon="school" 
                                            label="Target Audience" 
                                            value={`Sem ${notice.semester} • Sec ${notice.section}`} 
                                            theme={theme} 
                                        />
                                        <InfoRow 
                                            icon="calendar" 
                                            label="Expiry Date" 
                                            value={notice.expiryDate} 
                                            theme={theme} 
                                        />
                                        <InfoRow 
                                            icon="time" 
                                            label="Submitted At" 
                                            value={notice.submittedAt} 
                                            theme={theme} 
                                        />
                                        <InfoRow 
                                            icon="language" 
                                            label="Language" 
                                            value={notice.language} 
                                            theme={theme} 
                                            isLast
                                        />
                                    </View>

                                    {/* HOD Comment */}
                                    {notice.hodComment && (
                                        <View style={[styles.commentBox, { 
                                            backgroundColor: theme.secondary, 
                                            borderColor: theme.border 
                                        }]}>
                                            <View style={styles.commentHeader}>
                                                <Ionicons name="chatbubble-outline" size={rf(1.8)} color={theme.accent} />
                                                <Text style={[styles.commentTitle, { color: theme.text }]}>
                                                    HOD Comment
                                                </Text>
                                            </View>
                                            <Text style={[styles.commentText, { color: theme.text }]}>
                                                {notice.hodComment}
                                            </Text>
                                        </View>
                                    )}

                                    {/* Rejection Reason */}
                                    {notice.rejectionReason && (
                                        <View style={[styles.commentBox, { 
                                            backgroundColor: '#FF444420', 
                                            borderColor: '#FF4444' 
                                        }]}>
                                            <View style={styles.commentHeader}>
                                                <Ionicons name="alert-circle" size={rf(1.8)} color="#FF4444" />
                                                <Text style={[styles.commentTitle, { color: '#FF4444' }]}>
                                                    Rejection Reason
                                                </Text>
                                            </View>
                                            <Text style={[styles.commentText, { color: theme.text }]}>
                                                {notice.rejectionReason}
                                            </Text>
                                        </View>
                                    )}

                                    {/* Action Input Fields (Only for pending notices) */}
                                    {canModify && (
                                        <>
                                            <Text style={[styles.inputLabel, { color: theme.text }]}>
                                                Add Comment (Optional)
                                            </Text>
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

                                            <Text style={[styles.inputLabel, { color: theme.text }]}>
                                                Rejection Reason (Required if rejecting)
                                            </Text>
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

                                    <View style={{ height: rh(2) }} />
                                </>
                            )}
                        </ScrollView>
                    )}

                    {/* Action Buttons (Only for pending notices) */}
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
    );
};

const InfoRow = ({ icon, label, value, theme, isLast = false }) => (
    <View style={[
        styles.infoRow,
        !isLast && { borderBottomWidth: 1, borderBottomColor: theme.border }
    ]}>
        <Ionicons name={icon} size={rf(2)} color={theme.subtext} />
        <View style={styles.infoContent}>
            <Text style={[styles.infoLabel, { color: theme.subtext }]}>{label}</Text>
            <Text style={[styles.infoValue, { color: theme.text }]}>{value}</Text>
        </View>
    </View>
);

const styles = StyleSheet.create({
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalContent: { height: '90%', borderTopLeftRadius: rw(5), borderTopRightRadius: rw(5) },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: rw(4), paddingVertical: rh(2), borderBottomWidth: 1 },
    modalTitle: { fontSize: rf(2.2), fontWeight: '700' },
    modalLoading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    loadingText: { fontSize: rf(1.6), fontWeight: '500', marginTop: rh(1) },
    modalBody: { flex: 1, paddingHorizontal: rw(4), paddingVertical: rh(2) },
    emergencyBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FF4444', paddingHorizontal: rw(3), paddingVertical: rh(1), borderRadius: rw(2), marginBottom: rh(2), alignSelf: 'flex-start' },
    emergencyText: { color: '#FFFFFF', fontSize: rf(1.4), fontWeight: '700', letterSpacing: 0.5, marginLeft: rw(2) },
    badgesContainer: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: rw(2), marginBottom: rh(2) },
    statusBadge: { paddingHorizontal: rw(3), paddingVertical: rh(0.8), borderRadius: rw(2) },
    statusText: { fontSize: rf(1.3), fontWeight: '700' },
    categoryBadge: { paddingHorizontal: rw(3), paddingVertical: rh(0.6), borderRadius: rw(1.5) },
    categoryLabel: { fontSize: rf(1.2), fontWeight: '700' },
    criticalityBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: rw(2), paddingVertical: rh(0.6), borderRadius: rw(1.5) },
    criticalityDot: { width: rw(2), height: rw(2), borderRadius: rw(1), marginRight: rw(1.5) },
    criticalityText: { fontSize: rf(1.2), fontWeight: '600' },
    modalNoticeTitle: { fontSize: rf(2.2), fontWeight: '700', lineHeight: rf(2.8), marginBottom: rh(2) },
    modalContentText: { fontSize: rf(1.6), lineHeight: rf(2.4), marginBottom: rh(2) },
    sectionTitle: { fontSize: rf(1.6), fontWeight: '700', marginBottom: rh(1) },
    reactionsSection: { padding: rw(3.5), borderRadius: rw(2.5), marginBottom: rh(2) },
    statsRow: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingTop: rh(1) },
    statBox: { alignItems: 'center', flex: 1 },
    statValue: { fontSize: rf(2.2), fontWeight: '700', marginTop: rh(0.5) },
    statLabel: { fontSize: rf(1.2), marginTop: rh(0.3) },
    statDivider: { width: 1, height: rh(5), marginHorizontal: rw(2) },
    infoCard: { padding: rw(3.5), borderRadius: rw(2.5), borderWidth: 1, marginBottom: rh(2) },
    infoRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: rh(1.2) },
    infoContent: { marginLeft: rw(2), flex: 1 },
    infoLabel: { fontSize: rf(1.2), fontWeight: '600', marginBottom: rh(0.2) },
    infoValue: { fontSize: rf(1.4), fontWeight: '500' },
    commentBox: { padding: rw(3.5), borderRadius: rw(2.5), borderWidth: 1, marginBottom: rh(2) },
    commentHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: rh(1) },
    commentTitle: { fontSize: rf(1.5), fontWeight: '700', marginLeft: rw(2) },
    commentText: { fontSize: rf(1.5), lineHeight: rf(2.2) },
    inputLabel: { fontSize: rf(1.5), fontWeight: '600', marginBottom: rh(0.8) },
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