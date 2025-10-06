import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator, RefreshControl } from 'react-native';
import { useTheme } from '../../themes/ThemeContext';
import { rw, rh, rf } from '../../constants/responsive';
import { Ionicons } from '@expo/vector-icons';
import { getPendingNotices } from '../../services';
import HodNoticeDetailModal from '../../components/HodNoticeDetailModal';

const HodApprovalsScreen = () => {
    const { theme } = useTheme();
    const [selectedFilter, setSelectedFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedNoticeId, setSelectedNoticeId] = useState(null); // Changed to ID only
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [pendingNotices, setPendingNotices] = useState([]);

    useEffect(() => {
        fetchPendingNotices();
    }, []);

    const fetchPendingNotices = async () => {
        try {
            setLoading(true);
            console.log('Fetching pending notices...');
            
            const response = await getPendingNotices();
            console.log('Pending Notices Response:', response.data);
            
            if (response.data.success) {
                const noticesData = response.data.data.data || response.data.data;
                
                const formatted = noticesData.map(notice => ({
                    id: notice.id,
                    title: notice.title,
                    lecturer: notice.creator?.full_name || 'N/A',
                    category: notice.category?.name || 'General',
                    criticality: notice.criticality || 'medium',
                    submittedAt: new Date(notice.created_at).toLocaleString('en-GB', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                    }),
                    semester: notice.target_semesters?.join(', ') || 'All',
                    section: notice.target_sections?.join(', ') || 'All',
                    content: notice.content || '',
                }));
                
                setPendingNotices(formatted);
                console.log('Formatted pending notices:', formatted.length);
            }
        } catch (error) {
            console.error('Error fetching pending notices:', error);
        } finally {
            setLoading(false);
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await fetchPendingNotices();
        setRefreshing(false);
    };

    const filters = [
        { key: 'all', label: 'All', icon: 'list-outline' },
        { key: 'high', label: 'Urgent', icon: 'warning-outline' },
        { key: 'medium', label: 'Moderate', icon: 'alert-circle-outline' },
        { key: 'low', label: 'Normal', icon: 'checkmark-circle-outline' }
    ];

    const getFilteredNotices = () => {
        let filtered = pendingNotices;
        
        if (selectedFilter !== 'all') {
            filtered = filtered.filter(notice => notice.criticality === selectedFilter);
        }
        
        if (searchQuery) {
            filtered = filtered.filter(notice => 
                notice.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                notice.lecturer.toLowerCase().includes(searchQuery.toLowerCase()) ||
                notice.category.toLowerCase().includes(searchQuery.toLowerCase())
            );
        }
        
        return filtered;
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

    const openDetailModal = (notice) => {
        console.log('Opening modal for notice ID:', notice.id);
        setSelectedNoticeId(notice.id);
        setShowDetailModal(true);
    };

    const closeModal = () => {
        setShowDetailModal(false);
        setSelectedNoticeId(null);
    };

    if (loading) {
        return (
            <View style={[styles.container, styles.centerContent, { backgroundColor: theme.background }]}>
                <ActivityIndicator size="large" color={theme.accent} />
                <Text style={[styles.loadingText, { color: theme.subtext }]}>Loading approvals...</Text>
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <View style={[styles.header, { backgroundColor: theme.secondary, borderBottomColor: theme.border }]}>
                <Text style={[styles.headerTitle, { color: theme.text }]}>Approvals</Text>
                <View style={styles.headerBadge}>
                    <Text style={[styles.badgeText, { color: '#FFFFFF' }]}>{pendingNotices.length}</Text>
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
                                styles.filterTab,
                                { 
                                    backgroundColor: selectedFilter === filter.key ? theme.accent : theme.secondary,
                                    borderColor: theme.border 
                                }
                            ]}
                            onPress={() => setSelectedFilter(filter.key)}
                        >
                            <Ionicons 
                                name={filter.icon} 
                                size={rf(1.8)} 
                                color={selectedFilter === filter.key ? '#FFFFFF' : theme.text} 
                            />
                            <Text style={[
                                styles.filterText,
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
                            {searchQuery || selectedFilter !== 'all' ? 'No matching approvals' : 'No pending approvals'}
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
                            onPress={() => openDetailModal(notice)}
                            activeOpacity={0.7}
                        >
                            <View style={styles.noticeHeader}>
                                <Text style={[styles.noticeTitle, { color: theme.text }]}>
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

                            <Text style={[styles.noticeContent, { color: theme.subtext }]} numberOfLines={2}>
                                {notice.content}
                            </Text>

                            <View style={styles.noticeInfo}>
                                <View style={styles.infoRow}>
                                    <Ionicons name="person-outline" size={rf(1.5)} color={theme.subtext} />
                                    <Text style={[styles.infoText, { color: theme.subtext }]} numberOfLines={1}>
                                        {notice.lecturer}
                                    </Text>
                                </View>
                                <View style={styles.infoRow}>
                                    <Ionicons name="folder-outline" size={rf(1.5)} color={theme.subtext} />
                                    <Text style={[styles.infoText, { color: theme.subtext }]}>
                                        {notice.category}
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
                                    <Ionicons name="time-outline" size={rf(1.5)} color={theme.subtext} />
                                    <Text style={[styles.infoText, { color: theme.subtext }]} numberOfLines={1}>
                                        {notice.submittedAt.split(',')[0]}
                                    </Text>
                                </View>
                            </View>

                            <View style={styles.actionButtons}>
                                <TouchableOpacity 
                                    style={[styles.actionButton, styles.viewDetailsBtn, { borderColor: theme.accent }]}
                                    onPress={() => openDetailModal(notice)}
                                >
                                    <Text style={[styles.viewDetailsBtnText, { color: theme.accent }]}>
                                        View Details
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </TouchableOpacity>
                    ))
                )}
            </ScrollView>

            {/* Detail Modal */}
            <HodNoticeDetailModal
                visible={showDetailModal}
                noticeId={selectedNoticeId}
                onClose={closeModal}
                onActionComplete={async () => {
                    closeModal();
                    await fetchPendingNotices();
                }}
            />
        </View>
    );
};

