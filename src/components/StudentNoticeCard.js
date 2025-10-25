import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useTheme } from '../themes/ThemeContext';
import { rw, rh, rf } from '../constants/responsive';
import { Ionicons } from '@expo/vector-icons';
import StudentNoticeDetailModal from './StudentNoticeDetailModal';
import { reactToNotice, removeReaction } from '../services/reactions';

const StudentNoticeCard = ({ 
    notice, 
    onReactionUpdate,
    showActions = true 
}) => {
    const { theme } = useTheme();
    const [modalVisible, setModalVisible] = useState(false);
    const [isUpdating, setIsUpdating] = useState(false);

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

    const getCategoryIcon = (categoryName) => {
        const category = categoryName?.toLowerCase() || '';
        if (category.includes('academic') || category.includes('exam')) return 'book-outline';
        if (category.includes('cultural') || category.includes('event')) return 'color-palette-outline';
        if (category.includes('exam') || category.includes('test')) return 'document-text-outline';
        if (category.includes('emergency') || category.includes('urgent')) return 'warning-outline';
        return 'information-circle-outline';
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    };

    const handleCardPress = () => {
        setModalVisible(true);
    };

    const handleReaction = async (reactionType) => {
        if (isUpdating) return;

        const originalState = {
            user_has_reacted: notice.user_has_reacted,
            user_reaction_type: notice.user_reaction_type,
            reaction_count: notice.reaction_count || 0,
            thumbs_up_count: notice.thumbs_up_count || 0,
            smile_count: notice.smile_count || 0
        };

        const isSameReaction = notice.user_reaction_type === reactionType;
        
        let newState;
        if (isSameReaction) {
            newState = {
                user_has_reacted: false,
                user_reaction_type: null,
                reaction_count: Math.max(0, (notice.reaction_count || 0) - 1),
                thumbs_up_count: reactionType === 'thumbs_up' 
                    ? Math.max(0, (notice.thumbs_up_count || 0) - 1)
                    : (notice.thumbs_up_count || 0),
                smile_count: reactionType === 'smile'
                    ? Math.max(0, (notice.smile_count || 0) - 1)
                    : (notice.smile_count || 0)
            };
        } else {
            let thumbsUpCount = notice.thumbs_up_count || 0;
            let smileCount = notice.smile_count || 0;

            if (notice.user_has_reacted) {
                if (notice.user_reaction_type === 'thumbs_up') {
                    thumbsUpCount = Math.max(0, thumbsUpCount - 1);
                } else if (notice.user_reaction_type === 'smile') {
                    smileCount = Math.max(0, smileCount - 1);
                }
            }

            if (reactionType === 'thumbs_up') {
                thumbsUpCount += 1;
            } else if (reactionType === 'smile') {
                smileCount += 1;
            }

            newState = {
                user_has_reacted: true,
                user_reaction_type: reactionType,
                reaction_count: notice.user_has_reacted 
                    ? (notice.reaction_count || 0)
                    : (notice.reaction_count || 0) + 1,
                thumbs_up_count: thumbsUpCount,
                smile_count: smileCount
            };
        }

        try {
            setIsUpdating(true);
            
            if (onReactionUpdate) {
                onReactionUpdate(notice.id, newState);
            }

            if (isSameReaction) {
                console.log("📤 Removing reaction:", reactionType);
                await removeReaction(notice.id);
                console.log("✅ Reaction removed");
            } else {
                console.log("📤 Setting reaction to:", reactionType);
                await reactToNotice(notice.id, reactionType);
                console.log("✅ Reaction set");
            }

        } catch (error) {
            console.error("🚨 Reaction failed:", error);
            
            if (onReactionUpdate) {
                onReactionUpdate(notice.id, originalState);
            }
            
            Alert.alert('Error', 'Failed to update reaction. Please try again.');
        } finally {
            setIsUpdating(false);
        }
    };

    return (
        <>
            <TouchableOpacity 
                style={[styles.noticeCard, { 
                    backgroundColor: theme.secondary,
                    borderLeftColor: getCriticalityColor(notice.criticality),
                    borderColor: theme.border 
                }]}
                activeOpacity={0.7}
                onPress={handleCardPress}
            >
                {notice.is_emergency && (
                    <View style={styles.emergencyBadge}>
                        <Ionicons name="warning" size={rf(1.6)} color="#FFFFFF" />
                        <Text style={styles.emergencyText}>EMERGENCY</Text>
                    </View>
                )}

                <View style={styles.noticeHeader}>
                    <View style={styles.categoryBadge}>
                        <Ionicons 
                            name={getCategoryIcon(notice.category?.name)} 
                            size={rf(1.6)} 
                            color={theme.accent} 
                        />
                        <Text style={[styles.categoryText, { color: theme.accent }]}>
                            {notice.category?.name || 'General'}
                        </Text>
                    </View>
                    
                    <View style={styles.criticalityIndicator}>
                        <View 
                            style={[styles.criticalityDot, { 
                                backgroundColor: getCriticalityColor(notice.criticality) 
                            }]} 
                        />
                        <Text style={[styles.criticalityLabel, { color: theme.subtext }]}>
                            {getCriticalityLabel(notice.criticality)}
                        </Text>
                    </View>
                </View>

                <Text style={[styles.noticeTitle, { color: theme.text }]} numberOfLines={2}>
                    {notice.title}
                </Text>

                <Text style={[styles.noticeContent, { color: theme.subtext }]} numberOfLines={2}>
                    {notice.content || notice.display_content || 'No content available'}
                </Text>

                <View style={styles.noticeFooter}>
                    <View style={styles.footerLeft}>
                        <Ionicons name="person-outline" size={rf(1.6)} color={theme.subtext} />
                        <Text style={[styles.createdBy, { color: theme.subtext }]} numberOfLines={1}>
                            {notice.creator?.full_name || 'Unknown'}
                        </Text>
                        <Text style={[styles.separator, { color: theme.subtext }]}>•</Text>
                        <Ionicons name="time-outline" size={rf(1.6)} color={theme.subtext} />
                        <Text style={[styles.expiryDate, { color: theme.subtext }]}>
                            Exp: {formatDate(notice.expiry_date)}
                        </Text>
                    </View>
                </View>

                {showActions && (
                    <View style={[styles.reactionSection, { borderTopColor: theme.border }]}>
                        <View style={styles.reactionButtons}>
                            {/* Thumbs Up Button */}
                            <TouchableOpacity 
                                style={[styles.reactionButton, { 
                                    backgroundColor: notice.user_reaction_type === 'thumbs_up' 
                                        ? theme.accent + '20' 
                                        : 'transparent' 
                                }]}
                                onPress={(e) => {
                                    e.stopPropagation();
                                    handleReaction('thumbs_up');
                                }}
                                disabled={isUpdating}
                            >
                                <Ionicons 
                                    name={notice.user_reaction_type === 'thumbs_up' ? "thumbs-up" : "thumbs-up-outline"} 
                                    size={rf(2)} 
                                    color={notice.user_reaction_type === 'thumbs_up' ? theme.accent : theme.subtext} 
                                />
                                <Text style={[styles.reactionLabel, { color: notice.user_reaction_type === 'thumbs_up' ? theme.accent : theme.subtext }]}>
                                    {notice.thumbs_up_count || 0}
                                </Text>
                            </TouchableOpacity>

                            {/* Smile Button */}
                            <TouchableOpacity 
                                style={[styles.reactionButton, { 
                                    backgroundColor: notice.user_reaction_type === 'smile' 
                                        ? '#FFB800' + '20' 
                                        : 'transparent' 
                                }]}
                                onPress={(e) => {
                                    e.stopPropagation();
                                    handleReaction('smile');
                                }}
                                disabled={isUpdating}
                            >
                                <Ionicons 
                                    name={notice.user_reaction_type === 'smile' ? "happy" : "happy-outline"} 
                                    size={rf(2)} 
                                    color={notice.user_reaction_type === 'smile' ? '#FFB800' : theme.subtext} 
                                />
                                <Text style={[styles.reactionLabel, { color: notice.user_reaction_type === 'smile' ? '#FFB800' : theme.subtext }]}>
                                    {notice.smile_count || 0}
                                </Text>
                            </TouchableOpacity>
                        </View>

                        {/* View Notice Button with View Count */}
                        <TouchableOpacity
                            style={[styles.viewNoticeButton, { 
                                borderColor: theme.accent,
                                backgroundColor: 'transparent'
                            }]}
                            onPress={(e) => {
                                e.stopPropagation();
                                setModalVisible(true);
                            }}
                        >
                            <Ionicons 
                                name="eye" 
                                size={rf(1.8)} 
                                color={theme.accent} 
                            />
                            <Text style={[styles.viewNoticeText, { color: theme.accent }]}>
                                {notice.view_count || 0}
                            </Text>
                            <Text style={[styles.viewNoticeLabel, { color: theme.accent }]}>
                                View
                            </Text>
                        </TouchableOpacity>
                    </View>
                )}
            </TouchableOpacity>

            <StudentNoticeDetailModal
                visible={modalVisible}
                noticeId={notice.id}
                onClose={() => setModalVisible(false)}
                onReactionUpdate={onReactionUpdate}
            />
        </>
    );
};

