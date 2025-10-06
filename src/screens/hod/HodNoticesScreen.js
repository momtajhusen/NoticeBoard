import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, RefreshControl, Alert } from 'react-native';
import { useTheme } from '../../themes/ThemeContext';
import { rw, rh, rf } from '../../constants/responsive';
import { Ionicons } from '@expo/vector-icons';
import { getAllHodNotices, getExpiredNotices, getNotice } from '../../services';
import HodNoticeDetailModal from '../../components/HodNoticeDetailModal';

const HodNoticesScreen = ({ navigation }) => {
    const { theme } = useTheme();
    const [selectedTab, setSelectedTab] = useState('active');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedFilter, setSelectedFilter] = useState('all');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [activeNotices, setActiveNotices] = useState([]);
    const [expiredNotices, setExpiredNotices] = useState([]);
    
    // Modal states
    const [modalVisible, setModalVisible] = useState(false);
    const [selectedNoticeId, setSelectedNoticeId] = useState(null);

    useEffect(() => {
        fetchAllNotices();
    }, []);

    const fetchAllNotices = async () => {
        try {
            setLoading(true);
            await Promise.all([
                fetchActiveNotices(),
                fetchExpiredNotices()
            ]);
        } catch (error) {
            console.error('Error fetching notices:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchActiveNotices = async () => {
        try {
            console.log('Fetching all HOD notices...');
            const response = await getAllHodNotices();
            console.log('All Notices Response:', response.data);
            
            if (response.data.success) {
                const noticesData = response.data.data.data || response.data.data;
                
                // Filter only approved notices that are not expired
                const approvedNotices = noticesData.filter(notice => 
                    notice.status === 'approved' && 
                    new Date(notice.expiry_date) >= new Date()
                );
                
                const formatted = approvedNotices.map(notice => ({
                    id: notice.id,
                    title: notice.title,
                    category: notice.category?.name || 'General',
                    criticality: notice.criticality || 'medium',
                    expiryDate: notice.expiry_date ? new Date(notice.expiry_date).toLocaleDateString('en-GB') : 'N/A',
                    createdBy: notice.creator?.full_name || 'Unknown',
                    publishedAt: notice.published_at ? new Date(notice.published_at).toLocaleDateString('en-GB') : 'N/A',
                    reactions: notice.reaction_count || 0,
                    views: notice.view_count || 0,
                    semester: notice.target_semesters?.join(', ') || 'All',
                    section: notice.target_sections?.join(', ') || 'All',
                    isEmergency: notice.is_emergency || false,
                }));
                
                setActiveNotices(formatted);
                console.log('Active notices loaded:', formatted.length);
            }
        } catch (error) {
            console.error('Error fetching active notices:', error);
            Alert.alert('Error', 'Failed to fetch active notices');
        }
    };

    const fetchExpiredNotices = async () => {
        try {
            console.log('Fetching expired notices...');
            const response = await getExpiredNotices();
            console.log('Expired Notices Response:', response.data);
            
            if (response.data.success) {
                const noticesData = response.data.data.data || response.data.data;
                
                const formatted = noticesData.map(notice => ({
                    id: notice.id,
                    title: notice.title,
                    category: notice.category?.name || 'General',
                    criticality: notice.criticality || 'medium',
                    expiryDate: notice.expiry_date ? new Date(notice.expiry_date).toLocaleDateString('en-GB') : 'N/A',
                    createdBy: notice.creator?.full_name || 'Unknown',
                    publishedAt: notice.published_at ? new Date(notice.published_at).toLocaleDateString('en-GB') : 'N/A',
                    reactions: notice.reaction_count || 0,
                    views: notice.view_count || 0,
                    semester: notice.target_semesters?.join(', ') || 'All',
                    section: notice.target_sections?.join(', ') || 'All',
                    isEmergency: notice.is_emergency || false,
                }));
                
                setExpiredNotices(formatted);
                console.log('Expired notices loaded:', formatted.length);
            }
        } catch (error) {
            console.error('Error fetching expired notices:', error);
            // Don't show alert for expired notices error
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await fetchAllNotices();
        setRefreshing(false);
    };

    const tabs = [
        { key: 'active', label: 'Active', icon: 'notifications', count: activeNotices.length },
        { key: 'expired', label: 'Expired', icon: 'time', count: expiredNotices.length }
    ];

    const filters = [
        { key: 'all', label: 'All' },
        { key: 'high', label: 'Urgent' },
        { key: 'medium', label: 'Moderate' },
        { key: 'low', label: 'Normal' }
    ];

    const getFilteredNotices = () => {
        let notices = selectedTab === 'active' ? activeNotices : expiredNotices;
        
        if (selectedFilter !== 'all') {
            notices = notices.filter(n => n.criticality === selectedFilter);
        }
        
        if (searchQuery) {
            notices = notices.filter(n => 
                n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                n.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
                n.createdBy.toLowerCase().includes(searchQuery.toLowerCase())
            );
        }
        
        return notices;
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

    const handleNoticePress = (notice) => {
        setSelectedNoticeId(notice.id);
        setModalVisible(true);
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
            <View style={[styles.header, { backgroundColor: theme.secondary, borderBottomColor: theme.border }]}>
                <Text style={[styles.headerTitle, { color: theme.text }]}>All Notices</Text>
            </View>

            <View style={[styles.tabContainer, { backgroundColor: theme.secondary }]}>
                {tabs.map((tab) => (
                    <TouchableOpacity
                        key={tab.key}
                        style={[
                            styles.tab,
                            selectedTab === tab.key && { borderBottomColor: theme.accent, borderBottomWidth: 3 }
                        ]}
                        onPress={() => setSelectedTab(tab.key)}
                    >
                        <Ionicons 
                            name={tab.icon} 
                            size={rf(2)} 
                            color={selectedTab === tab.key ? theme.accent : theme.subtext} 
                        />
                        <Text style={[
                            styles.tabText,
                            { color: selectedTab === tab.key ? theme.accent : theme.subtext }
                        ]}>
                            {tab.label}
                        </Text>
                        <View style={[styles.tabBadge, { 
                            backgroundColor: selectedTab === tab.key ? theme.accent : theme.border 
                        }]}>
                            <Text style={[styles.tabBadgeText, { 
                                color: selectedTab === tab.key ? '#FFFFFF' : theme.subtext 
                            }]}>
                                {tab.count}
                            </Text>
                        </View>
                    </TouchableOpacity>
                ))}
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
                {searchQuery ? (
                    <TouchableOpacity onPress={() => setSearchQuery('')}>
                        <Ionicons name="close-circle" size={rf(2)} color={theme.subtext} />
                    </TouchableOpacity>
                ) : null}
            </View>

            <View style={styles.filterContainer}>
                <ScrollView 
                    horizontal 
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.filterContent}
                >
                    {filters.map((filter) => (
                        <TouchableOpacity
                            key={filter.key}
                            style={[
                                styles.filterChip,
                                { 
                                    backgroundColor: selectedFilter === filter.key ? theme.accent : theme.secondary,
                                    borderColor: theme.border
                                }
                            ]}
                            onPress={() => setSelectedFilter(filter.key)}
                        >
                            <Text style={[
                                styles.filterChipText,
                                { color: selectedFilter === filter.key ? '#FFFFFF' : theme.text }
                            ]}>
                                {filter.label}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            <ScrollView 
                style={styles.scrollView}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={theme.accent}
                        colors={[theme.accent]}
                    />
                }
            >
                {getFilteredNotices().length === 0 ? (
                    <View style={styles.emptyState}>
                        <Ionicons name="folder-open-outline" size={rf(6)} color={theme.subtext} />
                        <Text style={[styles.emptyText, { color: theme.subtext }]}>
                            {searchQuery || selectedFilter !== 'all' ? 'No matching notices' : 'No notices found'}
                        </Text>
                    </View>
                ) : (
                    getFilteredNotices().map((notice) => (
                        <TouchableOpacity 
                            key={notice.id}
                            style={[styles.noticeCard, { 
                                backgroundColor: theme.secondary,
                                borderLeftColor: getCriticalityColor(notice.criticality),
                                borderColor: theme.border 
                            }]}
                            onPress={() => handleNoticePress(notice)}
                            activeOpacity={0.7}
                        >
                            {notice.isEmergency && (
                                <View style={styles.emergencyBadge}>
                                    <Ionicons name="warning" size={rf(1.6)} color="#FFFFFF" />
                                    <Text style={styles.emergencyText}>EMERGENCY</Text>
                                </View>
                            )}

                            <View style={styles.noticeHeader}>
                                <Text style={[styles.noticeTitle, { color: theme.text }]} numberOfLines={2}>
                                    {notice.title}
                                </Text>
                                <View style={[styles.criticalityBadge, { 
                                    backgroundColor: getCriticalityColor(notice.criticality) + '20' 
                                }]}>
                                    <View style={[styles.criticalityDot, { 
                                        backgroundColor: getCriticalityColor(notice.criticality) 
                                    }]} />
                                </View>
                            </View>

                            <View style={styles.noticeInfo}>
                                <View style={styles.infoRow}>
                                    <Ionicons name="folder-outline" size={rf(1.5)} color={theme.subtext} />
                                    <Text style={[styles.infoText, { color: theme.subtext }]} numberOfLines={1}>
                                        {notice.category}
                                    </Text>
                                </View>
                                <View style={styles.infoRow}>
                                    <Ionicons name="person-outline" size={rf(1.5)} color={theme.subtext} />
                                    <Text style={[styles.infoText, { color: theme.subtext }]} numberOfLines={1}>
                                        {notice.createdBy}
                                    </Text>
                                </View>
                            </View>

                            <View style={styles.noticeInfo}>
                                <View style={styles.infoRow}>
                                    <Ionicons name="school-outline" size={rf(1.5)} color={theme.subtext} />
                                    <Text style={[styles.infoText, { color: theme.subtext }]} numberOfLines={1}>
                                        Sem {notice.semester} • Sec {notice.section}
                                    </Text>
                                </View>
                                <View style={styles.infoRow}>
                                    <Ionicons name="calendar-outline" size={rf(1.5)} color={theme.subtext} />
                                    <Text style={[styles.infoText, { color: theme.subtext }]}>
                                        Exp: {notice.expiryDate}
                                    </Text>
                                </View>
                            </View>

                            <View style={[styles.statsRow, { borderTopColor: theme.border }]}>
                                <View style={styles.statItem}>
                                    <Ionicons name="eye-outline" size={rf(1.8)} color={theme.subtext} />
                                    <Text style={[styles.statText, { color: theme.subtext }]}>
                                        {notice.views}
                                    </Text>
                                </View>
                                <View style={styles.statItem}>
                                    <Ionicons name="thumbs-up-outline" size={rf(1.8)} color={theme.subtext} />
                                    <Text style={[styles.statText, { color: theme.subtext }]}>
                                        {notice.reactions}
                                    </Text>
                                </View>
                                <View style={styles.statItem}>
                                    <Ionicons name="time-outline" size={rf(1.8)} color={theme.subtext} />
                                    <Text style={[styles.statText, { color: theme.subtext }]}>
                                        {notice.publishedAt}
                                    </Text>
                                </View>
                            </View>
                        </TouchableOpacity>
                    ))
                )}
            </ScrollView>

            {/* Notice Detail Modal */}
            <HodNoticeDetailModal
                visible={modalVisible}
                noticeId={selectedNoticeId}
                onClose={() => {
                    setModalVisible(false);
                    setSelectedNoticeId(null);
                }}
                onActionComplete={() => {
                    setModalVisible(false);
                    setSelectedNoticeId(null);
                    fetchAllNotices();
                }}
            />
        </View>
    );
};

// Styles remain the same...
const styles = StyleSheet.create({
    container: { flex: 1 },
    centerContent: { justifyContent: 'center', alignItems: 'center', gap: rh(2) },
    loadingText: { fontSize: rf(1.6), fontWeight: '500' },
    header: { paddingTop: rh(6), paddingHorizontal: rw(4), paddingBottom: rh(2), borderBottomWidth: 1 },
    headerTitle: { fontSize: rf(2.4), fontWeight: '700' },
    tabContainer: { flexDirection: 'row', paddingHorizontal: rw(4) },
    tab: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: rw(2), paddingVertical: rh(1.5) },
    tabText: { fontSize: rf(1.5), fontWeight: '600' },
    tabBadge: { paddingHorizontal: rw(2), paddingVertical: rh(0.3), borderRadius: rw(2) },
    tabBadgeText: { fontSize: rf(1.2), fontWeight: '700' },
    searchContainer: { flexDirection: 'row', alignItems: 'center', marginHorizontal: rw(4), marginVertical: rh(2), paddingHorizontal: rw(4), paddingVertical: rh(1.5), borderRadius: rw(3), gap: rw(2) },
    searchInput: { flex: 1, fontSize: rf(1.6) },
    filterContainer: { marginBottom: rh(2) },
    filterContent: { paddingHorizontal: rw(4), gap: rw(2) },
    filterChip: { paddingHorizontal: rw(4), paddingVertical: rh(1), borderRadius: rw(2.5), borderWidth: 1 },
    filterChipText: { fontSize: rf(1.4), fontWeight: '600' },
    scrollView: { flex: 1 },
    scrollContent: { paddingHorizontal: rw(4), paddingBottom: rh(2) },
    emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: rh(10) },
    emptyText: { fontSize: rf(1.8), fontWeight: '600', marginTop: rh(2) },
    noticeCard: { marginBottom: rh(2), borderRadius: rw(3), padding: rw(4), borderLeftWidth: 4, borderWidth: 1 },
    emergencyBadge: { position: 'absolute', top: rh(1), right: rw(4), backgroundColor: '#FF4444', flexDirection: 'row', alignItems: 'center', gap: rw(1), paddingHorizontal: rw(2), paddingVertical: rh(0.5), borderRadius: rw(1.5), zIndex: 1 },
    emergencyText: { color: '#FFFFFF', fontSize: rf(1.2), fontWeight: '700' },
    noticeHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: rh(1.5) },
    noticeTitle: { fontSize: rf(1.8), fontWeight: '700', flex: 1, marginRight: rw(2) },
    criticalityBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: rw(2), paddingVertical: rh(0.5), borderRadius: rw(1.5) },
    criticalityDot: { width: rw(2.5), height: rw(2.5), borderRadius: rw(1.25) },
    noticeInfo: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: rh(1) },
    infoRow: { flexDirection: 'row', alignItems: 'center', gap: rw(1.5), flex: 1 },
    infoText: { fontSize: rf(1.3), fontWeight: '500', flex: 1 },
    statsRow: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: rh(1.5), marginTop: rh(1), borderTopWidth: 1 },
    statItem: { flexDirection: 'row', alignItems: 'center', gap: rw(1) },
    statText: { fontSize: rf(1.3), fontWeight: '500' },
});

export default HodNoticesScreen;