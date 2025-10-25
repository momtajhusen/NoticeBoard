import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator, RefreshControl, StatusBar, Platform } from 'react-native';
import { useTheme } from '../../themes/ThemeContext';
import { rw, rh, rf } from '../../constants/responsive';
import { Ionicons } from '@expo/vector-icons';
import { getNotices, getNoticeById, deleteNotice } from '../../services';
import NoticeDetailModal from '../../components/NoticeDetailModal';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';

const LecturerNoticesScreen = ({ navigation, route }) => {
    const { theme } = useTheme();
    const [searchQuery, setSearchQuery] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');
    const [notices, setNotices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [detailLoading, setDetailLoading] = useState(false);
    const [selectedNotice, setSelectedNotice] = useState(null);
    const [showDetailModal, setShowDetailModal] = useState(false);

    // Fetch Notices Function - using getNotices
    const fetchNotices = async () => {
        try {
            setLoading(true);
            const response = await getNotices();
            
            if (response.data.success) {
                const noticesData = response.data.data.data || response.data.data;
                
                const formattedNotices = noticesData.map(notice => ({
                    id: notice.id.toString(),
                    title: notice.title,
                    content: notice.content || notice.description,
                    category: notice.category?.name || 'General',
                    criticality: notice.criticality || 'moderate',
                    date: new Date(notice.created_at).toLocaleDateString('en-GB'),
                    expiryDate: notice.expiry_date 
                        ? new Date(notice.expiry_date).toLocaleDateString('en-GB') 
                        : 'N/A',
                    status: notice.status || 'pending',
                    semester: notice.target_semesters || [],
                    section: notice.target_sections || [],
                    language: notice.language || 'english',
                    reactions: notice.reaction_count || 0,
                    viewCount: notice.view_count || 0,
                    thumbsUpCount: notice.thumbs_up_count || 0,
                    smileCount: notice.smile_count || 0,
                    hodComment: notice.hod_additional_info || null,
                    attachment: notice.file_path || null,
                    noticeType: notice.notice_type || 'text',
                    isEmergency: notice.is_emergency || false,
                }));
                
                console.log('Formatted Notices:', formattedNotices);
                setNotices(formattedNotices);
            }
        } catch (error) {
            console.error('Error fetching notices:', error);
            Alert.alert('Error', 'Failed to fetch notices. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await fetchNotices();
        setRefreshing(false);
    };

    useEffect(() => {
        fetchNotices();
        
        if (route.params?.filterStatus) {
            setFilterStatus(route.params.filterStatus);
        }
    }, [route.params?.filterStatus]);

    const getCriticalityColor = (criticality) => {
        switch (criticality?.toLowerCase()) {
            case 'high': return '#FF4444';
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

    const getStatusIcon = (status) => {
        switch (status?.toLowerCase()) {
            case 'approved': return 'checkmark-circle';
            case 'pending': return 'time';
            case 'rejected': return 'close-circle';
            default: return 'help-circle';
        }
    };

    const isNoticeExpired = (expiryDateStr) => {
        if (expiryDateStr === 'N/A') return false;
        
        const [day, month, year] = expiryDateStr.split('/').map(Number);
        const expiryDate = new Date(year, month - 1, day);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        expiryDate.setHours(0, 0, 0, 0);
        
        return expiryDate < today;
    };

    const filteredNotices = notices.filter(notice => {
        const matchesSearch = notice.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            notice.category.toLowerCase().includes(searchQuery.toLowerCase());
        
        let matchesFilter = true;
        if (filterStatus === 'expired') {
            matchesFilter = isNoticeExpired(notice.expiryDate);
        } else if (filterStatus !== 'all') {
            matchesFilter = notice.status === filterStatus;
        }
        
        return matchesSearch && matchesFilter;
    });

    const handleNoticePress = async (notice) => {
        try {
            setDetailLoading(true);
            setShowDetailModal(true);
            
            const response = await getNoticeById(notice.id);
            
            if (response.data.success) {
                const detailedNotice = response.data.data;
                setSelectedNotice({
                    id: detailedNotice.id.toString(),
                    title: detailedNotice.title,
                    content: detailedNotice.content,
                    category: detailedNotice.category?.name || 'General',
                    criticality: detailedNotice.criticality || 'moderate',
                    date: new Date(detailedNotice.created_at).toLocaleDateString('en-GB'),
                    expiryDate: detailedNotice.expiry_date 
                        ? new Date(detailedNotice.expiry_date).toLocaleDateString('en-GB') 
                        : 'N/A',
                    status: detailedNotice.status || 'pending',
                    semester: detailedNotice.target_semesters || [],
                    section: detailedNotice.target_sections || [],
                    language: detailedNotice.language || 'english',
                    reactions: detailedNotice.reaction_count || 0,
                    viewCount: detailedNotice.view_count || 0,
                    thumbsUpCount: detailedNotice.thumbs_up_count || 0,
                    smileCount: detailedNotice.smile_count || 0,
                    hodComment: detailedNotice.hod_additional_info || null,
                    attachment: detailedNotice.file_path || null,
                    noticeType: detailedNotice.notice_type || 'text',
                    file_name: detailedNotice.file_name || null,
                    file_mime_type: detailedNotice.file_mime_type || null,
                });
            } else {
                setSelectedNotice(notice);
            }
        } catch (error) {
            console.error('Error fetching notice details:', error);
            setSelectedNotice(notice);
        } finally {
            setDetailLoading(false);
        }
    };

    const handleEditNotice = (notice) => {
        setShowDetailModal(false);
        navigation.navigate('LecturerDraftNotice', { noticeId: notice.id, editMode: true });
    };

    const handleDeleteNotice = async (noticeId) => {
        try {
            const response = await deleteNotice(noticeId);
            
            if (response.data.success) {
                setShowDetailModal(false);
                Alert.alert('Success', 'Notice deleted successfully!');
                fetchNotices();
            } else {
                Alert.alert('Error', response.data.message || 'Failed to delete notice');
            }
        } catch (error) {
            console.error('Error deleting notice:', error);
            Alert.alert('Error', error.response?.data?.message || 'Failed to delete notice');
        }
    };

    if (loading) {
        return (
            <View style={[styles.container, styles.centerContent, { backgroundColor: theme.background }]}>
                <ActivityIndicator size="large" color={theme.accent} />
                <Text style={[styles.loadingText, { color: theme.subtext }]}>Loading notices...</Text>
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <StatusBar 
                barStyle={theme.dark ? "light-content" : "dark-content"} 
                backgroundColor={theme.background} 
            />
            
            <View style={[styles.header, { backgroundColor: theme.background, paddingTop: Platform.OS === 'ios' ? rh(2) : rh(1) }]}>
                <View style={styles.headerContent}>
                    <View style={styles.headerLeft}>
                        <View style={[styles.iconContainer, { backgroundColor: theme.accent + '15' }]}>
                            <Ionicons name="document-text" size={rf(2.5)} color={theme.accent} />
                        </View>
                        <View>
                            <Text style={[styles.headerTitle, { color: theme.text }]}>My Notices</Text>
                            <Text style={[styles.headerSubtitle, { color: theme.subtext }]}>
                                {filteredNotices.length} {filteredNotices.length === 1 ? 'Notice' : 'Notices'}
                            </Text>
                        </View>
                    </View>
                    <TouchableOpacity 
                        style={[styles.addButton, { backgroundColor: theme.accent }]}
                        onPress={() => navigation.navigate('Draft')}
                    >
                        <Ionicons name="add" size={rf(2.5)} color="#FFFFFF" />
                    </TouchableOpacity>
                </View>
            </View>

            <View style={[styles.searchContainer, { backgroundColor: theme.secondary }]}>
                <Ionicons name="search-outline" size={rf(2)} color={theme.subtext} />
                <TextInput
                    style={[styles.searchInput, { color: theme.text }]}
                    placeholder="Search notices..."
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

            <View style={styles.filterContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {['all', 'approved', 'pending', 'rejected', 'expired'].map((filter) => (
                        <TouchableOpacity
                            key={filter}
                            style={[
                                styles.filterTab,
                                { backgroundColor: filterStatus === filter ? theme.accent : theme.secondary }
                            ]}
                            onPress={() => setFilterStatus(filter)}
                        >
                            <Text style={[
                                styles.filterText,
                                { color: filterStatus === filter ? '#FFFFFF' : theme.text }
                            ]}>
                                {filter.charAt(0).toUpperCase() + filter.slice(1)}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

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
                        <Ionicons name="document-text-outline" size={rf(6)} color={theme.subtext} />
                        <Text style={[styles.emptyText, { color: theme.subtext }]}>
                            {searchQuery || filterStatus !== 'all' ? 'No notices found' : 'No notices yet'}
                        </Text>
                    </View>
                ) : (
                    filteredNotices.map((notice) => (
                        <TouchableOpacity
                            key={notice.id}
                            style={[styles.noticeCard, { backgroundColor: theme.secondary }]}
                            onPress={() => handleNoticePress(notice)}
                        >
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
                                <View style={[
                                    styles.statusBadge,
                                    { backgroundColor: getStatusColor(notice.status) + '20' }
                                ]}>
                                    <Ionicons 
                                        name={getStatusIcon(notice.status)} 
                                        size={rf(1.3)} 
                                        color={getStatusColor(notice.status)} 
                                    />
                                    <Text style={[styles.statusText, { color: getStatusColor(notice.status) }]}>
                                        {notice.status.toUpperCase()}
                                    </Text>
                                </View>
                            </View>

                            <Text style={[styles.noticeContent, { color: theme.subtext }]} numberOfLines={2}>
                                {notice.content}
                            </Text>

                            {notice.attachment && (
                                <View style={[styles.attachmentBadge, { backgroundColor: theme.accent + '10' }]}>
                                    <Ionicons name="attach" size={rf(1.3)} color={theme.accent} />
                                    <Text style={[styles.attachmentText, { color: theme.accent }]}>
                                        Has Attachment
                                    </Text>
                                </View>
                            )}

                            <View style={styles.noticeFooter}>
                                <View style={styles.dateContainer}>
                                    <Ionicons name="calendar-outline" size={rf(1.3)} color={theme.subtext} />
                                    <Text style={[styles.dateText, { color: theme.subtext }]}>{notice.date}</Text>
                                </View>
                                <View style={styles.statsContainer}>
                                    <View style={[styles.statItem, { backgroundColor: theme.background }]}>
                                        <Ionicons name="eye-outline" size={rf(1.3)} color={theme.subtext} />
                                        <Text style={[styles.statText, { color: theme.subtext }]}>
                                            {notice.viewCount}
                                        </Text>
                                    </View>
                                    <View style={[styles.statItem, { backgroundColor: theme.background }]}>
                                        <Ionicons name="thumbs-up-outline" size={rf(1.3)} color={theme.subtext} />
                                        <Text style={[styles.statText, { color: theme.subtext }]}>
                                            {notice.thumbsUpCount}
                                        </Text>
                                    </View>
                                    <View style={[styles.statItem, { backgroundColor: theme.background }]}>
                                        <Ionicons name="happy-outline" size={rf(1.3)} color={theme.subtext} />
                                        <Text style={[styles.statText, { color: theme.subtext }]}>
                                            {notice.smileCount}
                                        </Text>
                                    </View>
                                </View>
                            </View>

                            {isNoticeExpired(notice.expiryDate) && (
                                <View style={[styles.expiredBadge, { backgroundColor: '#FF4444' + '15' }]}>
                                    <Ionicons name="alert-circle" size={rf(1.2)} color="#FF4444" />
                                    <Text style={[styles.expiredText, { color: '#FF4444' }]}>Expired</Text>
                                </View>
                            )}
                        </TouchableOpacity>
                    ))
                )}
                <View style={{ height: rh(2) }} />
            </ScrollView>

            <NoticeDetailModal
                visible={showDetailModal}
                onClose={() => setShowDetailModal(false)}
                notice={selectedNotice}
                loading={detailLoading}
                theme={theme}
                getCriticalityColor={getCriticalityColor}
                getStatusColor={getStatusColor}
                getStatusIcon={getStatusIcon}
                onEdit={handleEditNotice}
                onDelete={handleDeleteNotice}
                showReactions={true}
                showAttachment={true}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    centerContent: { justifyContent: 'center', alignItems: 'center', gap: rh(2) },
    loadingText: { fontSize: rf(1.6), fontWeight: '500', marginTop: rh(1) },
    header: { 
        paddingHorizontal: rw(4), 
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(0,0,0,0.05)',
    },
    headerContent: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: rw(3),
    },
    iconContainer: {
        width: rw(12),
        height: rw(12),
        borderRadius: rw(3),
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: rf(2.2),
        fontWeight: '700',
        marginBottom: rh(0.3),
    },
    headerSubtitle: {
        fontSize: rf(1.3),
        fontWeight: '500',
    },
    addButton: {
        width: rw(11),
        height: rw(11),
        borderRadius: rw(2.5),
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
        elevation: 3,
    },
    searchContainer: { flexDirection: 'row', alignItems: 'center', marginHorizontal: rw(4), marginTop: rh(2), marginBottom: rh(1.5), paddingHorizontal: rw(3.5), paddingVertical: rh(1.2), borderRadius: rw(2.5), gap: rw(2) },
    searchInput: { flex: 1, fontSize: rf(1.4) },
    filterContainer: { paddingHorizontal: rw(4), marginBottom: rh(1.5) },
    filterTab: { paddingHorizontal: rw(4), paddingVertical: rh(1), borderRadius: rw(5), marginRight: rw(2) },
    filterText: { fontSize: rf(1.3), fontWeight: '600' },
    noticesList: { flex: 1, paddingHorizontal: rw(4) },
    emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingVertical: rh(10) },
    emptyText: { fontSize: rf(1.5), marginTop: rh(2) },
    noticeCard: { padding: rw(3.5), borderRadius: rw(2.5), marginBottom: rh(1.5), shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 3, elevation: 2 },
    noticeHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: rh(1) },
    noticeLeft: { flexDirection: 'row', flex: 1, marginRight: rw(2) },
    criticalityIndicator: { width: rw(1), borderRadius: rw(0.5), marginRight: rw(2.5) },
    noticeInfo: { flex: 1 },
    noticeTitle: { fontSize: rf(1.4), fontWeight: '600', marginBottom: rh(0.3) },
    noticeCategory: { fontSize: rf(1.2) },
    statusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: rw(2), paddingVertical: rh(0.4), borderRadius: rw(1), gap: rw(1) },
    statusText: { fontSize: rf(1), fontWeight: '700' },
    noticeContent: { fontSize: rf(1.3), lineHeight: rf(1.9), marginBottom: rh(1.2) },
    noticeFooter: { 
        flexDirection: 'row', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        marginTop: rh(0.5),
    },
    dateContainer: { 
        flexDirection: 'row', 
        alignItems: 'center', 
        gap: rw(1.5),
        flex: 1,
    },
    dateText: { 
        fontSize: rf(1.2),
        fontWeight: '500',
    },
    statsContainer: { 
        flexDirection: 'row', 
        alignItems: 'center', 
        gap: rw(2),
    },
    statItem: { 
        flexDirection: 'row', 
        alignItems: 'center', 
        gap: rw(0.8),
        paddingHorizontal: rw(1.5),
        paddingVertical: rh(0.3),
        borderRadius: rw(1.5),
    },
    statText: { 
        fontSize: rf(1.15), 
        fontWeight: '600',
        minWidth: rw(3.5),
        textAlign: 'center',
    },
    expiredBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        paddingHorizontal: rw(2),
        paddingVertical: rh(0.4),
        borderRadius: rw(1),
        gap: rw(1),
        marginTop: rh(0.8),
    },
    expiredText: {
        fontSize: rf(1),
        fontWeight: '600',
    },
    attachmentBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        paddingHorizontal: rw(2),
        paddingVertical: rh(0.5),
        borderRadius: rw(1),
        gap: rw(1),
        marginBottom: rh(1),
    },
    attachmentText: {
        fontSize: rf(1.1),
        fontWeight: '600',
    },
});

export default LecturerNoticesScreen;