// Styles remain the same...
const styles = StyleSheet.create({
    container: { flex: 1 },
    centerContent: { justifyContent: 'center', alignItems: 'center', gap: rh(2) },
    loadingText: { fontSize: rf(1.6), fontWeight: '500', marginTop: rh(1) },
    header: { paddingTop: rh(6), paddingHorizontal: rw(4), paddingBottom: rh(2), flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1 },
    headerTitle: { fontSize: rf(2.4), fontWeight: '700' },
    headerBadge: { backgroundColor: '#FF4444', paddingHorizontal: rw(2.5), paddingVertical: rh(0.5), borderRadius: rw(3) },
    badgeText: { fontSize: rf(1.4), fontWeight: '700' },
    searchContainer: { flexDirection: 'row', alignItems: 'center', marginHorizontal: rw(4), marginVertical: rh(2), paddingHorizontal: rw(4), paddingVertical: rh(1.5), borderRadius: rw(3), gap: rw(2) },
    searchInput: { flex: 1, fontSize: rf(1.6) },
    filterContainer: { marginBottom: rh(2) },
    filterContent: { paddingHorizontal: rw(4), gap: rw(2) },
    filterTab: { flexDirection: 'row', alignItems: 'center', gap: rw(1.5), paddingHorizontal: rw(4), paddingVertical: rh(1.2), borderRadius: rw(2.5), borderWidth: 1 },
    filterText: { fontSize: rf(1.4), fontWeight: '600' },
    scrollView: { flex: 1 },
    scrollContent: { paddingHorizontal: rw(4), paddingBottom: rh(2) },
    emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: rh(10) },
    emptyText: { fontSize: rf(1.8), fontWeight: '600', marginTop: rh(2) },
    noticeCard: { marginBottom: rh(2), borderRadius: rw(3), padding: rw(4), borderLeftWidth: 4, borderWidth: 1 },
    noticeHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: rh(1) },
    noticeTitle: { fontSize: rf(1.8), fontWeight: '700', flex: 1, marginRight: rw(2) },
    criticalityBadge: { flexDirection: 'row', alignItems: 'center', gap: rw(1), paddingHorizontal: rw(2), paddingVertical: rh(0.5), borderRadius: rw(1.5) },
    criticalityDot: { width: rw(2.5), height: rw(2.5), borderRadius: rw(1.25) },
    noticeContent: { fontSize: rf(1.5), lineHeight: rf(2.2), marginBottom: rh(1.5) },
    noticeInfo: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: rh(1) },
    infoRow: { flexDirection: 'row', alignItems: 'center', gap: rw(1.5), flex: 1 },
    infoText: { fontSize: rf(1.3), fontWeight: '500', flex: 1 },
    actionButtons: { marginTop: rh(1) },
    actionButton: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: rw(1), paddingVertical: rh(1.2), borderRadius: rw(2) },
    viewDetailsBtn: { backgroundColor: 'transparent', borderWidth: 1.5 },
    viewDetailsBtnText: { fontSize: rf(1.5), fontWeight: '600' },
});

export default HodApprovalsScreen;