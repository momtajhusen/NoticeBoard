import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator, RefreshControl } from 'react-native';
import { useTheme } from '../../themes/ThemeContext';
import { rw, rh, rf } from '../../constants/responsive';
import { Ionicons } from '@expo/vector-icons';
import { getProfile, getMyNotices, getNotice, deleteNotice } from '../../services';
import NoticeDetailModal from '../../components/NoticeDetailModal';
import { useFocusEffect } from '@react-navigation/native';
import usePushNotifications from '../../components/usePushNotifications';

const LecturerHomeScreen = ({ navigation }) => {
    const { theme } = useTheme();
    const { PermissionModal, checkPermissionStatus } = usePushNotifications();

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedNotice, setSelectedNotice] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);

    const [lecturerData, setLecturerData] = useState({
        fullName: '',
        department: '',
        email: '',
    });

    const [stats, setStats] = useState([
        { icon: 'document-text-outline', label: 'Total Notices', value: '0', color: '#4267B2', filter: 'all' },
        { icon: 'checkmark-circle-outline', label: 'Approved', value: '0', color: '#00C853', filter: 'approved' },
        { icon: 'time-outline', label: 'Pending', value: '0', color: '#FFB800', filter: 'pending' },
        { icon: 'trash-outline', label: 'Expired', value: '0', color: '#FF4444', filter: 'all' },
    ]);

    const [recentNotices, setRecentNotices] = useState([]);

    // Check notification permission when screen comes into focus
    useFocusEffect(
        React.useCallback(() => {
            console.log("Screen focused - checking notification permission");
            checkPermissionStatus();
        }, [checkPermissionStatus])
    );

    useEffect(() => {
        fetchData();
    }, []);

    const getStatusIcon = (status) => {
        switch (status?.toLowerCase()) {
            case 'approved': return 'checkmark-circle';
            case 'pending': return 'time';
            case 'rejected': return 'close-circle';
            default: return 'help-circle';
        }
    };

    const isNoticeExpired = (expiryDateStr) => {
        if (!expiryDateStr || expiryDateStr === 'N/A') return false;
        
        try {
            const [day, month, year] = expiryDateStr.split('/').map(Number);
            const expiryDate = new Date(year, month - 1, day);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            expiryDate.setHours(0, 0, 0, 0);
            
            return expiryDate < today;
        } catch (error) {
            console.error('Error checking expiry date:', error);
            return false;
        }
    };

    const fetchData = async () => {
        try {
            setLoading(true);
            await Promise.all([fetchProfile(), fetchRecentNotices()]);
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchProfile = async () => {
        try {
            const response = await getProfile();
            if (response.data.success) {
                const userData = response.data.data;
                setLecturerData({
                    fullName: userData.full_name || '',
                    department: userData.department?.name || '',
                    email: userData.email || '',
                });

                if (userData.stats) {
                    setStats([
                        { icon: 'document-text-outline', label: 'Total Notices', value: userData.stats.total_notices?.toString() || '0', color: '#4267B2', filter: 'all' },
                        { icon: 'checkmark-circle-outline', label: 'Approved', value: userData.stats.approved_notices?.toString() || '0', color: '#00C853', filter: 'approved' },
                        { icon: 'time-outline', label: 'Pending', value: userData.stats.pending_notices?.toString() || '0', color: '#FFB800', filter: 'pending' },
                        { icon: 'trash-outline', label: 'Expired', value: userData.stats.expired_notices?.toString() || '0', color: '#FF4444', filter: 'all' },
                    ]);
                }
            }
        } catch (error) {
            console.error('Error fetching profile:', error);
            Alert.alert('Error', 'Failed to load profile data');
        }
    };

    const fetchRecentNotices = async () => {
        try {
            const response = await getMyNotices();
            
            if (response.data.success) {
                const noticesData = response.data.data.data || [];
                
                const totalNotices = noticesData.length;
                const approvedNotices = noticesData.filter(n => n.status === 'approved').length;
                const pendingNotices = noticesData.filter(n => n.status === 'pending').length;
                const expiredNotices = noticesData.filter(n => 
                    new Date(n.expiry_date) < new Date()
                ).length;
                
                setStats([
                    { icon: 'document-text-outline', label: 'Total Notices', value: totalNotices.toString(), color: '#4267B2', filter: 'all' },
                    { icon: 'checkmark-circle-outline', label: 'Approved', value: approvedNotices.toString(), color: '#00C853', filter: 'approved' },
                    { icon: 'time-outline', label: 'Pending', value: pendingNotices.toString(), color: '#FFB800', filter: 'pending' },
                    { icon: 'trash-outline', label: 'Expired', value: expiredNotices.toString(), color: '#FF4444', filter: 'all' },
                ]);
                
                const notices = noticesData.slice(0, 5).map(notice => ({
                    id: notice.id.toString(),
                    title: notice.title,
                    content: notice.content || notice.description || '',
                    category: notice.category?.name || 'General',
                    criticality: notice.criticality || 'moderate',
                    date: new Date(notice.created_at).toLocaleDateString('en-GB'),
                    expiryDate: notice.expiry_date 
                        ? new Date(notice.expiry_date).toLocaleDateString('en-GB') 
                        : 'N/A',
                    status: notice.status || 'pending',
                    description: notice.description || notice.content || '',
                    viewCount: notice.view_count || 0,
                    thumbsUpCount: notice.thumbs_up_count || 0,
                    smileCount: notice.smile_count || 0,
                    attachment: notice.file_path || null,
                }));
                
                setRecentNotices(notices);
            }
        } catch (error) {
            console.error('Error fetching my notices:', error);
            setRecentNotices([]);
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await fetchData();
        setRefreshing(false);
    };

    const getCriticalityColor = (criticality) => {
        switch (criticality?.toLowerCase()) {
            case 'high': return '#FF4444';
            case 'medium': return '#FFB800';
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

    const handleStatCardPress = (filter, label) => {
        navigation.navigate('Notices', { filterStatus: filter });
    };

    const handleNoticePress = async (notice) => {
        try {
            setDetailLoading(true);
            setShowDetailModal(true);
            
            const response = await getNotice(notice.id);
            
            if (response.data.success) {
                const detailedNotice = response.data.data;
                setSelectedNotice({
                    id: detailedNotice.id.toString(),
                    title: detailedNotice.title,
                    content: detailedNotice.content,
                    category: detailedNotice.category?.name || 'General',
                    criticality: detailedNotice.criticality || 'moderate',
                    date: new Date(detailedNotice.created_at).toLocaleDateString('en-GB'),
                    expiryDate: detailedNotice.expiry_date ? new Date(detailedNotice.expiry_date).toLocaleDateString('en-GB') : 'N/A',
                    status: detailedNotice.status || 'pending',
                    semester: detailedNotice.target_semesters || [],
                    section: detailedNotice.target_sections || [],
                    language: detailedNotice.language || 'english',
                    reactions: detailedNotice.reaction_count || 0,
                    hodComment: detailedNotice.hod_additional_info || null,
                    attachment: detailedNotice.file_path || null,
                    viewCount: detailedNotice.view_count || 0,
                    thumbsUpCount: detailedNotice.thumbs_up_count || 0,
                    smileCount: detailedNotice.smile_count || 0,
                    noticeType: detailedNotice.notice_type || 'text',
                    file_name: detailedNotice.file_name || null,
                    file_mime_type: detailedNotice.file_mime_type || null,
                });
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
        navigation.navigate('Draft', { noticeId: notice.id, editMode: true });
    };

    const handleDeleteNotice = async (noticeId) => {
        try {
            const response = await deleteNotice(noticeId);
            
            if (response.data.success) {
                setShowDetailModal(false);
                Alert.alert('Success', 'Notice deleted successfully!');
                fetchData();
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
                <Text style={[styles.loadingText, { color: theme.subtext }]}>Loading...</Text>
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <ScrollView 
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={theme.accent}
                        colors={[theme.accent]}
                    />
                }
            >
                <View style={[styles.header, { backgroundColor: theme.primary }]}>
                    <View style={styles.headerContent}>
                        <View style={[styles.profileIcon, { backgroundColor: theme.secondary }]}>
                            <Text style={[styles.profileInitials, { color: theme.accent }]}>
                                {lecturerData.fullName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                            </Text>
                        </View>
                        <View style={styles.headerTextContainer}>
                            <Text style={[styles.welcomeText, { color: theme.subtext }]}>Welcome Back,</Text>
                            <Text style={[styles.lecturerName, { color: theme.text }]}>{lecturerData.fullName}</Text>
                            <Text style={[styles.departmentText, { color: theme.subtext }]}>
                                {lecturerData.department} Department
                            </Text>
                        </View>
                    </View>
                </View>

                <View style={styles.statsContainer}>
                    {stats.map((stat, index) => (
                        <TouchableOpacity 
                            key={index}
                            style={[styles.statCard, { backgroundColor: theme.secondary }]}
                            onPress={() => handleStatCardPress(stat.filter, stat.label)}
                            activeOpacity={0.7}
                        >
                            <View style={[styles.statIconContainer, { backgroundColor: stat.color + '20' }]}>
                                <Ionicons name={stat.icon} size={rf(2)} color={stat.color} />
                            </View>
                            <Text style={[styles.statValue, { color: theme.text }]}>{stat.value}</Text>
                            <Text style={[styles.statLabel, { color: theme.subtext }]}>{stat.label}</Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <View style={[styles.section, { backgroundColor: theme.secondary }]}>
                    <View style={styles.sectionHeader}>
                        <Text style={[styles.sectionTitle, { color: theme.text }]}>Recent Notices</Text>
                        <TouchableOpacity onPress={() => navigation.navigate('Notices')}>
                            <Text style={[styles.viewAllText, { color: theme.accent }]}>View All</Text>
                        </TouchableOpacity>
                    </View>

                    {recentNotices.length > 0 ? (
                        recentNotices.map((notice) => (
                            <TouchableOpacity
                                key={notice.id}
                                style={[styles.noticeCard, { backgroundColor: theme.card }]}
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
                    ) : (
                        <View style={styles.emptyContainer}>
                            <Ionicons name="document-text-outline" size={rf(4)} color={theme.subtext} />
                            <Text style={[styles.emptyText, { color: theme.subtext }]}>No notices yet</Text>
                            <TouchableOpacity 
                                style={[styles.emptyButton, { backgroundColor: theme.accent }]}
                                onPress={() => navigation.navigate('Draft')}
                            >
                                <Text style={styles.emptyButtonText}>Create First Notice</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>

                <View style={{ height: rh(3) }} />
            </ScrollView>
            <PermissionModal />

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
    loadingText: { fontSize: rf(1.6), fontWeight: '500' },
    header: { paddingTop: rh(1), paddingBottom: rh(3), paddingHorizontal: rw(4) },
    headerContent: { flexDirection: 'row', alignItems: 'center' },
    profileIcon: { width: rw(15), height: rw(15), borderRadius: rw(7.5), justifyContent: 'center', alignItems: 'center', marginRight: rw(3) },
    profileInitials: { fontSize: rf(2.5), fontWeight: '700' },
    headerTextContainer: { flex: 1 },
    welcomeText: { fontSize: rf(1.3), marginBottom: rh(0.3) },
    lecturerName: { fontSize: rf(2), fontWeight: '700', marginBottom: rh(0.2) },
    departmentText: { fontSize: rf(1.2) },
    statsContainer: { flexDirection: 'row', paddingHorizontal: rw(4), marginTop: -rh(2), marginBottom: rh(2), flexWrap: 'wrap', justifyContent: 'space-between' },
    statCard: { width: '48%', padding: rw(3), borderRadius: rw(2.5), alignItems: 'center', marginBottom: rh(1), shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
    statIconContainer: { width: rw(11), height: rw(11), borderRadius: rw(5.5), justifyContent: 'center', alignItems: 'center', marginBottom: rh(0.8) },
    statValue: { fontSize: rf(2), fontWeight: '700', marginBottom: rh(0.2) },
    statLabel: { fontSize: rf(1.1), textAlign: 'center' },
    section: { marginHorizontal: rw(4), marginBottom: rh(1.8), padding: rw(3.5), borderRadius: rw(2.5), shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 3, elevation: 2 },
    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: rh(1.5) },
    sectionTitle: { fontSize: rf(1.7), fontWeight: '700' },
    viewAllText: { fontSize: rf(1.3), fontWeight: '600' },
    noticeCard: { padding: rw(3.5), borderRadius: rw(2), marginBottom: rh(1.2), shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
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
    emptyContainer: { alignItems: 'center', paddingVertical: rh(4) },
    emptyText: { fontSize: rf(1.4), marginTop: rh(1), marginBottom: rh(2) },
    emptyButton: { paddingHorizontal: rw(5), paddingVertical: rh(1.2), borderRadius: rw(2) },
    emptyButtonText: { color: '#FFFFFF', fontSize: rf(1.3), fontWeight: '600' },
});

export default LecturerHomeScreen;