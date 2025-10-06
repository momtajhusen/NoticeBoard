import React, { useState, useEffect } from 'react';
import { 
    View, 
    Text, 
    StyleSheet, 
    ScrollView, 
    TouchableOpacity, 
    TextInput, 
    ActivityIndicator, 
    RefreshControl,
    Alert 
} from 'react-native';
import { useTheme } from '../../themes/ThemeContext';
import { rw, rh, rf } from '../../constants/responsive';
import { Ionicons } from '@expo/vector-icons';
import { getNotices, reactToNotice, removeReaction } from '../../services';
import StudentNoticeCard from '../../components/StudentNoticeCard';

const StudentNoticesScreen = () => {
    const { theme } = useTheme();
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedFilter, setSelectedFilter] = useState('all');
    const [notices, setNotices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    // Filter options
    const filters = [
        { key: 'all', label: 'All' },
        { key: 'high', label: 'Urgent' },
        { key: 'medium', label: 'Moderate' },
        { key: 'low', label: 'Normal' }
    ];

    useEffect(() => {
        fetchNotices();
    }, []);

    const fetchNotices = async () => {
        try {
            setLoading(true);
            console.log('Fetching student notices...');
            
            const response = await getNotices({ page: 1 });
            console.log('Notices Response:', response.data);
            
            if (response.data.success) {
                const noticesData = response.data.data.data || response.data.data;
                
                const formattedNotices = noticesData.map(notice => ({
                    ...notice,
                    user_has_reacted: notice.user_has_reacted || false,
                    user_reaction_type: notice.user_reaction_type || null,
                    reaction_count: notice.reaction_count || 0,
                }));
                
                setNotices(formattedNotices);
                console.log('Notices loaded:', formattedNotices.length);
            }
        } catch (error) {
            console.error('Error fetching notices:', error);
            Alert.alert('Error', 'Failed to fetch notices');
        } finally {
            setLoading(false);
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await fetchNotices();
        setRefreshing(false);
    };

const handleReactionUpdate = async (noticeId, updatedData) => {
    console.log("💬 Reaction update triggered:", { noticeId, updatedData });

    try {
        // Optimistically update UI
        setNotices(prevNotices =>
            prevNotices.map(n =>
                n.id === noticeId ? { ...n, ...updatedData } : n
            )
        );

        // Make API call
        if (updatedData.user_has_reacted) {
            console.log("📤 Sending reactToNotice API:", noticeId, updatedData.user_reaction_type);
            await reactToNotice(noticeId, updatedData.user_reaction_type || 'thumbs_up');
            console.log("✅ Reaction sent successfully");
        } else {
            console.log("📤 Sending removeReaction API:", noticeId);
            await removeReaction(noticeId);
            console.log("✅ Reaction removed successfully");
        }
    } catch (error) {
        console.error("🚨 Error updating reaction:", error);
        await fetchNotices(); // rollback
    }
};


    const getFilteredNotices = () => {
        let filtered = notices;

        // Apply criticality filter
        if (selectedFilter !== 'all') {
            filtered = filtered.filter(n => n.criticality === selectedFilter);
        }

        // Apply search filter
        if (searchQuery) {
            filtered = filtered.filter(n => 
                n.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                n.content?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                n.category?.name?.toLowerCase().includes(searchQuery.toLowerCase())
            );
        }

        return filtered;
    };

    const filteredNotices = getFilteredNotices();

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
            <View style={[styles.header, { backgroundColor: theme.background }]}>
                <Text style={[styles.headerTitle, { color: theme.text }]}>Notices</Text>
                <Text style={[styles.headerSubtitle, { color: theme.subtext }]}>
                    {filteredNotices.length} Active Notices
                </Text>
            </View>

            {/* Search Bar */}
            <View style={[styles.searchContainer, { backgroundColor: theme.secondary }]}>
                <Ionicons name="search" size={rf(2)} color={theme.subtext} />
                <TextInput
                    style={[styles.searchInput, { color: theme.text }]}
                    placeholder="Search notices..."
                    placeholderTextColor={theme.subtext}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                />
                {searchQuery.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchQuery('')}>
                        <Ionicons name="close-circle" size={rf(2)} color={theme.subtext} />
                    </TouchableOpacity>
                )}
            </View>

            {/* Filters */}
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

            {/* Notices List */}
            <ScrollView 
                style={styles.noticesList}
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
                {filteredNotices.length === 0 ? (
                    <View style={styles.emptyContainer}>
                        <Ionicons name="document-outline" size={rf(6)} color={theme.subtext} />
                        <Text style={[styles.emptyText, { color: theme.subtext }]}>
                            {searchQuery || selectedFilter !== 'all' 
                                ? 'No matching notices' 
                                : 'No notices available'}
                        </Text>
                    </View>
                ) : (
                    filteredNotices.map((notice) => (
                        <StudentNoticeCard
                            key={notice.id}
                            notice={notice}
                            onReactionUpdate={handleReactionUpdate}
                            showActions={true}
                        />
                    ))
                )}

                <View style={{ height: rh(10) }} />
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    centerContent: { justifyContent: 'center', alignItems: 'center', gap: rh(2) },
    loadingText: { fontSize: rf(1.6), fontWeight: '500' },
    header: { paddingTop: rh(6), paddingHorizontal: rw(4), paddingBottom: rh(2) },
    headerTitle: { fontSize: rf(2.8), fontWeight: '700' },
    headerSubtitle: { fontSize: rf(1.4), marginTop: rh(0.5) },
    searchContainer: { 
        flexDirection: 'row', 
        alignItems: 'center', 
        marginHorizontal: rw(4), 
        paddingHorizontal: rw(4), 
        paddingVertical: rh(1.5), 
        borderRadius: rw(3), 
        marginBottom: rh(2) 
    },
    searchInput: { flex: 1, fontSize: rf(1.6), marginLeft: rw(2) },
    filterContainer: { marginBottom: rh(2) },
    filterContent: { paddingHorizontal: rw(4), gap: rw(2) },
    filterChip: { 
        paddingHorizontal: rw(4), 
        paddingVertical: rh(1), 
        borderRadius: rw(2.5), 
        borderWidth: 1 
    },
    filterChipText: { fontSize: rf(1.4), fontWeight: '600' },
    noticesList: { flex: 1 },
    emptyContainer: { 
        alignItems: 'center', 
        justifyContent: 'center', 
        paddingVertical: rh(10), 
        gap: rh(2) 
    },
    emptyText: { fontSize: rf(1.6), fontWeight: '500' },
});

export default StudentNoticesScreen;