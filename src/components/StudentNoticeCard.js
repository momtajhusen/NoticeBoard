import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '../themes/ThemeContext';
import { rw, rh, rf } from '../constants/responsive';
import { Ionicons } from '@expo/vector-icons';
import StudentNoticeDetailModal from './StudentNoticeDetailModal';

const StudentNoticeCard = ({ 
    notice, 
    onReactionUpdate,
    showActions = true 
}) => {
    const { theme } = useTheme();
    const [modalVisible, setModalVisible] = useState(false);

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


const handleQuickReaction = (e) => {
    e.stopPropagation();
    console.log("Quick reaction clicked:", notice.id);

    if (onReactionUpdate) {
        console.log("Calling onReactionUpdate with data:", {
            user_has_reacted: !notice.user_has_reacted,
            user_reaction_type: notice.user_has_reacted ? null : 'thumbs_up',
        });

        onReactionUpdate(notice.id, {
            user_has_reacted: !notice.user_has_reacted,
            user_reaction_type: notice.user_has_reacted ? null : 'thumbs_up',
            reaction_count: notice.user_has_reacted 
                ? Math.max(0, (notice.reaction_count || 0) - 1)
                : (notice.reaction_count || 0) + 1
        });
    } else {
        console.warn("onReactionUpdate not passed to StudentNoticeCard!");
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
                {/* Emergency Badge */}
                {notice.is_emergency && (
                    <View style={styles.emergencyBadge}>
                        <Ionicons name="warning" size={rf(1.6)} color="#FFFFFF" />
                        <Text style={styles.emergencyText}>EMERGENCY</Text>
                    </View>
                )}

                {/* Notice Header */}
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

                {/* Notice Title */}
                <Text style={[styles.noticeTitle, { color: theme.text }]} numberOfLines={2}>
                    {notice.title}
                </Text>

                {/* Notice Content */}
                <Text style={[styles.noticeContent, { color: theme.subtext }]} numberOfLines={2}>
                    {notice.content || notice.display_content || 'No content available'}
                </Text>

                {/* Notice Footer */}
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

                {/* Reaction Section */}
                {showActions && (
                    <View style={[styles.reactionSection, { borderTopColor: theme.border }]}>
                        <TouchableOpacity 
                            style={[styles.reactionButton, { 
                                backgroundColor: notice.user_has_reacted ? theme.accent + '20' : 'transparent' 
                            }]}
                            onPress={handleQuickReaction}
                        >
                            <Ionicons 
                                name={notice.user_has_reacted ? "thumbs-up" : "thumbs-up-outline"} 
                                size={rf(2)} 
                                color={notice.user_has_reacted ? theme.accent : theme.subtext} 
                            />
                            <Text style={[styles.reactionCount, { 
                                color: notice.user_has_reacted ? theme.accent : theme.subtext 
                            }]}>
                                {notice.reaction_count || 0}
                            </Text>
                        </TouchableOpacity>
                        
                        <View style={styles.viewDetailsButton}>
                            <Text style={[styles.viewDetailsText, { color: theme.accent }]}>
                                View Details
                            </Text>
                            <Ionicons name="chevron-forward" size={rf(1.8)} color={theme.accent} />
                        </View>
                    </View>
                )}
            </TouchableOpacity>

            {/* Notice Detail Modal */}
            <StudentNoticeDetailModal
                visible={modalVisible}
                noticeId={notice.id}
                onClose={() => setModalVisible(false)}
                onReactionUpdate={(noticeId, updatedData) => {
                    if (onReactionUpdate) {
                        onReactionUpdate(noticeId, updatedData);
                    }
                }}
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
    reactionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: rw(2),
        paddingHorizontal: rw(3),
        paddingVertical: rh(0.8),
        borderRadius: rw(2),
    },
    reactionCount: {
        fontSize: rf(1.5),
        fontWeight: '600',
    },
    viewDetailsButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: rw(1),
    },
    viewDetailsText: {
        fontSize: rf(1.5),
        fontWeight: '600',
    },
});

export default StudentNoticeCard;