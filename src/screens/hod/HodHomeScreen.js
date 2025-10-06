import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, ActivityIndicator, Alert } from 'react-native';
import { useTheme } from '../../themes/ThemeContext';
import { rw, rh, rf } from '../../constants/responsive';
import { Ionicons } from '@expo/vector-icons';
import { 
  getProfile, 
  getPendingNotices, 
  approveNotice, 
  rejectNotice, 
  getHodStats 
} from '../../services';
import { useFocusEffect } from '@react-navigation/native';
import usePushNotifications from '../../components/usePushNotifications';
import HodNoticeDetailModal from '../../components/HodNoticeDetailModal';

const HodHomeScreen = ({ navigation }) => {
    const { theme } = useTheme();
    const { PermissionModal, checkPermissionStatus } = usePushNotifications();
    const [modalVisible, setModalVisible] = useState(false);
    const [selectedNoticeId, setSelectedNoticeId] = useState(null);
    
    const [refreshing, setRefreshing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [selectedLanguage, setSelectedLanguage] = useState('English');
    const [hodName, setHodName] = useState('');
    const [department, setDepartment] = useState('');

    const [stats, setStats] = useState({
        pendingApprovals: 0,
        approvedToday: 0,
        rejectedToday: 0,
        totalActiveNotices: 0,
        emergencyNotices: 0,
        draftNotices: 0
    });

    const [pendingApprovals, setPendingApprovals] = useState([]);

    // Check notification permission when screen comes into focus
    useFocusEffect(
        React.useCallback(() => {
            console.log("Screen focused - checking notification permission");
            checkPermissionStatus();
        }, [checkPermissionStatus])
    );

    useEffect(() => {
        fetchAllData();
    }, []);

    const fetchAllData = async () => {
        try {
            setLoading(true);
            await Promise.all([
                fetchProfile(),
                fetchStats(),
                fetchPendingApprovals()
            ]);
        } catch (error) {
            console.error('Error fetching HOD home data:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchProfile = async () => {
        try {
            console.log('Fetching HOD profile...');
            const response = await getProfile();
            
            if (response.data.success) {
                const userData = response.data.data;
                setHodName(userData.full_name || '');
                setDepartment(userData.department?.name || '');
                setSelectedLanguage(
                    userData.preferred_language === 'english' ? 'English' : 
                    userData.preferred_language === 'hindi' ? 'Hindi' : 'Kannada'
                );
                console.log('HOD Profile loaded');
            }
        } catch (error) {
            console.error('Error fetching HOD profile:', error);
        }
    };

    const fetchStats = async () => {
        try {
            console.log('Fetching HOD stats...');
            const response = await getHodStats();
            
            if (response.data.success) {
                const statsData = response.data.data;
                setStats({
                    pendingApprovals: statsData.pending_approvals || 0,
                    approvedToday: statsData.approved_today || 0,
                    rejectedToday: statsData.rejected_today || 0,
                    totalActiveNotices: statsData.total_active_notices || 0,
                    emergencyNotices: statsData.emergency_notices || 0,
                    draftNotices: statsData.draft_notices || 0
                });
                console.log('Stats loaded:', statsData);
            }
        } catch (error) {
            console.error('Error fetching stats:', error);
        }
    };

    const fetchPendingApprovals = async () => {
        try {
            console.log('Fetching pending approvals...');
            const response = await getPendingNotices();
            
            if (response.data.success) {
                const noticesData = response.data.data.data || response.data.data;
                
                const formatted = noticesData.map(notice => ({
                    id: notice.id,
                    title: notice.title,
                    lecturer: notice.creator?.full_name || 'Unknown',
                    category: notice.category?.name || 'General',
                    criticality: notice.criticality || 'medium',
                    submittedAt: new Date(notice.created_at).toLocaleString('en-GB', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                    }),
                    semester: notice.target_semesters?.join(', ') || 'N/A',
                    section: notice.target_sections?.join(', ') || 'N/A',
                    content: notice.content || '',
                }));
                
                setPendingApprovals(formatted);
                console.log('Pending approvals loaded:', formatted.length);
            }
        } catch (error) {
            console.error('Error fetching pending approvals:', error);
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await fetchAllData();
        setRefreshing(false);
    };

    const handleApprove = async (noticeId) => {
        Alert.alert(
            'Approve Notice',
            'Do you want to add any additional information?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Approve Without Info',
                    onPress: async () => {
                        try {
                            console.log('Approving notice:', noticeId);
                            const response = await approveNotice(noticeId);
                            
                            if (response.data.success) {
                                Alert.alert('Success', 'Notice approved successfully!');
                                await fetchAllData();
                            } else {
                                Alert.alert('Error', response.data.message || 'Failed to approve notice');
                            }
                        } catch (error) {
                            console.error('Error approving notice:', error);
                            Alert.alert('Error', error.response?.data?.message || 'Failed to approve notice');
                        }
                    }
                },
                {
                    text: 'Add Info & Approve',
                    onPress: () => {
                        Alert.prompt(
                            'Additional Information',
                            'Enter any additional information for students:',
                            async (additionalInfo) => {
                                try {
                                    const response = await approveNotice(noticeId, {
                                        hod_additional_info: additionalInfo
                                    });
                                    
                                    if (response.data.success) {
                                        Alert.alert('Success', 'Notice approved with additional info!');
                                        await fetchAllData();
                                    } else {
                                        Alert.alert('Error', response.data.message || 'Failed to approve notice');
                                    }
                                } catch (error) {
                                    console.error('Error approving notice:', error);
                                    Alert.alert('Error', error.response?.data?.message || 'Failed to approve notice');
                                }
                            },
                            'plain-text'
                        );
                    }
                }
            ]
        );
    };

    const handleReject = async (noticeId) => {
        Alert.prompt(
            'Reject Notice',
            'Please provide a reason for rejection:',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Reject',
                    style: 'destructive',
                    onPress: async (reason) => {
                        if (!reason || reason.trim() === '') {
                            Alert.alert('Error', 'Please provide a rejection reason');
                            return;
                        }
                        
                        try {
                            console.log('Rejecting notice:', noticeId);
                            const response = await rejectNotice(noticeId, { 
                                rejection_reason: reason.trim() 
                            });
                            
                            if (response.data.success) {
                                Alert.alert('Success', 'Notice rejected successfully!');
                                await fetchAllData();
                            } else {
                                Alert.alert('Error', response.data.message || 'Failed to reject notice');
                            }
                        } catch (error) {
                            console.error('Error rejecting notice:', error);
                            Alert.alert('Error', error.response?.data?.message || 'Failed to reject notice');
                        }
                    }
                }
            ],
            'plain-text'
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

    if (loading) {
        return (
            <View style={[styles.container, styles.centerContent, { backgroundColor: theme.background }]}>
                <ActivityIndicator size="large" color={theme.accent} />
                <Text style={[styles.loadingText, { color: theme.subtext }]}>Loading dashboard...</Text>
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <View style={[styles.header, { backgroundColor: theme.secondary, borderBottomColor: theme.border }]}>
                <View>
                    <Text style={[styles.greeting, { color: theme.subtext }]}>Good Morning,</Text>
                    <Text style={[styles.userName, { color: theme.text }]}>{hodName}</Text>
                    <Text style={[styles.userDetails, { color: theme.subtext }]}>HOD • {department}</Text>
                </View>
                
                {/* <View style={[styles.languageSelector, { backgroundColor: theme.secondary, borderColor: theme.border }]}>
                    <Ionicons name="language-outline" size={rf(2)} color={theme.accent} />
                    <Text style={[styles.languageText, { color: theme.text }]}>{selectedLanguage}</Text>
                </View> */}
            </View>

            <View style={styles.statsGrid}>
                <TouchableOpacity 
                    style={[styles.statCard, { backgroundColor: theme.secondary }]}
                    onPress={() => navigation.navigate('HodPendingApprovals')}
                >
                    <Ionicons name="time-outline" size={rf(2.5)} color="#FF6B35" />
                    <Text style={[styles.statNumber, { color: theme.text }]}>{stats.pendingApprovals}</Text>
                    <Text style={[styles.statLabel, { color: theme.subtext }]}>Pending</Text>
                </TouchableOpacity>
                
                <View style={[styles.statCard, { backgroundColor: theme.secondary }]}>
                    <Ionicons name="checkmark-circle" size={rf(2.5)} color="#00C853" />
                    <Text style={[styles.statNumber, { color: theme.text }]}>{stats.approvedToday}</Text>
                    <Text style={[styles.statLabel, { color: theme.subtext }]}>Approved Today</Text>
                </View>
                
                <View style={[styles.statCard, { backgroundColor: theme.secondary }]}>
                    <Ionicons name="close-circle" size={rf(2.5)} color="#FF4444" />
                    <Text style={[styles.statNumber, { color: theme.text }]}>{stats.rejectedToday}</Text>
                    <Text style={[styles.statLabel, { color: theme.subtext }]}>Rejected Today</Text>
                </View>
                
                <TouchableOpacity 
                    style={[styles.statCard, { backgroundColor: theme.secondary }]}
                    onPress={() => navigation.navigate('HodNotices')}
                >
                    <Ionicons name="notifications" size={rf(2.5)} color="#2196F3" />
                    <Text style={[styles.statNumber, { color: theme.text }]}>{stats.totalActiveNotices}</Text>
                    <Text style={[styles.statLabel, { color: theme.subtext }]}>Active Notices</Text>
                </TouchableOpacity>
                
                <View style={[styles.statCard, { backgroundColor: theme.secondary }]}>
                    <Ionicons name="warning" size={rf(2.5)} color="#FF4444" />
                    <Text style={[styles.statNumber, { color: theme.text }]}>{stats.emergencyNotices}</Text>
                    <Text style={[styles.statLabel, { color: theme.subtext }]}>Emergency</Text>
                </View>
                
                <TouchableOpacity 
                    style={[styles.statCard, { backgroundColor: theme.secondary }]}
                    onPress={() => navigation.navigate('HodDraftNotice')}
                >
                    <Ionicons name="document-text" size={rf(2.5)} color="#9C27B0" />
                    <Text style={[styles.statNumber, { color: theme.text }]}>{stats.draftNotices}</Text>
                    <Text style={[styles.statLabel, { color: theme.subtext }]}>Drafts</Text>
                </TouchableOpacity>
            </View>

            <ScrollView 
                style={styles.scrollView}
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
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={[styles.sectionTitle, { color: theme.text }]}>Pending Approvals</Text>
                        <TouchableOpacity onPress={() => navigation.navigate('Notices')}>
                            <Text style={[styles.viewAll, { color: theme.accent }]}>View All ({stats.pendingApprovals})</Text>
                        </TouchableOpacity>
                    </View>

                    {pendingApprovals.length === 0 ? (
                        <View style={styles.emptyContainer}>
                            <Ionicons name="checkmark-done-circle-outline" size={rf(5)} color={theme.subtext} />
                            <Text style={[styles.emptyText, { color: theme.subtext }]}>No pending approvals</Text>
                        </View>
                    ) : (
                        pendingApprovals.slice(0, 2).map((notice) => (
                            <View 
                                key={notice.id}
                                style={[styles.approvalCard, { 
                                    backgroundColor: theme.secondary,
                                    borderLeftColor: getCriticalityColor(notice.criticality),
                                    borderColor: theme.border 
                                }]}
                            >
                                <View style={styles.approvalHeader}>
                                    <Text style={[styles.approvalTitle, { color: theme.text }]}>
                                        {notice.title}
                                    </Text>
                                    <View style={[styles.criticalityBadge, { 
                                        backgroundColor: getCriticalityColor(notice.criticality) + '20' 
                                    }]}>
                                        <View style={[styles.criticalityDot, { 
                                            backgroundColor: getCriticalityColor(notice.criticality) 
                                        }]} />
                                        <Text style={[styles.criticalityText, { 
                                            color: getCriticalityColor(notice.criticality) 
                                        }]}>
                                            {notice.criticality === 'high' ? 'Urgent' : 
                                             notice.criticality === 'medium' || notice.criticality === 'moderate' ? 'Moderate' : 'Normal'}
                                        </Text>
                                    </View>
                                </View>

                                <View style={styles.approvalDetails}>
                                    <View style={styles.detailRow}>
                                        <Ionicons name="person-outline" size={rf(1.6)} color={theme.subtext} />
                                        <Text style={[styles.detailText, { color: theme.subtext }]}>
                                            {notice.lecturer}
                                        </Text>
                                    </View>
                                    <View style={styles.detailRow}>
                                        <Ionicons name="folder-outline" size={rf(1.6)} color={theme.subtext} />
                                        <Text style={[styles.detailText, { color: theme.subtext }]}>
                                            {notice.category}
                                        </Text>
                                    </View>
                                </View>

                                <View style={styles.approvalDetails}>
                                    <View style={styles.detailRow}>
                                        <Ionicons name="school-outline" size={rf(1.6)} color={theme.subtext} />
                                        <Text style={[styles.detailText, { color: theme.subtext }]} numberOfLines={1}>
                                            Sem {notice.semester} • Sec {notice.section}
                                        </Text>
                                    </View>
                                    <View style={styles.detailRow}>
                                        <Ionicons name="time-outline" size={rf(1.6)} color={theme.subtext} />
                                        <Text style={[styles.detailText, { color: theme.subtext }]} numberOfLines={1}>
                                            {notice.submittedAt}
                                        </Text>
                                    </View>
                                </View>

                                <View style={styles.actionButtons}>
                                    <TouchableOpacity 
                                        style={[styles.actionButton, styles.approveButton]}
                                        onPress={() => handleApprove(notice.id)}
                                    >
                                        <Ionicons name="checkmark" size={rf(2)} color="#FFFFFF" />
                                        <Text style={styles.approveButtonText}>Approve</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity 
                                        style={[styles.actionButton, styles.rejectButton]}
                                        onPress={() => handleReject(notice.id)}
                                    >
                                        <Ionicons name="close" size={rf(2)} color="#FFFFFF" />
                                        <Text style={styles.rejectButtonText}>Reject</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity 
                                        style={[styles.actionButton, styles.viewButton, { borderColor: theme.accent }]}
                                        onPress={() => {
                                            setSelectedNoticeId(notice.id);
                                            setModalVisible(true);
                                        }}
                                    >
                                        <Text style={[styles.viewButtonText, { color: theme.accent }]}>View</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        ))
                    )}
                </View>
            </ScrollView>
            <PermissionModal />
            <HodNoticeDetailModal
                visible={modalVisible}
                noticeId={selectedNoticeId}
                onClose={() => {
                    setModalVisible(false);
                    setSelectedNoticeId(null);
                }}
                onActionComplete={fetchAllData}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    centerContent: { justifyContent: 'center', alignItems: 'center', gap: rh(2) },
    loadingText: { fontSize: rf(1.6), fontWeight: '500' },
    header: { paddingTop: rh(6), paddingHorizontal: rw(4), paddingBottom: rh(2), flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1 },
    greeting: { fontSize: rf(1.6), fontWeight: '400' },
    userName: { fontSize: rf(2.4), fontWeight: '700', marginTop: rh(0.5) },
    userDetails: { fontSize: rf(1.4), marginTop: rh(0.3) },
    languageSelector: { flexDirection: 'row', alignItems: 'center', gap: rw(2), paddingHorizontal: rw(3), paddingVertical: rh(1), borderRadius: rw(2), borderWidth: 1 },
    languageText: { fontSize: rf(1.4), fontWeight: '500' },
    statsGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: rw(4), paddingVertical: rh(2), gap: rw(3) },
    statCard: { width: '30%', padding: rw(3), borderRadius: rw(3), alignItems: 'center', gap: rh(0.5) },
    statNumber: { fontSize: rf(2.5), fontWeight: '700', marginTop: rh(0.5) },
    statLabel: { fontSize: rf(1.2), fontWeight: '500', textAlign: 'center' },
    scrollView: { flex: 1 },
    section: { paddingHorizontal: rw(4), paddingVertical: rh(2) },
    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: rh(2) },
    sectionTitle: { fontSize: rf(2), fontWeight: '700' },
    viewAll: { fontSize: rf(1.5), fontWeight: '600' },
    emptyContainer: { alignItems: 'center', paddingVertical: rh(4), gap: rh(1) },
    emptyText: { fontSize: rf(1.4) },
    approvalCard: { marginBottom: rh(2), borderRadius: rw(3), padding: rw(4), borderLeftWidth: 4, borderWidth: 1 },
    approvalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: rh(1.5) },
    approvalTitle: { fontSize: rf(1.8), fontWeight: '700', flex: 1, marginRight: rw(2) },
    criticalityBadge: { flexDirection: 'row', alignItems: 'center', gap: rw(1), paddingHorizontal: rw(2), paddingVertical: rh(0.5), borderRadius: rw(1.5) },
    criticalityDot: { width: rw(2), height: rw(2), borderRadius: rw(1) },
    criticalityText: { fontSize: rf(1.2), fontWeight: '600' },
    approvalDetails: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: rh(1) },
    detailRow: { flexDirection: 'row', alignItems: 'center', gap: rw(1.5), flex: 1 },
    detailText: { fontSize: rf(1.3), fontWeight: '500', flex: 1 },
    actionButtons: { flexDirection: 'row', gap: rw(2), marginTop: rh(1.5) },
    actionButton: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: rw(1), paddingVertical: rh(1.2), borderRadius: rw(2) },
    approveButton: { backgroundColor: '#00C853' },
    approveButtonText: { color: '#FFFFFF', fontSize: rf(1.5), fontWeight: '600' },
    rejectButton: { backgroundColor: '#FF4444' },
    rejectButtonText: { color: '#FFFFFF', fontSize: rf(1.5), fontWeight: '600' },
    viewButton: { backgroundColor: 'transparent', borderWidth: 1 },
    viewButtonText: { fontSize: rf(1.5), fontWeight: '600' },
});

export default HodHomeScreen;