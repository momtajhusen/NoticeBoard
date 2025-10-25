import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, ActivityIndicator, Alert } from 'react-native';
import { rw, rh, rf } from '../constants/responsive';
import { Ionicons } from '@expo/vector-icons';
import AttachmentCard from './AttachmentCard';

const NoticeDetailModal = ({ 
    visible, 
    onClose, 
    notice, 
    loading, 
    theme,
    getCriticalityColor,
    getStatusColor,
    getStatusIcon,
    onEdit,
    onDelete,
    showReactions = false,
    showAttachment = false,
}) => {
    // Check if notice can be edited/deleted
    const canModify = notice && ['draft', 'pending', 'rejected'].includes(notice.status?.toLowerCase());

    const handleDelete = () => {
        Alert.alert(
            'Delete Notice',
            'Are you sure you want to delete this notice? This action cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: () => onDelete && onDelete(notice.id),
                },
            ]
        );
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}
        >
            <View style={styles.modalContainer}>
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
                    ) : notice ? (
                        <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                            <View style={[
                                styles.detailStatusBadge,
                                { backgroundColor: getStatusColor(notice.status) + '20' }
                            ]}>
                                <Ionicons 
                                    name={getStatusIcon(notice.status)} 
                                    size={rf(2)} 
                                    color={getStatusColor(notice.status)} 
                                />
                                <Text style={[
                                    styles.detailStatusText,
                                    { color: getStatusColor(notice.status) }
                                ]}>
                                    {notice.status.toUpperCase()}
                                </Text>
                            </View>

                            <Text style={[styles.detailTitle, { color: theme.text }]}>
                                {notice.title}
                            </Text>

                            <Text style={[styles.detailContent, { color: theme.subtext }]}>
                                {notice.content}
                            </Text>

                            {/* Reactions & Views Section */}
                            {showReactions && (
                                <View style={[styles.statsSection, { backgroundColor: theme.secondary }]}>
                                    <View style={styles.statBox}>
                                        <Ionicons name="eye-outline" size={rf(2.5)} color={theme.accent} />
                                        <Text style={[styles.statValue, { color: theme.text }]}>
                                            {notice.viewCount || 0}
                                        </Text>
                                        <Text style={[styles.statLabel, { color: theme.subtext }]}>Views</Text>
                                    </View>
                                    <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
                                    <View style={styles.statBox}>
                                        <Ionicons name="thumbs-up-outline" size={rf(2.5)} color={theme.accent} />
                                        <Text style={[styles.statValue, { color: theme.text }]}>
                                            {notice.thumbsUpCount || 0}
                                        </Text>
                                        <Text style={[styles.statLabel, { color: theme.subtext }]}>Likes</Text>
                                    </View>
                                    <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
                                    <View style={styles.statBox}>
                                        <Ionicons name="happy-outline" size={rf(2.5)} color="#FFB800" />
                                        <Text style={[styles.statValue, { color: theme.text }]}>
                                            {notice.smileCount || 0}
                                        </Text>
                                        <Text style={[styles.statLabel, { color: theme.subtext }]}>Smiles</Text>
                                    </View>
                                </View>
                            )}

                            {/* Attachment Section */}
                            {showAttachment && notice.attachment && (
                                <AttachmentCard
                                    attachment={notice.attachment}
                                    fileName={notice.file_name}
                                    noticeType={notice.noticeType}
                                    fileMimeType={notice.file_mime_type}
                                    theme={theme}
                                />
                            )}

                            <View style={[styles.detailsGrid, { backgroundColor: theme.secondary }]}>
                                <DetailRow 
                                    icon="pricetag-outline" 
                                    label="Category" 
                                    value={notice.category} 
                                    theme={theme} 
                                />
                                <DetailRow 
                                    icon="alert-circle-outline" 
                                    label="Criticality" 
                                    value={notice.criticality.toUpperCase()}
                                    valueColor={getCriticalityColor(notice.criticality)}
                                    theme={theme} 
                                />
                                <DetailRow 
                                    icon="calendar-outline" 
                                    label="Posted Date" 
                                    value={notice.date} 
                                    theme={theme} 
                                />
                                <DetailRow 
                                    icon="time-outline" 
                                    label="Expiry Date" 
                                    value={notice.expiryDate} 
                                    theme={theme} 
                                />
                                <DetailRow 
                                    icon="school-outline" 
                                    label="Semester" 
                                    value={notice.semester?.length > 0 ? notice.semester.join(', ') : 'N/A'} 
                                    theme={theme} 
                                />
                                <DetailRow 
                                    icon="people-outline" 
                                    label="Section" 
                                    value={notice.section?.length > 0 ? notice.section.join(', ') : 'N/A'} 
                                    theme={theme} 
                                />
                                <DetailRow 
                                    icon="language-outline" 
                                    label="Language" 
                                    value={notice.language?.charAt(0).toUpperCase() + notice.language?.slice(1)} 
                                    theme={theme} 
                                    isLast
                                />
                            </View>

                            {notice.hodComment && (
                                <View style={[styles.commentContainer, { backgroundColor: theme.secondary }]}>
                                    <View style={styles.commentHeader}>
                                        <Ionicons name="chatbubble-outline" size={rf(1.8)} color={theme.accent} />
                                        <Text style={[styles.commentLabel, { color: theme.text }]}>
                                            HOD Comment
                                        </Text>
                                    </View>
                                    <Text style={[styles.commentText, { color: theme.subtext }]}>
                                        {notice.hodComment}
                                    </Text>
                                </View>
                            )}

                            {canModify && (
                                <View style={styles.actionButtonsContainer}>
                                    <TouchableOpacity
                                        style={[styles.actionButton, { backgroundColor: theme.accent }]}
                                        onPress={() => onEdit && onEdit(notice)}
                                    >
                                        <Ionicons name="create-outline" size={rf(1.8)} color="#FFFFFF" />
                                        <Text style={styles.actionButtonText}>Edit Notice</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={[styles.actionButton, { backgroundColor: '#FF4444' }]}
                                        onPress={handleDelete}
                                    >
                                        <Ionicons name="trash-outline" size={rf(1.8)} color="#FFFFFF" />
                                        <Text style={styles.actionButtonText}>Delete</Text>
                                    </TouchableOpacity>
                                </View>
                            )}

                            <View style={{ height: rh(3) }} />
                        </ScrollView>
                    ) : null}
                </View>
            </View>
        </Modal>
    );
};

