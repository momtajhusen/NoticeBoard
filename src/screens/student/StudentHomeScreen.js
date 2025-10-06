import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, ActivityIndicator } from 'react-native';
import { useTheme } from '../../themes/ThemeContext';
import { rw, rh, rf } from '../../constants/responsive';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { getNotices, getProfile, reactToNotice, removeReaction, markNoticeAsViewed } from '../../services';
import usePushNotifications from '../../components/usePushNotifications';
import StudentNoticeCard from '../../components/StudentNoticeCard';

const StudentHomeScreen = ({ navigation }) => {
    const { theme } = useTheme();
    const { PermissionModal, checkPermissionStatus } = usePushNotifications();

    const [refreshing, setRefreshing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [notices, setNotices] = useState([]);
    const [userData, setUserData] = useState(null);
    const [stats, setStats] = useState({
        active: 0,
        reacted: 0,
        urgent: 0
    });

    // Check notification permission when screen comes into focus
    useFocusEffect(
        React.useCallback(() => {
            console.log("Screen focused - checking notification permission");
            checkPermissionStatus();
        }, [checkPermissionStatus])
    );

    useEffect(() => {
        fetchInitialData();
    }, []);

    const fetchInitialData = async () => {
        try {
            setLoading(true);
            await Promise.all([
                fetchUserProfile(),
                fetchNotices()
            ]);
        } catch (error) {
            console.error('Error fetching initial data:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchUserProfile = async () => {
        try {
            const response = await getProfile();
            if (response.data.success) {
                setUserData(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching profile:', error);
        }
    };

    const fetchNotices = async () => {
        try {
            const response = await getNotices({ page: 1 });
            if (response.data.success) {
                const noticesData = response.data.data.data || response.data.data;
                setNotices(noticesData);
                calculateStats(noticesData);
            }
        } catch (error) {
            console.error('Error fetching notices:', error);
        }
    };

    const calculateStats = (noticesData) => {
        const active = noticesData.length;
        const reacted = noticesData.filter(n => n.user_has_reacted).length;
        const urgent = noticesData.filter(n => n.criticality === 'high' || n.is_emergency).length;
        setStats({ active, reacted, urgent });
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await fetchNotices();
        setRefreshing(false);
    };

    const handleReaction = async (noticeId, hasReacted) => {
        try {
            if (hasReacted) {
                await removeReaction(noticeId);
            } else {
                await reactToNotice(noticeId, 'thumbs_up');
            }
            
            // Update local state
            setNotices(prevNotices => 
                prevNotices.map(notice => 
                    notice.id === noticeId 
                        ? { 
                            ...notice, 
                            user_has_reacted: !hasReacted,
                            reaction_count: hasReacted ? notice.reaction_count - 1 : notice.reaction_count + 1
                        }
                        : notice
                )
            );
            
            // Recalculate stats
            const updatedNotices = notices.map(notice => 
                notice.id === noticeId 
                    ? { ...notice, user_has_reacted: !hasReacted }
                    : notice
            );
            calculateStats(updatedNotices);
        } catch (error) {
            console.error('Error handling reaction:', error);
        }
    };

    const handleNoticePress = async (notice) => {
        try {
            // Mark as viewed
            await markNoticeAsViewed(notice.id);
            // Navigate to detail screen
            navigation.navigate('NoticeDetail', { noticeId: notice.id });
        } catch (error) {
            console.error('Error marking notice as viewed:', error);
            navigation.navigate('NoticeDetail', { noticeId: notice.id });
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
            {/* Header */}
            <View style={[styles.header, { backgroundColor: theme.secondary, borderBottomColor: theme.border }]}>
                <View>
                    <Text style={[styles.greeting, { color: theme.subtext }]}>Welcome back,</Text>
                    <Text style={[styles.userName, { color: theme.text }]}>
                        {userData?.full_name || 'Student'}
                    </Text>
                    <Text style={[styles.userDetails, { color: theme.subtext }]}>
                        {userData?.department?.name || 'Department'} • {userData?.semester}th Sem • Section {userData?.section}
                    </Text>
                </View>
            </View>

            {/* Stats Cards */}
            <View style={styles.statsContainer}>
                <View style={[styles.statCard, { backgroundColor: theme.secondary }]}>
                    <Ionicons name="notifications" size={rf(2.5)} color="#FF6B35" />
                    <Text style={[styles.statNumber, { color: theme.text }]}>{stats.active}</Text>
                    <Text style={[styles.statLabel, { color: theme.subtext }]}>Active Notices</Text>
                </View>
                
                <View style={[styles.statCard, { backgroundColor: theme.secondary }]}>
                    <Ionicons name="checkmark-circle" size={rf(2.5)} color="#00C853" />
                    <Text style={[styles.statNumber, { color: theme.text }]}>{stats.reacted}</Text>
                    <Text style={[styles.statLabel, { color: theme.subtext }]}>Reacted</Text>
                </View>
                
                <View style={[styles.statCard, { backgroundColor: theme.secondary }]}>
                    <Ionicons name="warning" size={rf(2.5)} color="#FF4444" />
                    <Text style={[styles.statNumber, { color: theme.text }]}>{stats.urgent}</Text>
                    <Text style={[styles.statLabel, { color: theme.subtext }]}>Urgent</Text>
                </View>
            </View>

            {/* Notices List */}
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
                <View style={styles.noticesHeader}>
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>Latest Notices</Text>
                    <TouchableOpacity onPress={() => navigation.navigate('Notices')}>
                        <Text style={[styles.viewAll, { color: theme.accent }]}>View All</Text>
                    </TouchableOpacity>
                </View>

                {notices.length === 0 ? (
                    <View style={styles.emptyContainer}>
                        <Ionicons name="document-outline" size={rf(6)} color={theme.subtext} />
                        <Text style={[styles.emptyText, { color: theme.subtext }]}>No notices available</Text>
                    </View>
                ) : (
                    notices.map((notice) => (
                        <StudentNoticeCard
                            key={notice.id}
                            notice={notice}
                            onPress={() => handleNoticePress(notice)}
                            onReaction={handleReaction}
                            showActions={true}
                        />
                    ))
                )}
            </ScrollView>

            <PermissionModal />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    centerContent: { justifyContent: 'center', alignItems: 'center', gap: rh(2) },
    loadingText: { fontSize: rf(1.6), fontWeight: '500' },
    header: { paddingTop: rh(6), paddingHorizontal: rw(4), paddingBottom: rh(2), borderBottomWidth: 1 },
    greeting: { fontSize: rf(1.6), fontWeight: '400' },
    userName: { fontSize: rf(2.4), fontWeight: '700', marginTop: rh(0.5) },
    userDetails: { fontSize: rf(1.4), marginTop: rh(0.3) },
    statsContainer: { flexDirection: 'row', paddingHorizontal: rw(4), paddingVertical: rh(2), gap: rw(3) },
    statCard: { flex: 1, padding: rw(4), borderRadius: rw(3), alignItems: 'center', gap: rh(0.5) },
    statNumber: { fontSize: rf(2.5), fontWeight: '700', marginTop: rh(0.5) },
    statLabel: { fontSize: rf(1.3), fontWeight: '500' },
    scrollView: { flex: 1 },
    noticesHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: rw(4), paddingTop: rh(1), paddingBottom: rh(2) },
    sectionTitle: { fontSize: rf(2), fontWeight: '700' },
    viewAll: { fontSize: rf(1.5), fontWeight: '600' },
    emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingVertical: rh(8), gap: rh(2) },
    emptyText: { fontSize: rf(1.6), fontWeight: '500' },
});

export default StudentHomeScreen;