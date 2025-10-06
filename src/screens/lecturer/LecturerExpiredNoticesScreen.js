import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Modal, Alert, ActivityIndicator, RefreshControl } from 'react-native';
import { useTheme } from '../../themes/ThemeContext';
import { rw, rh, rf } from '../../constants/responsive';
import { Ionicons } from '@expo/vector-icons';
import { getExpiredNotices, deleteNotice, getNoticeById } from '../../services';

const LecturerExpiredNoticesScreen = () => {
    const { theme } = useTheme();
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedNotice, setSelectedNotice] = useState(null);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [detailLoading, setDetailLoading] = useState(false);
    const [expiredNotices, setExpiredNotices] = useState([]);

    useEffect(() => {
        fetchExpiredNotices();
    }, []);

    const fetchExpiredNotices = async () => {
        try {
            setLoading(true);
            console.log('Fetching expired notices...');
            
            // Fetch notices with status=expired or filter by expiry date
            const response = await getExpiredNotices();
            console.log('Expired Notices Response:', response.data);
            
            if (response.data.success) {
                const noticesData = response.data.data.data || response.data.data;
                
                const formattedNotices = noticesData.map(notice => {
                    const expiryDate = new Date(notice.expiry_date);
                    const today = new Date();
                    const expiredDaysAgo = Math.floor((today - expiryDate) / (1000 * 60 * 60 * 24));
                    
                    // Calculate delete date (1 month after expiry)
                    const deleteDate = new Date(expiryDate);
                    deleteDate.setMonth(deleteDate.getMonth() + 1);
                    
                    return {
                        id: notice.id.toString(),
                        title: notice.title,
                        content: notice.description,
                        category: notice.category?.name || 'General',
                        criticality: notice.criticality || 'moderate',
                        postedDate: new Date(notice.created_at).toLocaleDateString('en-GB'),
                        expiryDate: expiryDate.toLocaleDateString('en-GB'),
                        expiredDaysAgo: expiredDaysAgo > 0 ? expiredDaysAgo : 0,
                        deleteOn: deleteDate.toLocaleDateString('en-GB'),
                        semester: notice.semesters?.map(s => s.toString()) || [],
                        section: notice.sections || [],
                        language: notice.language || 'english',
                        reactions: notice.reactions_count || 0,
                    };
                });
                
                setExpiredNotices(formattedNotices);
                console.log('Formatted Expired Notices:', formattedNotices.length);
            }
        } catch (error) {
            console.error('=== ERROR FETCHING EXPIRED NOTICES ===');
            console.error('Error Message:', error.message);
            console.error('Error Response:', error.response?.data);
            console.error('Status Code:', error.response?.status);
            console.error('======================================');
        } finally {
            setLoading(false);
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await fetchExpiredNotices();
        setRefreshing(false);
    };

    const getCriticalityColor = (criticality) => {
        switch (criticality?.toLowerCase()) {
            case 'high': return '#FF4444';
            case 'moderate': return '#FFB800';
            case 'low': return '#00C853';
            default: return theme.subtext;
        }
    };

    const filteredNotices = expiredNotices.filter(notice => 
        notice.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        notice.category.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleNoticePress = async (notice) => {
        try {
            setDetailLoading(true);
            setShowDetailModal(true);
            
            console.log('Fetching expired notice details for ID:', notice.id);
            
            const response = await getNoticeById(notice.id);
            console.log('Notice Detail Response:', response.data);
            
            if (response.data.success) {
                const detailedNotice = response.data.data;
                const expiryDate = new Date(detailedNotice.expiry_date);
                const today = new Date();
                const expiredDaysAgo = Math.floor((today - expiryDate) / (1000 * 60 * 60 * 24));
                const deleteDate = new Date(expiryDate);
                deleteDate.setMonth(deleteDate.getMonth() + 1);
                
                setSelectedNotice({
                    id: detailedNotice.id.toString(),
                    title: detailedNotice.title,
                    content: detailedNotice.description,
                    category: detailedNotice.category?.name || 'General',
                    criticality: detailedNotice.criticality || 'moderate',
                    postedDate: new Date(detailedNotice.created_at).toLocaleDateString('en-GB'),
                    expiryDate: expiryDate.toLocaleDateString('en-GB'),
                    expiredDaysAgo: expiredDaysAgo > 0 ? expiredDaysAgo : 0,
                    deleteOn: deleteDate.toLocaleDateString('en-GB'),
                    semester: detailedNotice.semesters?.map(s => s.toString()) || [],
                    section: detailedNotice.sections || [],
                    language: detailedNotice.language || 'english',
                    reactions: detailedNotice.reactions_count || 0,
                });
            } else {
                setSelectedNotice(notice);
            }
        } catch (error) {
            console.error('=== ERROR FETCHING NOTICE DETAILS ===');
            console.error('Error Message:', error.message);
            console.error('Error Response:', error.response?.data);
            console.error('=====================================');
            setSelectedNotice(notice);
        } finally {
            setDetailLoading(false);
        }
    };

    const handleDeleteNotice = async (noticeId) => {
        Alert.alert(
            'Delete Notice',
            'Are you sure you want to permanently delete this notice? This action cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            console.log('Deleting notice:', noticeId);
                            
                            const response = await deleteNotice(noticeId);
                            console.log('Delete Response:', response.data);
                            
                            if (response.data.success) {
                                setShowDetailModal(false);
                                Alert.alert('Success', 'Notice deleted successfully!');
                                
                                // Refresh the list
                                await fetchExpiredNotices();
                            } else {
                                Alert.alert('Error', response.data.message || 'Failed to delete notice');
                            }
                        } catch (error) {
                            console.error('=== ERROR DELETING NOTICE ===');
                            console.error('Error Message:', error.message);
                            console.error('Error Response:', error.response?.data);
                            console.error('Status Code:', error.response?.status);
                            console.error('=============================');
                            
                            Alert.alert('Error', error.response?.data?.message || 'Failed to delete notice');
                        }
                    }
                },
            ]
        );
    };

    if (loading) {
        return (
            <View style={[styles.container, styles.centerContent, { backgroundColor: theme.background }]}>
                <ActivityIndicator size="large" color={theme.accent} />
                <Text style={[styles.loadingText, { color: theme.subtext }]}>Loading expired notices...</Text>
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            {/* Info Banner */}
            <View style={[styles.infoBanner, { backgroundColor: theme.accent + '20' }]}>
                <Ionicons name="information-circle" size={rf(2)} color={theme.accent} />
                <Text style={[styles.infoText, { color: theme.accent }]}>
                    Expired notices are stored for 1 month from expiry date
                </Text>
            </View>

            {/* Search Bar */}
            <View style={[styles.searchContainer, { backgroundColor: theme.secondary }]}>
                <Ionicons name="search-outline" size={rf(2)} color={theme.subtext} />
                <TextInput
                    style={[styles.searchInput, { color: theme.text }]}
                    placeholder="Search expired notices..."
                    placeholderTextColor={theme.subtext}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                />
                {searchQuery !== '' && (
                    <TouchableOpacity onPress={() => setSearchQuery('')}>
                        <Ionicons name="close-circle" size={rf(2)} color={theme.subtext} />
                    </TouchableOpacity>
                )}
            </View>

            {/* Notices List */}
            <ScrollView 
                showsVerticalScrollIndicator={false} 
                style={styles.noticesList}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={theme.accent}
                        colors={[theme.accent]}
                    />
                }
            >
                {filteredNotices.length === 0 ? (
                    <View style={styles.emptyContainer}>
                        <Ionicons name="archive-outline" size={rf(6)} color={theme.subtext} />
                        <Text style={[styles.emptyText, { color: theme.subtext }]}>
                            {searchQuery ? 'No expired notices found' : 'No expired notices yet'}
                        </Text>
                    </View>
                ) : (
                    filteredNotices.map((notice) => (
                        <TouchableOpacity
                            key={notice.id}
                            style={[styles.noticeCard, { backgroundColor: theme.secondary }]}
                            onPress={() => handleNoticePress(notice)}
                        >
                            {/* Header */}
                            <View style={styles.noticeHeader}>
                                <View style={styles.noticeLeft}>
                                    <View style={[
                                        styles.criticalityIndicator,
                                        { backgroundColor: getCriticalityColor(notice.criticality) }
                                    ]} />
                                    <View style={styles.noticeInfo}>
                                        <Text style={[styles.noticeTitle, { color: theme.text }]} numberOfLines={1}>
                                            {notice.title}
                                        </Text>
                                        <Text style={[styles.noticeCategory, { color: theme.subtext }]}>
                                            {notice.category}
                                        </Text>
                                    </View>
                                </View>
                                <View style={[styles.expiredBadge, { backgroundColor: '#FF4444' + '20' }]}>
                                    <Ionicons name="time" size={rf(1.3)} color="#FF4444" />
                                    <Text style={[styles.expiredText, { color: '#FF4444' }]}>
                                        EXPIRED
                                    </Text>
                                </View>
                            </View>

                            {/* Content Preview */}
                            <Text style={[styles.noticeContent, { color: theme.subtext }]} numberOfLines={2}>
                                {notice.content}
                            </Text>

                            {/* Footer */}
                            <View style={styles.noticeFooter}>
                                <View style={styles.dateContainer}>
                                    <Ionicons name="calendar-outline" size={rf(1.3)} color={theme.subtext} />
                                    <Text style={[styles.dateText, { color: theme.subtext }]}>
                                        Expired: {notice.expiryDate}
                                    </Text>
                                </View>
                                <View style={styles.deleteContainer}>
                                    <Ionicons name="trash-outline" size={rf(1.3)} color="#FF4444" />
                                    <Text style={[styles.deleteText, { color: '#FF4444' }]}>
                                        Deletes: {notice.deleteOn}
                                    </Text>
                                </View>
                            </View>

                            {/* Reactions */}
                            <View style={styles.reactionsRow}>
                                <Ionicons name="thumbs-up" size={rf(1.3)} color={theme.subtext} />
                                <Text style={[styles.reactionsText, { color: theme.subtext }]}>
                                    {notice.reactions} reactions
                                </Text>
                            </View>
                        </TouchableOpacity>
                    ))
                )}
                <View style={{ height: rh(2) }} />
            </ScrollView>

            {/* Notice Detail Modal */}
            <Modal
                visible={showDetailModal}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setShowDetailModal(false)}
            >
                <View style={styles.modalContainer}>
                    <View style={[styles.modalContent, { backgroundColor: theme.background }]}>
                        {/* Modal Header */}
                        <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
                            <Text style={[styles.modalTitle, { color: theme.text }]}>Expired Notice Details</Text>
                            <TouchableOpacity onPress={() => setShowDetailModal(false)}>
                                <Ionicons name="close" size={rf(2.5)} color={theme.text} />
                            </TouchableOpacity>
                        </View>

                        {detailLoading ? (
                            <View style={styles.modalLoading}>
                                <ActivityIndicator size="large" color={theme.accent} />
                                <Text style={[styles.loadingText, { color: theme.subtext }]}>Loading details...</Text>
                            </View>
                        ) : selectedNotice ? (
                            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                                {/* Expired Badge */}
                                <View style={[styles.detailExpiredBadge, { backgroundColor: '#FF4444' + '20' }]}>
                                    <Ionicons name="time" size={rf(2)} color="#FF4444" />
                                    <Text style={[styles.detailExpiredText, { color: '#FF4444' }]}>
                                        EXPIRED {selectedNotice.expiredDaysAgo} DAYS AGO
                                    </Text>
                                </View>

                                {/* Title */}
                                <Text style={[styles.detailTitle, { color: theme.text }]}>
                                    {selectedNotice.title}
                                </Text>

                                {/* Content */}
                                <Text style={[styles.detailContent, { color: theme.subtext }]}>
                                    {selectedNotice.content}
                                </Text>

                                {/* Details Grid */}
                                <View style={[styles.detailsGrid, { backgroundColor: theme.secondary }]}>
                                    <DetailRow 
                                        icon="pricetag-outline" 
                                        label="Category" 
                                        value={selectedNotice.category} 
                                        theme={theme} 
                                    />
                                    <DetailRow 
                                        icon="alert-circle-outline" 
                                        label="Criticality" 
                                        value={selectedNotice.criticality.toUpperCase()}
                                        valueColor={getCriticalityColor(selectedNotice.criticality)}
                                        theme={theme} 
                                    />
                                    <DetailRow 
                                        icon="calendar-outline" 
                                        label="Posted Date" 
                                        value={selectedNotice.postedDate} 
                                        theme={theme} 
                                    />
                                    <DetailRow 
                                        icon="time-outline" 
                                        label="Expiry Date" 
                                        value={selectedNotice.expiryDate} 
                                        theme={theme} 
                                    />
                                    <DetailRow 
                                        icon="trash-outline" 
                                        label="Will be deleted on" 
                                        value={selectedNotice.deleteOn}
                                        valueColor="#FF4444"
                                        theme={theme} 
                                    />
                                    <DetailRow 
                                        icon="school-outline" 
                                        label="Semester" 
                                        value={selectedNotice.semester.length > 0 ? selectedNotice.semester.join(', ') : 'N/A'} 
                                        theme={theme} 
                                    />
                                    <DetailRow 
                                        icon="people-outline" 
                                        label="Section" 
                                        value={selectedNotice.section.length > 0 ? selectedNotice.section.join(', ') : 'N/A'} 
                                        theme={theme} 
                                    />
                                    <DetailRow 
                                        icon="language-outline" 
                                        label="Language" 
                                        value={selectedNotice.language.charAt(0).toUpperCase() + selectedNotice.language.slice(1)} 
                                        theme={theme} 
                                    />
                                    <DetailRow 
                                        icon="thumbs-up-outline" 
                                        label="Total Reactions" 
                                        value={selectedNotice.reactions.toString()} 
                                        theme={theme} 
                                        isLast
                                    />
                                </View>

                                {/* Delete Button */}
                                <TouchableOpacity
                                    style={[styles.deleteButton, { backgroundColor: '#FF4444' }]}
                                    onPress={() => handleDeleteNotice(selectedNotice.id)}
                                >
                                    <Ionicons name="trash" size={rf(1.8)} color="#FFFFFF" />
                                    <Text style={styles.deleteButtonText}>Delete Notice Permanently</Text>
                                </TouchableOpacity>

                                <View style={{ height: rh(3) }} />
                            </ScrollView>
                        ) : null}
                    </View>
                </View>
            </Modal>
        </View>
    );
};

