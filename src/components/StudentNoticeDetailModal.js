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
import AttachmentCard from './AttachmentCard';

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

    useEffect(() => {
        if (visible && noticeId) {
            fetchNoticeDetails();
        }
    }, [visible, noticeId]);

    const fetchNoticeDetails = async () => {
        try {
            setLoading(true);
            
            markNoticeAsViewed(noticeId).catch(err => 
                console.log('Error marking as viewed:', err)
            );
            
            const response = await getNotice(noticeId);
            console.log('Notice Detail Response:', response.data);
            
            if (response.data.success) {
                setSelectedNotice(response.data.data);
            }
            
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

        const isSameReaction = selectedNotice.user_reaction_type === reactionType;

        try {
            if (isSameReaction) {
                console.log('Removing reaction from notice:', noticeId);
                await removeReaction(noticeId);
                
                setSelectedNotice(prev => ({
                    ...prev,
                    user_has_reacted: false,
                    user_reaction_type: null,
                    reaction_count: Math.max(0, (prev.reaction_count || 0) - 1),
                    thumbs_up_count: reactionType === 'thumbs_up' 
                        ? Math.max(0, (prev.thumbs_up_count || 0) - 1)
                        : (prev.thumbs_up_count || 0),
                    smile_count: reactionType === 'smile'
                        ? Math.max(0, (prev.smile_count || 0) - 1)
                        : (prev.smile_count || 0)
                }));
            } else {
                console.log('Setting reaction to notice:', noticeId, 'Type:', reactionType);
                await reactToNotice(noticeId, reactionType);
                
                let thumbsUpCount = selectedNotice.thumbs_up_count || 0;
                let smileCount = selectedNotice.smile_count || 0;

                if (selectedNotice.user_has_reacted) {
                    if (selectedNotice.user_reaction_type === 'thumbs_up') {
                        thumbsUpCount = Math.max(0, thumbsUpCount - 1);
                    } else if (selectedNotice.user_reaction_type === 'smile') {
                        smileCount = Math.max(0, smileCount - 1);
                    }
                }

                if (reactionType === 'thumbs_up') {
                    thumbsUpCount += 1;
                } else if (reactionType === 'smile') {
                    smileCount += 1;
                }

                setSelectedNotice(prev => ({
                    ...prev,
                    user_has_reacted: true,
                    user_reaction_type: reactionType,
                    reaction_count: selectedNotice.user_has_reacted
                        ? (prev.reaction_count || 0)
                        : (prev.reaction_count || 0) + 1,
                    thumbs_up_count: thumbsUpCount,
                    smile_count: smileCount
                }));
            }
            
            await fetchReactionBreakdown();
            
            if (onReactionUpdate) {
                onReactionUpdate(noticeId, selectedNotice);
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

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    };

    const formatTime = (dateString) => {
        if (!dateString) return 'N/A';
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
                                {selectedNotice.is_emergency && (
                                    <View style={styles.emergencyBanner}>
                                        <Ionicons name="warning" size={rf(1.8)} color="#FFFFFF" />
                                        <Text style={styles.emergencyText}>EMERGENCY NOTICE</Text>
                                    </View>
                                )}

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

                                <Text style={[styles.modalNoticeTitle, { color: theme.text }]}>
                                    {selectedNotice.title}
                                </Text>

                                <Text style={[styles.modalNoticeContent, { color: theme.text }]}>
                                    {selectedNotice.display_content || selectedNotice.content || 'No content available'}
                                </Text>

                                {selectedNotice.file_path && (
                                    <AttachmentCard
                                        attachment={selectedNotice.file_path}
                                        fileName={selectedNotice.file_name}
                                        noticeType={selectedNotice.notice_type}
                                        fileMimeType={selectedNotice.file_mime_type}
                                        theme={theme}
                                    />
                                )}

                                <Text style={[styles.reactionPrompt, { color: theme.text }]}>
                                    React to this notice:
                                </Text>

                                <View style={[styles.modalReactionSection, { borderBottomColor: theme.border }]}>
                                    <View style={styles.reactionButtons}>
                                        <TouchableOpacity 
                                            style={[styles.reactionButton, { 
                                                backgroundColor: selectedNotice.user_reaction_type === 'thumbs_up' 
                                                    ? theme.accent + '20' 
                                                    : 'transparent' 
                                            }]}
                                            onPress={() => handleReaction('thumbs_up')}
                                        >
                                            <Ionicons 
                                                name={selectedNotice.user_reaction_type === 'thumbs_up' ? "thumbs-up" : "thumbs-up-outline"} 
                                                size={rf(2)} 
                                                color={selectedNotice.user_reaction_type === 'thumbs_up' ? theme.accent : theme.subtext} 
                                            />
                                            <Text style={[styles.reactionLabel, { color: selectedNotice.user_reaction_type === 'thumbs_up' ? theme.accent : theme.subtext }]}>
                                                {selectedNotice.thumbs_up_count || 0}
                                            </Text>
                                        </TouchableOpacity>

                                        <TouchableOpacity 
                                            style={[styles.reactionButton, { 
                                                backgroundColor: selectedNotice.user_reaction_type === 'smile' 
                                                    ? '#FFB800' + '20' 
                                                    : 'transparent' 
                                            }]}
                                            onPress={() => handleReaction('smile')}
                                        >
                                            <Ionicons 
                                                name={selectedNotice.user_reaction_type === 'smile' ? "happy" : "happy-outline"} 
                                                size={rf(2)} 
                                                color={selectedNotice.user_reaction_type === 'smile' ? '#FFB800' : theme.subtext} 
                                            />
                                            <Text style={[styles.reactionLabel, { color: selectedNotice.user_reaction_type === 'smile' ? '#FFB800' : theme.subtext }]}>
                                                {selectedNotice.smile_count || 0}
                                            </Text>
                                        </TouchableOpacity>
                                    </View>

                                    <View style={styles.viewCount}>
                                        <Ionicons 
                                            name="eye-outline" 
                                            size={rf(1.8)} 
                                            color={theme.subtext} 
                                        />
                                        <Text style={[styles.viewCountText, { color: theme.subtext }]}>
                                            {selectedNotice.view_count || 0}
                                        </Text>
                                    </View>
                                </View>

                                <View style={styles.infoSection}>
                                    <Text style={[styles.sectionTitle, { color: theme.text, marginBottom: rh(1.5) }]}>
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
                                                Semester {selectedNotice.target_semesters?.join(', ') || 'All'} • Section {selectedNotice.target_sections?.join(', ') || 'All'}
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

                                <View style={{ height: rh(3) }} />
                            </ScrollView>
                        )
                    )}
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalContainer: { 
        flex: 1, 
        backgroundColor: 'rgba(0, 0, 0, 0.5)', 
        justifyContent: 'flex-end' 
    },
    modalContent: { 
        borderTopLeftRadius: rw(6), 
        borderTopRightRadius: rw(6), 
        maxHeight: '90%' 
    },
    modalHeader: { 
        flexDirection: 'row', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        paddingHorizontal: rw(4), 
        paddingVertical: rh(2), 
        borderBottomWidth: 1 
    },
    modalTitle: { 
        fontSize: rf(2.2), 
        fontWeight: '700' 
    },
    loadingContainer: { 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center', 
        paddingVertical: rh(10) 
    },
    loadingText: { 
        fontSize: rf(1.6), 
        fontWeight: '500', 
        marginTop: rh(2) 
    },
    modalBody: { 
        paddingHorizontal: rw(4), 
        paddingTop: rh(2) 
    },
    emergencyBanner: { 
        flexDirection: 'row', 
        alignItems: 'center', 
        backgroundColor: '#FF4444', 
        paddingHorizontal: rw(3), 
        paddingVertical: rh(1), 
        borderRadius: rw(2), 
        marginBottom: rh(2), 
        alignSelf: 'flex-start' 
    },
    emergencyText: { 
        color: '#FFFFFF', 
        fontSize: rf(1.4), 
        fontWeight: '700', 
        letterSpacing: 0.5, 
        marginLeft: rw(2) 
    },
    modalBadges: { 
        flexDirection: 'row', 
        alignItems: 'center', 
        flexWrap: 'wrap', 
        marginBottom: rh(2) 
    },
    categoryBadge: { 
        paddingHorizontal: rw(3), 
        paddingVertical: rh(0.6), 
        borderRadius: rw(1.5), 
        marginRight: rw(2) 
    },
    categoryLabel: { 
        fontSize: rf(1.2), 
        fontWeight: '700' 
    },
    criticalityBadge: { 
        flexDirection: 'row', 
        alignItems: 'center', 
        paddingHorizontal: rw(2), 
        paddingVertical: rh(0.6), 
        borderRadius: rw(1.5) 
    },
    criticalityDot: { 
        width: rw(2), 
        height: rw(2), 
        borderRadius: rw(1), 
        marginRight: rw(1.5) 
    },
    criticalityText: { 
        fontSize: rf(1.2), 
        fontWeight: '600' 
    },
    modalNoticeTitle: { 
        fontSize: rf(2.2), 
        fontWeight: '700', 
        lineHeight: rf(2.8), 
        marginBottom: rh(2) 
    },
    modalNoticeContent: { 
        fontSize: rf(1.6), 
        lineHeight: rf(2.4), 
        marginBottom: rh(3) 
    },
    sectionTitle: {
        fontSize: rf(1.6),
        fontWeight: '600',
        marginBottom: rh(1.2),
    },
    reactionPrompt: {
        fontSize: rf(1.6),
        fontWeight: '500',
        marginBottom: rh(1),
    },
    modalReactionSection: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: rh(1.5),
        paddingBottom: rh(1.5),
        marginBottom: rh(2),
        borderBottomWidth: 1,
    },
    reactionButtons: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: rw(2),
    },
    reactionButton: {
        padding: rw(2),
        borderRadius: rw(2),
        justifyContent: 'center',
        alignItems: 'center',
        flexDirection: 'row',
        gap: rw(0.8),
    },
    reactionLabel: {
        fontSize: rf(1.4),
        fontWeight: '600',
    },
    viewCount: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: rw(1.5),
    },
    viewCountText: {
        fontSize: rf(1.4),
        fontWeight: '500',
    },
    infoSection: {
        marginBottom: rh(3),
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: rh(1.2),
    },
    infoContent: {
        marginLeft: rw(2),
    },
    infoLabel: {
        fontSize: rf(1.2),
        fontWeight: '600',
        marginBottom: rh(0.2),
    },
    infoValue: {
        fontSize: rf(1.4),
        fontWeight: '500',
    },
});

export default StudentNoticeDetailModal;