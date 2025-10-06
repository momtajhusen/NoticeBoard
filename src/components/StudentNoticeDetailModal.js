import React, { useState, useEffect } from 'react';
import { 
    View, 
    Text, 
    StyleSheet, 
    ScrollView, 
    TouchableOpacity, 
    Modal, 
    ActivityIndicator,
    Alert 
} from 'react-native';
import { useTheme } from '../themes/ThemeContext';
import { rw, rh, rf } from '../constants/responsive';
import { Ionicons } from '@expo/vector-icons';
import { 
    getNotice,
    reactToNotice, 
    removeReaction, 
    getNoticeReactions, 
    markNoticeAsViewed 
} from '../services';

const StudentNoticeDetailModal = ({
    visible,
    noticeId,
    onClose,
    onReactionUpdate
}) => {
    const { theme } = useTheme();
    const [loading, setLoading] = useState(false);
    const [selectedNotice, setSelectedNotice] = useState(null);
    const [reactionBreakdown, setReactionBreakdown] = useState({});

    // Reaction types matching backend
    const reactionTypes = [
        { icon: 'thumbs-up', label: 'thumbs_up', displayLabel: 'Like', color: '#4267B2' },
        { icon: 'heart', label: 'heart', displayLabel: 'Love', color: '#FF4444' },
        { icon: 'happy', label: 'smile', displayLabel: 'Happy', color: '#FFB800' },
        { icon: 'star', label: 'celebrate', displayLabel: 'Star', color: '#FFD700' },
    ];

    useEffect(() => {
        if (visible && noticeId) {
            fetchNoticeDetails();
        }
    }, [visible, noticeId]);

    const fetchNoticeDetails = async () => {
        try {
            setLoading(true);
            
            // Mark as viewed (non-blocking)
            markNoticeAsViewed(noticeId).catch(err => 
                console.log('Error marking as viewed:', err)
            );
            
            // Fetch full notice details
            const response = await getNotice(noticeId);
            console.log('Notice Detail Response:', response.data);
            
            if (response.data.success) {
                setSelectedNotice(response.data.data);
            }
            
            // Fetch reaction breakdown
            await fetchReactionBreakdown();
            
        } catch (error) {
            console.error('Error fetching notice details:', error);
            Alert.alert('Error', 'Failed to load notice details');
        } finally {
            setLoading(false);
        }
    };

    const fetchReactionBreakdown = async () => {
        try {
            const reactionsResponse = await getNoticeReactions(noticeId);
            console.log('Reactions Response:', reactionsResponse.data);
            
            if (reactionsResponse.data.success) {
                const breakdown = reactionsResponse.data.data.breakdown || [];
                
                // Convert array to object
                const breakdownObj = {};
                breakdown.forEach(item => {
                    breakdownObj[item.reaction_type] = item.count;
                });
                
                setReactionBreakdown(breakdownObj);
            }
        } catch (error) {
            console.error('Error fetching reactions:', error);
        }
    };

    const handleReaction = async (reactionType) => {
        if (!selectedNotice) return;

        try {
            if (selectedNotice.user_has_reacted) {
                // Remove reaction
                console.log('Removing reaction from notice:', noticeId);
                await removeReaction(noticeId);
                
                setSelectedNotice(prev => ({
                    ...prev,
                    user_has_reacted: false,
                    user_reaction_type: null,
                    reaction_count: Math.max(0, (prev.reaction_count || 0) - 1)
                }));
            } else {
                // Add reaction
                console.log('Adding reaction to notice:', noticeId, 'Type:', reactionType);
                await reactToNotice(noticeId, reactionType);
                
                setSelectedNotice(prev => ({
                    ...prev,
                    user_has_reacted: true,
                    user_reaction_type: reactionType,
                    reaction_count: (prev.reaction_count || 0) + 1
                }));
            }
            
            // Refresh reaction breakdown
            await fetchReactionBreakdown();
            
            // Notify parent component
            if (onReactionUpdate) {
                onReactionUpdate(noticeId, {
                    user_has_reacted: !selectedNotice.user_has_reacted,
                    user_reaction_type: selectedNotice.user_has_reacted ? null : reactionType,
                    reaction_count: selectedNotice.user_has_reacted 
                        ? Math.max(0, (selectedNotice.reaction_count || 0) - 1)
                        : (selectedNotice.reaction_count || 0) + 1
                });
            }
        } catch (error) {
            console.error('Error handling reaction:', error);
            Alert.alert('Error', 'Failed to update reaction');
        }
    };

    const getCriticalityColor = (criticality) => {
        switch (criticality?.toLowerCase()) {
            case 'high': return '#FF4444';
            case 'medium': return '#FFB800';
            case 'low': return '#00C853';
            default: return theme.subtext;
        }
    };

    const getCriticalityLabel = (criticality) => {
        switch (criticality?.toLowerCase()) {
            case 'high': return 'Urgent';
            case 'medium': return 'Moderate';
            case 'low': return 'Normal';
            default: return 'Normal';
        }
    };

    const getFileIcon = (type) => {
        const fileType = type?.toLowerCase() || '';
        if (fileType.includes('pdf')) return 'document-text';
        if (fileType.includes('image') || fileType.includes('jpg') || fileType.includes('png')) return 'image';
        if (fileType.includes('video') || fileType.includes('mp4')) return 'videocam';
        if (fileType.includes('audio') || fileType.includes('mp3')) return 'musical-notes';
        return 'attach';
    };

    const getReactionIcon = (reactionType) => {
        const reaction = reactionTypes.find(r => r.label === reactionType);
        return reaction ? reaction.icon : 'happy-outline';
    };

    const getReactionColor = (reactionType) => {
        const reaction = reactionTypes.find(r => r.label === reactionType);
        return reaction ? reaction.color : theme.accent;
    };

    const getReactionDisplayLabel = (reactionType) => {
        const reaction = reactionTypes.find(r => r.label === reactionType);
        return reaction ? reaction.displayLabel : reactionType;
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    };

    const formatTime = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <Modal
            animationType="slide"
            transparent={true}
            visible={visible}
            onRequestClose={onClose}
        >
            <View style={styles.modalContainer}>
                <View style={[styles.modalContent, { backgroundColor: theme.primary }]}>
                    {/* Header */}
                    <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
                        <Text style={[styles.modalTitle, { color: theme.text }]}>Notice Details</Text>
                        <TouchableOpacity onPress={onClose}>
                            <Ionicons name="close" size={rf(2.8)} color={theme.text} />
                        </TouchableOpacity>
                    </View>

                    {loading ? (
                        <View style={styles.loadingContainer}>
                            <ActivityIndicator size="large" color={theme.accent} />
                            <Text style={[styles.loadingText, { color: theme.subtext }]}>Loading details...</Text>
                        </View>
                    ) : (
                        selectedNotice && (
                            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                                {/* Emergency Banner */}
                                {selectedNotice.is_emergency && (
                                    <View style={styles.emergencyBanner}>
                                        <Ionicons name="warning" size={rf(1.8)} color="#FFFFFF" />
                                        <Text style={styles.emergencyText}>EMERGENCY NOTICE</Text>
                                    </View>
                                )}

                                {/* Category and Criticality Badges */}
                                <View style={styles.modalBadges}>
                                    <View style={[styles.categoryBadge, { backgroundColor: theme.accent + '20' }]}>
                                        <Text style={[styles.categoryLabel, { color: theme.accent }]}>
                                            {selectedNotice.category?.name || 'General'}
                                        </Text>
                                    </View>
                                    <View style={[styles.criticalityBadge, { backgroundColor: getCriticalityColor(selectedNotice.criticality) + '20' }]}>
                                        <View style={[styles.criticalityDot, { backgroundColor: getCriticalityColor(selectedNotice.criticality) }]} />
                                        <Text style={[styles.criticalityText, { color: getCriticalityColor(selectedNotice.criticality) }]}>
                                            {getCriticalityLabel(selectedNotice.criticality)}
                                        </Text>
                                    </View>
                                </View>

                                {/* Title */}
                                <Text style={[styles.modalNoticeTitle, { color: theme.text }]}>
                                    {selectedNotice.title}
                                </Text>

                                {/* Content */}
                                <Text style={[styles.modalNoticeContent, { color: theme.text }]}>
                                    {selectedNotice.display_content || selectedNotice.content || 'No content available'}
                                </Text>

                                {/* Attachments */}
                                {selectedNotice.file_path && (
                                    <View style={styles.attachmentsSection}>
                                        <Text style={[styles.sectionTitle, { color: theme.text }]}>
                                            Attachment
                                        </Text>
                                        <TouchableOpacity 
                                            style={[styles.attachmentItem, { backgroundColor: theme.secondary, borderColor: theme.border }]}
                                        >
                                            <Ionicons 
                                                name={getFileIcon(selectedNotice.file_mime_type)} 
                                                size={rf(2.5)} 
                                                color={theme.accent} 
                                            />
                                            <View style={styles.attachmentInfo}>
                                                <Text style={[styles.attachmentName, { color: theme.text }]}>
                                                    {selectedNotice.file_name || 'Attachment'}
                                                </Text>
                                                <Text style={[styles.attachmentType, { color: theme.subtext }]}>
                                                    {selectedNotice.notice_type?.toUpperCase() || 'FILE'}
                                                </Text>
                                            </View>
                                            <Ionicons name="download-outline" size={rf(2)} color={theme.accent} />
                                        </TouchableOpacity>
                                    </View>
                                )}

                                {/* Reaction Breakdown */}
                                {Object.keys(reactionBreakdown).length > 0 && (
                                    <View style={styles.reactionBreakdownSection}>
                                        <Text style={[styles.sectionTitle, { color: theme.text }]}>
                                            Reactions ({selectedNotice.reaction_count || 0})
                                        </Text>
                                        <View style={styles.reactionBreakdownList}>
                                            {Object.entries(reactionBreakdown).map(([type, count]) => (
                                                <View key={type} style={[styles.reactionBreakdownItem, { backgroundColor: theme.secondary }]}>
                                                    <Ionicons 
                                                        name={getReactionIcon(type)} 
                                                        size={rf(2)} 
                                                        color={getReactionColor(type)} 
                                                    />
                                                    <Text style={[styles.reactionBreakdownLabel, { color: theme.text }]}>
                                                        {getReactionDisplayLabel(type)}
                                                    </Text>
                                                    <Text style={[styles.reactionBreakdownCount, { color: theme.subtext }]}>
                                                        {count}
                                                    </Text>
                                                </View>
                                            ))}
                                        </View>
                                    </View>
                                )}

                                {/* Notice Information */}
                                <View style={styles.infoSection}>
                                    <Text style={[styles.sectionTitle, { color: theme.text }]}>
                                        Notice Information
                                    </Text>
                                    
                                    <View style={styles.infoRow}>
                                        <Ionicons name="person" size={rf(2)} color={theme.subtext} />
                                        <View style={styles.infoContent}>
                                            <Text style={[styles.infoLabel, { color: theme.subtext }]}>Created By</Text>
                                            <Text style={[styles.infoValue, { color: theme.text }]}>
                                                {selectedNotice.creator?.full_name || 'Unknown'}
                                            </Text>
                                        </View>
                                    </View>

                                    <View style={styles.infoRow}>
                                        <Ionicons name="business" size={rf(2)} color={theme.subtext} />
                                        <View style={styles.infoContent}>
                                            <Text style={[styles.infoLabel, { color: theme.subtext }]}>Department</Text>
                                            <Text style={[styles.infoValue, { color: theme.text }]}>
                                                {selectedNotice.department?.name || 'N/A'}
                                            </Text>
                                        </View>
                                    </View>

                                    <View style={styles.infoRow}>
                                        <Ionicons name="school" size={rf(2)} color={theme.subtext} />
                                        <View style={styles.infoContent}>
                                            <Text style={[styles.infoLabel, { color: theme.subtext }]}>
                                                Target Audience
                                            </Text>
                                            <Text style={[styles.infoValue, { color: theme.text }]}>
                                                Semester {selectedNotice.target_semesters?.join(', ') || 'All'} • 
                                                Section {selectedNotice.target_sections?.join(', ') || 'All'}
                                            </Text>
                                        </View>
                                    </View>

                                    <View style={styles.infoRow}>
                                        <Ionicons name="time" size={rf(2)} color={theme.subtext} />
                                        <View style={styles.infoContent}>
                                            <Text style={[styles.infoLabel, { color: theme.subtext }]}>Posted On</Text>
                                            <Text style={[styles.infoValue, { color: theme.text }]}>
                                                {formatDate(selectedNotice.published_at || selectedNotice.created_at)} at {formatTime(selectedNotice.published_at || selectedNotice.created_at)}
                                            </Text>
                                        </View>
                                    </View>

                                    <View style={styles.infoRow}>
                                        <Ionicons name="calendar" size={rf(2)} color={theme.subtext} />
                                        <View style={styles.infoContent}>
                                            <Text style={[styles.infoLabel, { color: theme.subtext }]}>Expires On</Text>
                                            <Text style={[styles.infoValue, { color: theme.text }]}>
                                                {formatDate(selectedNotice.expiry_date)}
                                            </Text>
                                        </View>
                                    </View>

                                    <View style={styles.infoRow}>
                                        <Ionicons name="language" size={rf(2)} color={theme.subtext} />
                                        <View style={styles.infoContent}>
                                            <Text style={[styles.infoLabel, { color: theme.subtext }]}>Language</Text>
                                            <Text style={[styles.infoValue, { color: theme.text }]}>
                                                {selectedNotice.language?.charAt(0).toUpperCase() + selectedNotice.language?.slice(1) || 'English'}
                                            </Text>
                                        </View>
                                    </View>
                                </View>

                                {/* Reaction Buttons */}
                                <View style={styles.modalReactionContainer}>
                                    <Text style={[styles.reactionPrompt, { color: theme.text }]}>
                                        React to this notice:
                                    </Text>
                                    <View style={styles.modalReactionOptions}>
                                        {reactionTypes.map((reaction) => (
                                            <TouchableOpacity
                                                key={reaction.label}
                                                style={[
                                                    styles.modalReactionButton,
                                                    { 
                                                        backgroundColor: selectedNotice.user_reaction_type === reaction.label 
                                                            ? reaction.color + '20' 
                                                            : theme.secondary,
                                                        borderColor: selectedNotice.user_reaction_type === reaction.label 
                                                            ? reaction.color 
                                                            : theme.border,
                                                    }
                                                ]}
                                                onPress={() => handleReaction(reaction.label)}
                                            >
                                                <Ionicons 
                                                    name={reaction.icon} 
                                                    size={rf(2.8)} 
                                                    color={reaction.color} 
                                                />
                                                <Text style={[
                                                    styles.modalReactionLabel,
                                                    { color: theme.text }
                                                ]}>
                                                    {reaction.displayLabel}
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </View>

                                <View style={{ height: rh(2) }} />
                            </ScrollView>
                        )
                    )}
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalContainer: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'flex-end' },
    modalContent: { borderTopLeftRadius: rw(6), borderTopRightRadius: rw(6), maxHeight: '90%' },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: rw(4), paddingVertical: rh(2), borderBottomWidth: 1 },
    modalTitle: { fontSize: rf(2.2), fontWeight: '700' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: rh(10) },
    loadingText: { fontSize: rf(1.6), fontWeight: '500', marginTop: rh(2) },
    modalBody: { paddingHorizontal: rw(4), paddingTop: rh(2) },
    emergencyBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FF4444', paddingHorizontal: rw(3), paddingVertical: rh(1), borderRadius: rw(2), marginBottom: rh(2), alignSelf: 'flex-start' },
    emergencyText: { color: '#FFFFFF', fontSize: rf(1.4), fontWeight: '700', letterSpacing: 0.5, marginLeft: rw(2) },
    modalBadges: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginBottom: rh(2) },
    categoryBadge: { paddingHorizontal: rw(3), paddingVertical: rh(0.6), borderRadius: rw(1.5), marginRight: rw(2) },
    categoryLabel: { fontSize: rf(1.2), fontWeight: '700' },
    criticalityBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: rw(2), paddingVertical: rh(0.6), borderRadius: rw(1.5) },
    criticalityDot: { width: rw(2), height: rw(2), borderRadius: rw(1), marginRight: rw(1.5) },
    criticalityText: { fontSize: rf(1.2), fontWeight: '600' },
    modalNoticeTitle: { fontSize: rf(2.2), fontWeight: '700', lineHeight: rf(2.8), marginBottom: rh(2) },
    modalNoticeContent: { fontSize: rf(1.6), lineHeight: rf(2.4), marginBottom: rh(3) },
    attachmentsSection: { marginBottom: rh(3) },
    sectionTitle: { fontSize: rf(1.8), fontWeight: '700', marginBottom: rh(1.5) },
    attachmentItem: { flexDirection: 'row', alignItems: 'center', padding: rw(3), borderRadius: rw(2), borderWidth: 1, marginBottom: rh(1) },
    attachmentInfo: { flex: 1, marginLeft: rw(3) },
    attachmentName: { fontSize: rf(1.5), fontWeight: '600', marginBottom: rh(0.3) },
    attachmentType: { fontSize: rf(1.2) },
    reactionBreakdownSection: { marginBottom: rh(3) },
    reactionBreakdownList: { flexDirection: 'row', flexWrap: 'wrap', gap: rw(2) },
    reactionBreakdownItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: rw(3), paddingVertical: rh(1), borderRadius: rw(5), minWidth: '45%' },
    reactionBreakdownLabel: { fontSize: rf(1.4), fontWeight: '600', marginLeft: rw(2), flex: 1 },
    reactionBreakdownCount: { fontSize: rf(1.4), fontWeight: '700' },
    infoSection: { marginBottom: rh(3) },
    infoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: rh(2) },
    infoContent: { flex: 1, marginLeft: rw(3) },
    infoLabel: { fontSize: rf(1.3), marginBottom: rh(0.3) },
    infoValue: { fontSize: rf(1.5), fontWeight: '600' },
    modalReactionContainer: { marginBottom: rh(3) },
    reactionPrompt: { fontSize: rf(1.6), fontWeight: '600', marginBottom: rh(1.5) },
    modalReactionOptions: { flexDirection: 'row', justifyContent: 'space-between', gap: rw(2) },
    modalReactionButton: { flex: 1, alignItems: 'center', paddingVertical: rh(1.5), borderRadius: rw(2), borderWidth: 1.5 },
    modalReactionLabel: { fontSize: rf(1.3), fontWeight: '600', marginTop: rh(0.5) },
});

export default StudentNoticeDetailModal;