const DetailRow = ({ icon, label, value, valueColor, theme, isLast = false }) => (
    <View style={[
        styles.detailRow,
        !isLast && { borderBottomWidth: 1, borderBottomColor: theme.border }
    ]}>
        <View style={styles.detailLeft}>
            <Ionicons name={icon} size={rf(1.6)} color={theme.subtext} />
            <Text style={[styles.detailLabel, { color: theme.subtext }]}>{label}</Text>
        </View>
        <Text style={[styles.detailValue, { color: valueColor || theme.text }]} numberOfLines={1}>{value}</Text>
    </View>
);

const styles = StyleSheet.create({
    modalContainer: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        height: '85%',
        borderTopLeftRadius: rw(5),
        borderTopRightRadius: rw(5),
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: rw(4),
        paddingVertical: rh(1.8),
        borderBottomWidth: 1,
    },
    modalTitle: {
        fontSize: rf(2),
        fontWeight: '700',
    },
    modalLoading: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        fontSize: rf(1.6),
        fontWeight: '500',
        marginTop: rh(1),
    },
    modalBody: {
        flex: 1,
        paddingHorizontal: rw(4),
        paddingTop: rh(2),
    },
    detailStatusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        paddingHorizontal: rw(3),
        paddingVertical: rh(0.8),
        borderRadius: rw(2),
        gap: rw(1.5),
        marginBottom: rh(2),
    },
    detailStatusText: {
        fontSize: rf(1.3),
        fontWeight: '700',
    },
    detailTitle: {
        fontSize: rf(2),
        fontWeight: '700',
        marginBottom: rh(1.5),
    },
    detailContent: {
        fontSize: rf(1.4),
        lineHeight: rf(2.1),
        marginBottom: rh(2),
    },
    // Stats Section
    statsSection: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        paddingVertical: rh(2),
        paddingHorizontal: rw(3),
        borderRadius: rw(2.5),
        marginBottom: rh(2),
    },
    statBox: {
        alignItems: 'center',
        flex: 1,
    },
    statValue: {
        fontSize: rf(2.2),
        fontWeight: '700',
        marginTop: rh(0.5),
    },
    statLabel: {
        fontSize: rf(1.2),
        marginTop: rh(0.3),
    },
    statDivider: {
        width: 1,
        height: rh(5),
        marginHorizontal: rw(2),
    },
    detailsGrid: {
        borderRadius: rw(2.5),
        padding: rw(3),
        marginBottom: rh(2),
    },
    detailRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: rh(1.2),
    },
    detailLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: rw(2),
        flex: 1,
    },
    detailLabel: {
        fontSize: rf(1.3),
    },
    detailValue: {
        fontSize: rf(1.3),
        fontWeight: '600',
        flex: 1,
        textAlign: 'right',
    },
    commentContainer: {
        padding: rw(3.5),
        borderRadius: rw(2.5),
        marginBottom: rh(2),
    },
    commentHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: rw(2),
        marginBottom: rh(1),
    },
    commentLabel: {
        fontSize: rf(1.5),
        fontWeight: '700',
    },
    commentText: {
        fontSize: rf(1.3),
        lineHeight: rf(2),
    },
    actionButtonsContainer: {
        flexDirection: 'row',
        gap: rw(3),
        marginTop: rh(1),
    },
    actionButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: rh(1.5),
        borderRadius: rw(2.5),
        gap: rw(1.5),
    },
    actionButtonText: {
        color: '#FFFFFF',
        fontSize: rf(1.4),
        fontWeight: '700',
    },
});

export default NoticeDetailModal