const styles = StyleSheet.create({
    noticeCard: {
        marginHorizontal: rw(4),
        marginBottom: rh(2),
        borderRadius: rw(3),
        padding: rw(4),
        borderLeftWidth: 4,
        borderWidth: 1,
    },
    emergencyBadge: {
        position: 'absolute',
        top: rh(1),
        right: rw(4),
        backgroundColor: '#FF4444',
        flexDirection: 'row',
        alignItems: 'center',
        gap: rw(1),
        paddingHorizontal: rw(2),
        paddingVertical: rh(0.5),
        borderRadius: rw(1.5),
        zIndex: 1,
    },
    emergencyText: {
        color: '#FFFFFF',
        fontSize: rf(1.2),
        fontWeight: '700',
    },
    noticeHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: rh(1.5),
    },
    categoryBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: rw(1.5),
    },
    categoryText: {
        fontSize: rf(1.4),
        fontWeight: '600',
    },
    criticalityIndicator: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: rw(1.5),
    },
    criticalityDot: {
        width: rw(2),
        height: rw(2),
        borderRadius: rw(1),
    },
    criticalityLabel: {
        fontSize: rf(1.3),
        fontWeight: '500',
    },
    noticeTitle: {
        fontSize: rf(1.9),
        fontWeight: '700',
        marginBottom: rh(1),
        lineHeight: rf(2.4),
    },
    noticeContent: {
        fontSize: rf(1.5),
        lineHeight: rf(2.2),
        marginBottom: rh(1.5),
    },
    noticeFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: rh(1.5),
    },
    footerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: rw(1.5),
        flex: 1,
        flexWrap: 'wrap',
    },
    createdBy: {
        fontSize: rf(1.3),
        fontWeight: '500',
        flexShrink: 1,
    },
    separator: {
        fontSize: rf(1.3),
    },
    expiryDate: {
        fontSize: rf(1.3),
        fontWeight: '500',
    },
    reactionSection: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: rh(1.5),
        borderTopWidth: 1,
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
    viewNoticeButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: rw(1),
        paddingVertical: rh(0.8),
        paddingHorizontal: rw(2),
        borderRadius: rw(2),
        borderWidth: 1.5,
    },
    viewNoticeText: {
        fontSize: rf(1.3),
        fontWeight: '600',
    },
    viewNoticeLabel: {
        fontSize: rf(1.2),
        fontWeight: '500',
    },
});

export default StudentNoticeCard;