// Detail Row Component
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
    container: {
        flex: 1,
    },
    centerContent: {
        justifyContent: 'center',
        alignItems: 'center',
        gap: rh(2),
    },
    loadingText: {
        fontSize: rf(1.6),
        fontWeight: '500',
        marginTop: rh(1),
    },
    infoBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: rw(4),
        paddingVertical: rh(1.2),
        marginHorizontal: rw(4),
        marginTop: rh(2),
        marginBottom: rh(1.5),
        borderRadius: rw(2),
        gap: rw(2),
    },
    infoText: {
        flex: 1,
        fontSize: rf(1.2),
        fontWeight: '600',
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: rw(4),
        marginBottom: rh(1.5),
        paddingHorizontal: rw(3.5),
        paddingVertical: rh(1.2),
        borderRadius: rw(2.5),
        gap: rw(2),
    },
    searchInput: {
        flex: 1,
        fontSize: rf(1.4),
    },
    noticesList: {
        flex: 1,
        paddingHorizontal: rw(4),
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: rh(10),
    },
    emptyText: {
        fontSize: rf(1.5),
        marginTop: rh(2),
    },
    noticeCard: {
        padding: rw(3.5),
        borderRadius: rw(2.5),
        marginBottom: rh(1.5),
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 2,
    },
    noticeHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: rh(1),
    },
    noticeLeft: {
        flexDirection: 'row',
        flex: 1,
        marginRight: rw(2),
    },
    criticalityIndicator: {
        width: rw(1),
        borderRadius: rw(0.5),
        marginRight: rw(2.5),
    },
    noticeInfo: {
        flex: 1,
    },
    noticeTitle: {
        fontSize: rf(1.4),
        fontWeight: '600',
        marginBottom: rh(0.3),
    },
    noticeCategory: {
        fontSize: rf(1.2),
    },
    expiredBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: rw(2),
        paddingVertical: rh(0.4),
        borderRadius: rw(1),
        gap: rw(1),
    },
    expiredText: {
        fontSize: rf(1),
        fontWeight: '700',
    },
    noticeContent: {
        fontSize: rf(1.3),
        lineHeight: rf(1.9),
        marginBottom: rh(1.2),
    },
    noticeFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: rh(0.8),
    },
    dateContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: rw(1),
    },
    dateText: {
        fontSize: rf(1.1),
    },
    deleteContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: rw(1),
    },
    deleteText: {
        fontSize: rf(1.1),
        fontWeight: '600',
    },
    reactionsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: rw(1),
    },
    reactionsText: {
        fontSize: rf(1.2),
        fontWeight: '600',
    },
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
    modalBody: {
        flex: 1,
        paddingHorizontal: rw(4),
        paddingTop: rh(2),
    },
    detailExpiredBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        paddingHorizontal: rw(3),
        paddingVertical: rh(0.8),
        borderRadius: rw(2),
        gap: rw(1.5),
        marginBottom: rh(2),
    },
    detailExpiredText: {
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
    deleteButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: rh(1.6),
        borderRadius: rw(2.5),
        gap: rw(2),
    },
    deleteButtonText: {
        color: '#FFFFFF',
        fontSize: rf(1.5),
        fontWeight: '700',
    },
});

export default LecturerExpiredNoticesScreen;