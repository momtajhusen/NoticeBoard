import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, TextInput, Modal, Alert, ActivityIndicator } from 'react-native';
import { useTheme } from '../../themes/ThemeContext';
import { rw, rh, rf } from '../../constants/responsive';
import { Ionicons } from '@expo/vector-icons';
import { getProfile, updateLanguage, getHodStats, logout } from '../../services';
import AsyncStorage from '@react-native-async-storage/async-storage';

const HodProfileScreen = ({ navigation }) => {
    const { theme, changeTheme } = useTheme();
    const [pushNotifications, setPushNotifications] = useState(true);
    const [emailNotifications, setEmailNotifications] = useState(true);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [loading, setLoading] = useState(true);
    
    // Import themes for toggle
    const themes = { Dark: require('../../themes').Dark, Light: require('../../themes').Light };
    
    // Profile state
    const [profileInfo, setProfileInfo] = useState({
        name: '',
        email: '',
        department: '',
        employeeId: '',
        phone: '',
        joinDate: '',
        preferredLanguage: 'english',
    });
    
    // Edit profile state
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    
    // Password change state
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    // Statistics
    const [statistics, setStatistics] = useState([
        { icon: 'checkmark-circle', label: 'Approved', value: '0', color: '#00C853' },
        { icon: 'close-circle', label: 'Rejected', value: '0', color: '#FF4444' },
        { icon: 'notifications', label: 'Published', value: '0', color: '#2196F3' },
        { icon: 'time', label: 'Pending', value: '0', color: '#FFB800' },
    ]);


    useEffect(() => {
        fetchProfile();
        fetchAllData();

    }, []);


    const fetchAllData = async () => {
        try {
            setLoading(true);
            await Promise.all([
                fetchProfile(),
                fetchStats()
            ]);
        } catch (error) {
            console.error('Error fetching profile data:', error);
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
                const profile = {
                    name: userData.full_name || '',
                    email: userData.email || '',
                    department: userData.department?.name || '',
                    employeeId: userData.employee_id || 'N/A',
                    phone: userData.phone_number || '',
                    joinDate: userData.join_date || userData.created_at ? new Date(userData.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : '',
                    preferredLanguage: userData.preferred_language || 'english',
                };
                setProfileInfo(profile);
                setFullName(profile.name);
                setEmail(profile.email);
                setPhone(profile.phone);
                console.log('Profile loaded');
            }
        } catch (error) {
            console.error('Error fetching profile:', error);
            Alert.alert('Error', 'Failed to load profile data');
        }
    };

    const menuItems = [
        {
            section: 'Account',
            items: [
                { icon: 'person-outline', label: 'Edit Profile', action: () => setShowEditModal(true) },
                { icon: 'lock-closed-outline', label: 'Change Password', action: () => setShowPasswordModal(true) },
            ]
        },
        {
            section: 'Preferences',
            items: [
                { icon: 'notifications-outline', label: 'Notification Settings', toggle: true, value: pushNotifications, setValue: setPushNotifications },
                { icon: 'mail-outline', label: 'Email Notifications', toggle: true, value: emailNotifications, setValue: setEmailNotifications },
            ]
        }
    ];

    const handleThemeToggle = async (selectedTheme) => {
        try {
            await changeTheme(selectedTheme);
        } catch (error) {
            console.error('Error changing theme:', error);
        }
    };

    const handleLanguageChange = async (language) => {
        try {
            await updateLanguage(language);
            setProfileInfo({ ...profileInfo, preferredLanguage: language });
            Alert.alert('Success', 'Language preference updated successfully!');
        } catch (error) {
            console.error('Error updating language:', error);
            Alert.alert('Error', 'Failed to update language preference');
        }
    };

    const handleSaveProfile = async () => {
        try {
            setProfileInfo({ ...profileInfo, name: fullName, email, phone });
            setShowEditModal(false);
            Alert.alert('Success', 'Profile updated successfully!');
        } catch (error) {
            console.error('Error saving profile:', error);
            Alert.alert('Error', 'Failed to update profile');
        }
    };

        const fetchStats = async () => {
        try {
            console.log('Fetching HOD stats...');
            const response = await getHodStats();
            
            if (response.data.success) {
                const statsData = response.data.data;
                setStatistics([
                    { icon: 'checkmark-circle', label: 'Approved', value: statsData.approved_today?.toString() || '0', color: '#00C853' },
                    { icon: 'close-circle', label: 'Rejected', value: statsData.rejected_today?.toString() || '0', color: '#FF4444' },
                    { icon: 'notifications', label: 'Published', value: statsData.total_active_notices?.toString() || '0', color: '#2196F3' },
                    { icon: 'time', label: 'Pending', value: statsData.pending_approvals?.toString() || '0', color: '#FFB800' },
                ]);
                console.log('Stats loaded:', statsData);
            }
        } catch (error) {
            console.error('Error fetching stats:', error);
        }
    };

    const handleChangePassword = async () => {
        if (!currentPassword || !newPassword || !confirmPassword) {
            Alert.alert('Error', 'Please fill all fields');
            return;
        }
        if (newPassword !== confirmPassword) {
            Alert.alert('Error', 'New passwords do not match');
            return;
        }
        if (newPassword.length < 6) {
            Alert.alert('Error', 'Password must be at least 6 characters long');
            return;
        }

        try {
            setShowPasswordModal(false);
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
            Alert.alert('Success', 'Password changed successfully!');
        } catch (error) {
            console.error('Error changing password:', error);
            Alert.alert('Error', 'Failed to change password');
        }
    };

// Replace the handleLogout function with this:
const handleLogout = () => {
    Alert.alert(
        'Logout',
        'Are you sure you want to logout?',
        [
            { text: 'Cancel', style: 'cancel' },
            { 
                text: 'Logout', 
                onPress: async () => {
                    try {
                        // Call logout API
                        await logout();
                        
                        // Clear all AsyncStorage data
                        await AsyncStorage.clear();
                        
                        console.log('Logged out successfully - all data cleared');
                        
                        // Navigate to user selection
                        navigation.replace("UserTypeSelection");
                    } catch (error) {
                        console.error('Logout error:', error);
                        
                        // Even if API fails, clear local data
                        await AsyncStorage.clear();
                        navigation.replace("UserTypeSelection");
                    }
                }, 
                style: 'destructive' 
            },
        ],
    );
};

    if (loading) {
        return (
            <View style={[styles.container, styles.centerContent, { backgroundColor: theme.background }]}>
                <ActivityIndicator size="large" color={theme.accent} />
                <Text style={[styles.loadingText, { color: theme.subtext }]}>Loading profile...</Text>
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Header with Theme Toggle */}
                <View style={[styles.header, { backgroundColor: theme.primary }]}>
                    {/* Theme Toggle Icons in Top Right */}
                    <View style={styles.themeToggleContainer}>
                        <TouchableOpacity 
                            style={[
                                styles.themeToggleButton,
                                { 
                                    opacity: theme.name === 'Dark' ? 1 : 0.3,
                                    backgroundColor: theme.name === 'Dark' 
                                        ? 'rgba(255, 255, 255, 0.3)' 
                                        : 'rgba(0, 0, 0, 0.1)'
                                }
                            ]}
                            onPress={() => handleThemeToggle(themes.Dark)}
                        >
                            <Ionicons 
                                name="moon" 
                                size={rf(2)} 
                                color={theme.text} 
                            />
                        </TouchableOpacity>
                        
                        <TouchableOpacity 
                            style={[
                                styles.themeToggleButton,
                                { 
                                    opacity: theme.name === 'Light' ? 1 : 0.3,
                                    backgroundColor: theme.name === 'Light' 
                                        ? 'rgba(255, 255, 255, 0.3)' 
                                        : 'rgba(0, 0, 0, 0.1)'
                                }
                            ]}
                            onPress={() => handleThemeToggle(themes.Light)}
                        >
                            <Ionicons 
                                name="sunny" 
                                size={rf(2)} 
                                color={theme.text} 
                            />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.headerContent}>
                        {/* Profile Image */}
                        <View style={styles.profileImageContainer}>
                            <View style={[styles.profileImagePlaceholder, { backgroundColor: theme.secondary }]}>
                                <Text style={[styles.profileInitials, { color: theme.accent }]}>
                                    {profileInfo.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                                </Text>
                            </View>
                        </View>

                        {/* Name and Details */}
                        <Text style={[styles.profileName, { color: theme.text }]}>{profileInfo.name}</Text>
                        <Text style={[styles.profileRole, { color: theme.subtext }]}>Head of Department</Text>
                        
                        {/* Department Badge */}
                        <View style={[styles.departmentBadge, { backgroundColor: theme.secondary }]}>
                            <Ionicons name="school-outline" size={rf(1.6)} color={theme.accent} />
                            <Text style={[styles.departmentText, { color: theme.text }]}>
                                {profileInfo.department}
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Statistics */}
                <View style={styles.statsContainer}>
                    {statistics.map((stat, index) => (
                        <View 
                            key={index}
                            style={[styles.statCard, { backgroundColor: theme.secondary }]}
                        >
                            <View style={[styles.statIconContainer, { backgroundColor: stat.color + '20' }]}>
                                <Ionicons name={stat.icon} size={rf(2.2)} color={stat.color} />
                            </View>
                            <Text style={[styles.statValue, { color: theme.text }]}>{stat.value}</Text>
                            <Text style={[styles.statLabel, { color: theme.subtext }]}>{stat.label}</Text>
                        </View>
                    ))}
                </View>

                {/* Profile Info Card */}
                <View style={[styles.section, { backgroundColor: theme.secondary }]}>
                    <View style={styles.sectionHeader}>
                        <Text style={[styles.sectionTitle, { color: theme.text }]}>Profile Information</Text>
                        <TouchableOpacity 
                            style={styles.editButton}
                            onPress={() => setShowEditModal(true)}
                        >
                            <Ionicons name="create-outline" size={rf(1.8)} color={theme.accent} />
                        </TouchableOpacity>
                    </View>
                    <View style={styles.infoContainer}>
                        <InfoRow icon="mail-outline" label="Email" value={profileInfo.email} theme={theme} />
                        {/* <InfoRow icon="call-outline" label="Phone" value={profileInfo.phone || 'Not provided'} theme={theme} /> */}
                        <InfoRow icon="calendar-outline" label="Joined" value={profileInfo.joinDate || 'N/A'} theme={theme} isLast />
                    </View>
                </View>

                {/* Language Preference */}
                {/* <View style={[styles.section, { backgroundColor: theme.secondary }]}>
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>Language Preference</Text>
                    <View style={styles.languageContainer}>
                        <View style={styles.languageHeader}>
                            <Ionicons name="language-outline" size={rf(1.8)} color={theme.accent} />
                            <Text style={[styles.languageLabel, { color: theme.text }]}>Preferred Language</Text>
                        </View>
                        <View style={styles.languageOptions}>
                            {['english', 'hindi', 'kannada'].map((lang) => (
                                <TouchableOpacity
                                    key={lang}
                                    style={[
                                        styles.languageButton,
                                        { 
                                            backgroundColor: profileInfo.preferredLanguage === lang ? theme.accent : theme.card,
                                            borderColor: theme.border 
                                        }
                                    ]}
                                    onPress={() => handleLanguageChange(lang)}
                                >
                                    <Text style={[
                                        styles.languageButtonText,
                                        { color: profileInfo.preferredLanguage === lang ? '#FFFFFF' : theme.text }
                                    ]}>
                                        {lang.charAt(0).toUpperCase() + lang.slice(1)}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                </View> */}

                {/* Menu Sections */}
                {menuItems.map((section, sectionIndex) => (
                    <View key={sectionIndex} style={[styles.section, { backgroundColor: theme.secondary }]}>
                        <Text style={[styles.sectionTitle, { color: theme.text }]}>{section.section}</Text>
                        <View style={styles.menuContainer}>
                            {section.items.map((item, itemIndex) => (
                                <View key={itemIndex}>
                                    <TouchableOpacity
                                        style={styles.menuItem}
                                        onPress={item.action}
                                        disabled={item.toggle}
                                    >
                                        <View style={styles.menuItemLeft}>
                                            <Ionicons name={item.icon} size={rf(1.8)} color={theme.accent} />
                                            <Text style={[styles.menuItemText, { color: theme.text }]}>
                                                {item.label}
                                            </Text>
                                        </View>
                                        {/* {item.toggle ? (
                                            <Switch
                                                value={item.value}
                                                onValueChange={item.setValue}
                                                trackColor={{ false: theme.border, true: theme.accent }}
                                                thumbColor="#FFFFFF"
                                            />
                                        ) : (
                                            <Ionicons name="chevron-forward" size={rf(1.8)} color={theme.subtext} />
                                        )} */}
                                    </TouchableOpacity>
                                    {itemIndex < section.items.length - 1 && (
                                        <View style={[styles.divider, { backgroundColor: theme.border }]} />
                                    )}
                                </View>
                            ))}
                        </View>
                    </View>
                ))}

                {/* Logout Button */}
                <View style={styles.logoutContainer}>
                    <TouchableOpacity 
                        style={[styles.logoutButton, { backgroundColor: theme.secondary }]}
                        onPress={handleLogout}
                    >
                        <Ionicons name="log-out-outline" size={rf(2)} color="#FF4444" />
                        <Text style={styles.logoutButtonText}>Logout</Text>
                    </TouchableOpacity>
                </View>

                <View style={{ height: rh(3) }} />
            </ScrollView>

            {/* Edit Profile Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={showEditModal}
                onRequestClose={() => setShowEditModal(false)}
            >
                <View style={styles.modalContainer}>
                    <View style={[styles.modalContent, { backgroundColor: theme.background }]}>
                        <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
                            <Text style={[styles.modalTitle, { color: theme.text }]}>Edit Profile</Text>
                            <TouchableOpacity onPress={() => setShowEditModal(false)}>
                                <Ionicons name="close" size={rf(2.5)} color={theme.text} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                            <InputField
                                label="Full Name"
                                value={fullName}
                                onChangeText={setFullName}
                                icon="person-outline"
                                theme={theme}
                            />
                            <InputField
                                label="Email"
                                value={email}
                                onChangeText={setEmail}
                                icon="mail-outline"
                                keyboardType="email-address"
                                theme={theme}
                            />
                            <InputField
                                label="Phone Number"
                                value={phone}
                                onChangeText={setPhone}
                                icon="call-outline"
                                keyboardType="phone-pad"
                                theme={theme}
                            />

                            <TouchableOpacity 
                                style={[styles.saveButton, { backgroundColor: theme.accent }]}
                                onPress={handleSaveProfile}
                            >
                                <Text style={styles.saveButtonText}>Save Changes</Text>
                            </TouchableOpacity>
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* Change Password Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={showPasswordModal}
                onRequestClose={() => setShowPasswordModal(false)}
            >
                <View style={styles.modalContainer}>
                    <View style={[styles.modalContent, { backgroundColor: theme.background }]}>
                        <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
                            <Text style={[styles.modalTitle, { color: theme.text }]}>Change Password</Text>
                            <TouchableOpacity onPress={() => setShowPasswordModal(false)}>
                                <Ionicons name="close" size={rf(2.5)} color={theme.text} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                            <PasswordInputField
                                label="Current Password"
                                value={currentPassword}
                                onChangeText={setCurrentPassword}
                                theme={theme}
                            />
                            <PasswordInputField
                                label="New Password"
                                value={newPassword}
                                onChangeText={setNewPassword}
                                theme={theme}
                            />
                            <PasswordInputField
                                label="Confirm New Password"
                                value={confirmPassword}
                                onChangeText={setConfirmPassword}
                                theme={theme}
                            />

                            <TouchableOpacity 
                                style={[styles.saveButton, { backgroundColor: theme.accent }]}
                                onPress={handleChangePassword}
                            >
                                <Text style={styles.saveButtonText}>Change Password</Text>
                            </TouchableOpacity>
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </View>
    );
};

// Info Row Component
const InfoRow = ({ icon, label, value, theme, isLast = false }) => (
    <View style={[styles.infoRow, !isLast && { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
        <View style={styles.infoLeft}>
            <Ionicons name={icon} size={rf(1.8)} color={theme.subtext} />
            <Text style={[styles.infoLabel, { color: theme.subtext }]}>{label}</Text>
        </View>
        <Text style={[styles.infoValue, { color: theme.text }]} numberOfLines={1}>{value}</Text>
    </View>
);

// Input Field Component
const InputField = ({ label, value, onChangeText, icon, keyboardType = 'default', theme }) => (
    <View style={styles.inputContainer}>
        <Text style={[styles.inputLabel, { color: theme.text }]}>{label}</Text>
        <View style={[styles.inputWrapper, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Ionicons name={icon} size={rf(1.8)} color={theme.subtext} style={styles.inputIcon} />
            <TextInput
                style={[styles.input, { color: theme.text }]}
                value={value}
                onChangeText={onChangeText}
                keyboardType={keyboardType}
                placeholderTextColor={theme.subtext}
            />
        </View>
    </View>
);

// Password Input Field Component
const PasswordInputField = ({ label, value, onChangeText, theme }) => {
    const [showPassword, setShowPassword] = useState(false);
    
    return (
        <View style={styles.inputContainer}>
            <Text style={[styles.inputLabel, { color: theme.text }]}>{label}</Text>
            <View style={[styles.inputWrapper, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Ionicons name="lock-closed-outline" size={rf(1.8)} color={theme.subtext} style={styles.inputIcon} />
                <TextInput
                    style={[styles.input, { color: theme.text }]}
                    value={value}
                    onChangeText={onChangeText}
                    secureTextEntry={!showPassword}
                    placeholderTextColor={theme.subtext}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                    <Ionicons 
                        name={showPassword ? "eye-off-outline" : "eye-outline"} 
                        size={rf(1.8)} 
                        color={theme.subtext} 
                    />
                </TouchableOpacity>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    centerContent: {
        justifyContent: 'center',
        alignItems: 'center',
        gap: rh(2),
    },
    loadingText: {
        fontSize: rf(1.6),
        fontWeight: '500',
    },
    header: {
        paddingTop: rh(5),
        paddingBottom: rh(3),
        paddingHorizontal: rw(4),
    },
    themeToggleContainer: {
        position: 'absolute',
        top: rh(5),
        right: rw(4),
        flexDirection: 'row',
        gap: rw(2),
        zIndex: 10,
    },
    themeToggleButton: {
        width: rw(9),
        height: rw(9),
        borderRadius: rw(4.5),
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerContent: { alignItems: 'center' },
    profileImageContainer: {
        position: 'relative',
        marginBottom: rh(1.5),
    },
    profileImagePlaceholder: {
        width: rw(24),
        height: rw(24),
        borderRadius: rw(12),
        borderWidth: 3,
        borderColor: '#FFFFFF',
        justifyContent: 'center',
        alignItems: 'center',
    },
    profileInitials: {
        fontSize: rf(3.5),
        fontWeight: '700',
    },
    profileName: {
        fontSize: rf(2.2),
        fontWeight: '700',
        marginBottom: rh(0.3),
    },
    profileRole: {
        fontSize: rf(1.5),
        marginBottom: rh(1.2),
    },
    departmentBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: rw(3.5),
        paddingVertical: rh(0.7),
        borderRadius: rw(4),
    },
    departmentText: {
        fontSize: rf(1.2),
        fontWeight: '600',
        marginLeft: rw(1.5),
    },
    statsContainer: {
        flexDirection: 'row',
        paddingHorizontal: rw(4),
        marginTop: -rh(2.5),
        marginBottom: rh(2),
        gap: rw(2.5),
    },
    statCard: {
        flex: 1,
        padding: rw(3),
        borderRadius: rw(2.5),
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    statIconContainer: {
        width: rw(11),
        height: rw(11),
        borderRadius: rw(5.5),
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: rh(0.8),
    },
    statValue: {
        fontSize: rf(2),
        fontWeight: '700',
        marginBottom: rh(0.2),
    },
    statLabel: {
        fontSize: rf(1.1),
        textAlign: 'center',
    },
    section: {
        marginHorizontal: rw(4),
        marginBottom: rh(1.8),
        padding: rw(3.5),
        borderRadius: rw(2.5),
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 2,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: rh(1.5),
    },
    sectionTitle: {
        fontSize: rf(1.7),
        fontWeight: '700',
    },
    editButton: { padding: rw(1.5) },
    infoContainer: { gap: rh(0.3) },
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: rh(1.3),
    },
    infoLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    infoLabel: {
        fontSize: rf(1.3),
        marginLeft: rw(2),
    },
    infoValue: {
        fontSize: rf(1.3),
        fontWeight: '600',
        flex: 1,
        textAlign: 'right',
        marginLeft: rw(2),
    },
    languageContainer: {
        paddingVertical: rh(1),
    },
    languageHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: rh(1.5),
    },
    languageLabel: {
        fontSize: rf(1.4),
        fontWeight: '600',
        marginLeft: rw(2),
    },
    languageOptions: {
        flexDirection: 'row',
        gap: rw(2),
    },
    languageButton: {
        flex: 1,
        paddingVertical: rh(1.2),
        borderRadius: rw(2),
        alignItems: 'center',
        borderWidth: 1,
    },
    languageButtonText: {
        fontSize: rf(1.3),
        fontWeight: '600',
    },
    menuContainer: { gap: rh(0.3) },
    menuItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: rh(1.3),
    },
    menuItemLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
    menuItemText: { fontSize: rf(1.4), fontWeight: '600', marginLeft: rw(2) },
    divider: { height: 1 },
    logoutContainer: {
        paddingHorizontal: rw(4),
        marginBottom: rh(2),
    },
    logoutButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: rh(1.6),
        borderRadius: rw(2.5),
        gap: rw(2),
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 2,
    },
    logoutButtonText: {
        fontSize: rf(1.5),
        fontWeight: '700',
        color: '#FF4444',
    },
    modalContainer: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        height: '80%',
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
    modalBody: {
        flex: 1,
        paddingHorizontal: rw(4),
        paddingTop: rh(2),
    },
    inputContainer: { marginBottom: rh(2) },
    inputLabel: {
        fontSize: rf(1.4),
        fontWeight: '600',
        marginBottom: rh(0.7),
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: rw(2),
        paddingHorizontal: rw(3),
        paddingVertical: rh(1.1),
    },
    inputIcon: { marginRight: rw(2) },
    input: {
        flex: 1,
        fontSize: rf(1.4),
    },
    saveButton: {
        paddingVertical: rh(1.6),
        borderRadius: rw(2),
        alignItems: 'center',
        marginTop: rh(1),
        marginBottom: rh(3),
    },
    saveButtonText: {
        fontSize: rf(1.5),
        fontWeight: '700',
        color: '#FFFFFF',
    },
});

export default HodProfileScreen;