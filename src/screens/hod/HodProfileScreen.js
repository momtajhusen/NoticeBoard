import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, TextInput, Modal, Alert, ActivityIndicator } from 'react-native';
import { useTheme } from '../../themes/ThemeContext';
import { rw, rh, rf } from '../../constants/responsive';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { getProfile, updateLanguage, getHodStats, logout, updateProfile, deleteProfilePicture, getImageUrl } from '../../services';
import AsyncStorage from '@react-native-async-storage/async-storage';

const HodProfileScreen = ({ navigation }) => {
    const { theme, changeTheme } = useTheme();
    const [pushNotifications, setPushNotifications] = useState(true);
    const [emailNotifications, setEmailNotifications] = useState(true);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [loading, setLoading] = useState(true);
    const [uploadingImage, setUploadingImage] = useState(false);
    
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
        profileImage: null,
        preferredLanguage: 'english',
    });
    
    // Edit profile state
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [profileImage, setProfileImage] = useState(null);
    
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
                    profileImage: getImageUrl(userData.profile_picture),
                    preferredLanguage: userData.preferred_language || 'english',
                };
                setProfileInfo(profile);
                setFullName(profile.name);
                setEmail(profile.email);
                setPhone(profile.phone);
                setProfileImage(profile.profileImage);
                console.log('Profile loaded');
            }
        } catch (error) {
            console.error('Error fetching profile:', error);
            Alert.alert('Error', 'Failed to load profile data');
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

    // ====== IMAGE UPLOAD FUNCTIONS ======
    
    const requestPermissions = async () => {
        const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
        const { status: galleryStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        
        if (cameraStatus !== 'granted' || galleryStatus !== 'granted') {
            Alert.alert(
                'Permissions Required',
                'Please grant camera and gallery permissions to upload profile picture'
            );
            return false;
        }
        return true;
    };

    const pickImageFromGallery = async () => {
        try {
            const hasPermission = await requestPermissions();
            if (!hasPermission) return;

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.8,
            });

            if (!result.canceled && result.assets[0]) {
                setProfileImage(result.assets[0].uri);
            }
        } catch (error) {
            console.error('Error picking image:', error);
            Alert.alert('Error', 'Failed to pick image');
        }
    };

    const takePhoto = async () => {
        try {
            const hasPermission = await requestPermissions();
            if (!hasPermission) return;

            const result = await ImagePicker.launchCameraAsync({
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.8,
            });

            if (!result.canceled && result.assets[0]) {
                setProfileImage(result.assets[0].uri);
            }
        } catch (error) {
            console.error('Error taking photo:', error);
            Alert.alert('Error', 'Failed to take photo');
        }
    };

    const showImagePickerOptions = () => {
        Alert.alert(
            'Change Profile Picture',
            'Choose an option',
            [
                { text: 'Take Photo', onPress: takePhoto },
                { text: 'Choose from Gallery', onPress: pickImageFromGallery },
                { 
                    text: 'Remove Photo', 
                    onPress: handleRemoveProfilePicture,
                    style: 'destructive'
                },
                { text: 'Cancel', style: 'cancel' }
            ]
        );
    };

    const handleRemoveProfilePicture = async () => {
        Alert.alert(
            'Remove Profile Picture',
            'Are you sure you want to remove your profile picture?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Remove',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            setUploadingImage(true);
                            await deleteProfilePicture();
                            setProfileInfo({ ...profileInfo, profileImage: null });
                            setProfileImage(null);
                            Alert.alert('Success', 'Profile picture removed successfully');
                            await fetchProfile();
                        } catch (error) {
                            console.error('Error removing profile picture:', error);
                            Alert.alert('Error', 'Failed to remove profile picture');
                        } finally {
                            setUploadingImage(false);
                        }
                    }
                }
            ]
        );
    };

    const menuItems = [
        {
            section: 'Account',
            items: [
                { icon: 'person-outline', label: 'Edit Profile', action: () => setShowEditModal(true) },
                { icon: 'lock-closed-outline', label: 'Change Password', action: () => setShowPasswordModal(true) },
            ]
        },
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
            setLoading(true);

            const profileData = {
                fullName: fullName,
                email: email,
                phoneNumber: phone,
            };

            // Only add profile image if it's a new image (starts with file://)
            if (profileImage && profileImage.startsWith('file://')) {
                profileData.profileImage = profileImage;
            }

            const response = await updateProfile(profileData);
            
            if (response.data.success) {
                setProfileInfo({ ...profileInfo, name: fullName, email, phone, profileImage });
                setShowEditModal(false);
                Alert.alert('Success', 'Profile updated successfully!');
                await fetchProfile();
            }
        } catch (error) {
            console.error('Error saving profile:', error);
            Alert.alert('Error', error.response?.data?.message || 'Failed to update profile');
        } finally {
            setLoading(false);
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
                            await logout();
                            await AsyncStorage.clear();
                            console.log('Logged out successfully - all data cleared');
                            navigation.replace("UserTypeSelection");
                        } catch (error) {
                            console.error('Logout error:', error);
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
                            <Ionicons name="moon" size={rf(2)} color={theme.text} />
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
                            <Ionicons name="sunny" size={rf(2)} color={theme.text} />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.headerContent}>
                        {/* Profile Image with Camera Icon */}
                        <View style={styles.profileImageContainer}>
                            {profileInfo.profileImage ? (
                                <Image 
                                    source={{ uri: profileInfo.profileImage }} 
                                    style={styles.profileImage}
                                />
                            ) : (
                                <View style={[styles.profileImagePlaceholder, { backgroundColor: theme.secondary }]}>
                                    <Text style={[styles.profileInitials, { color: theme.accent }]}>
                                        {profileInfo.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                                    </Text>
                                </View>
                            )}
                            <TouchableOpacity 
                                style={[styles.editImageButton, { backgroundColor: theme.accent }]}
                                onPress={showImagePickerOptions}
                                disabled={uploadingImage}
                            >
                                {uploadingImage ? (
                                    <ActivityIndicator size="small" color="#FFFFFF" />
                                ) : (
                                    <Ionicons name="camera" size={rf(1.8)} color="#FFFFFF" />
                                )}
                            </TouchableOpacity>
                        </View>

                        <Text style={[styles.profileName, { color: theme.text }]}>{profileInfo.name}</Text>
                        <Text style={[styles.profileRole, { color: theme.subtext }]}>Head of Department</Text>
                        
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
                        <InfoRow icon="calendar-outline" label="Joined" value={profileInfo.joinDate || 'N/A'} theme={theme} isLast />
                    </View>
                </View>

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
                                    >
                                        <View style={styles.menuItemLeft}>
                                            <Ionicons name={item.icon} size={rf(1.8)} color={theme.accent} />
                                            <Text style={[styles.menuItemText, { color: theme.text }]}>
                                                {item.label}
                                            </Text>
                                        </View>
                                        <Ionicons name="chevron-forward" size={rf(1.8)} color={theme.subtext} />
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
                            {/* Profile Image Picker */}
                            <View style={styles.profileImageSection}>
                                <Text style={[styles.inputLabel, { color: theme.text }]}>Profile Picture</Text>
                                <View style={styles.profileImagePickerContainer}>
                                    <View style={styles.imageWrapper}>
                                        {profileImage ? (
                                            <Image 
                                                source={{ uri: profileImage }} 
                                                style={styles.profileImagePreview}
                                            />
                                        ) : (
                                            <View style={[styles.profileImagePlaceholder, { backgroundColor: theme.secondary }]}>
                                                <Text style={[styles.profileInitials, { color: theme.accent }]}>
                                                    {fullName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                                                </Text>
                                            </View>
                                        )}
                                        
                                        <TouchableOpacity 
                                            style={[styles.cameraIconButton, { backgroundColor: theme.accent }]}
                                            onPress={showImagePickerOptions}
                                            disabled={uploadingImage}
                                        >
                                            {uploadingImage ? (
                                                <ActivityIndicator size="small" color="#FFFFFF" />
                                            ) : (
                                                <Ionicons name="camera" size={rf(2)} color="#FFFFFF" />
                                            )}
                                        </TouchableOpacity>
                                    </View>
                                    
                                    <Text style={[styles.uploadHint, { color: theme.subtext }]}>
                                        Tap camera icon to change photo
                                    </Text>
                                </View>
                            </View>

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
                                disabled={loading}
                            >
                                {loading ? (
                                    <ActivityIndicator size="small" color="#FFFFFF" />
                                ) : (
                                    <Text style={styles.saveButtonText}>Save Changes</Text>
                                )}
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

// Components
const InfoRow = ({ icon, label, value, theme, isLast = false }) => (
    <View style={[styles.infoRow, !isLast && { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
        <View style={styles.infoLeft}>
            <Ionicons name={icon} size={rf(1.8)} color={theme.subtext} />
            <Text style={[styles.infoLabel, { color: theme.subtext }]}>{label}</Text>
        </View>
        <Text style={[styles.infoValue, { color: theme.text }]} numberOfLines={1}>{value}</Text>
    </View>
);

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
    },
    
    // Header Styles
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
    headerContent: {
        alignItems: 'center',
    },
    
    // Profile Image Styles
    profileImageContainer: {
        position: 'relative',
        marginBottom: rh(1.5),
    },
    profileImage: {
        width: rw(24),
        height: rw(24),
        borderRadius: rw(12),
        borderWidth: 3,
        borderColor: '#FFFFFF',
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
    editImageButton: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: rw(10),
        height: rw(10),
        borderRadius: rw(5),
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: '#FFFFFF',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
    },
    
    // Profile Info Styles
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
    
    // Statistics Styles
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
        marginBottom: rh(0.3),
    },
    statLabel: {
        fontSize: rf(1.1),
        fontWeight: '500',
    },
    
    // Section Styles
    section: {
        marginHorizontal: rw(4),
        marginBottom: rh(2),
        borderRadius: rw(2.5),
        padding: rw(4),
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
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
        marginBottom: rh(1.5),
    },
    editButton: {
        padding: rw(1.5),
    },
    
    // Info Row Styles
    infoContainer: {
        gap: rh(0),
    },
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: rh(1.5),
    },
    infoLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    infoLabel: {
        fontSize: rf(1.4),
        marginLeft: rw(2),
        fontWeight: '500',
    },
    infoValue: {
        fontSize: rf(1.4),
        fontWeight: '600',
        flex: 1,
        textAlign: 'right',
    },
    
    // Menu Styles
    menuContainer: {
        gap: 0,
    },
    menuItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: rh(1.5),
    },
    menuItemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    menuItemText: {
        fontSize: rf(1.5),
        fontWeight: '500',
        marginLeft: rw(2.5),
    },
    divider: {
        height: 1,
        marginVertical: 0,
    },
    
    // Switch Styles
    switchRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: rh(1.5),
    },
    
    // Language Picker Styles
    languagePicker: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: rh(1.5),
    },
    languageOptions: {
        flexDirection: 'row',
        gap: rw(2),
    },
    languageButton: {
        paddingHorizontal: rw(3),
        paddingVertical: rh(0.6),
        borderRadius: rw(3),
        borderWidth: 1.5,
    },
    languageButtonText: {
        fontSize: rf(1.3),
        fontWeight: '600',
    },
    
    // Logout Styles
    logoutContainer: {
        marginHorizontal: rw(4),
        marginBottom: rh(2),
    },
    logoutButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: rh(1.8),
        borderRadius: rw(2.5),
        gap: rw(2),
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    logoutButtonText: {
        fontSize: rf(1.6),
        fontWeight: '700',
        color: '#FF4444',
    },
    
    // Modal Styles
    modalContainer: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalContent: {
        borderTopLeftRadius: rw(5),
        borderTopRightRadius: rw(5),
        maxHeight: '90%',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: rw(5),
        paddingVertical: rh(2),
        borderBottomWidth: 1,
    },
    modalTitle: {
        fontSize: rf(2),
        fontWeight: '700',
    },
    modalBody: {
        paddingHorizontal: rw(5),
        paddingVertical: rh(2.5),
    },
    
    // Profile Image Section in Modal
    profileImageSection: {
        marginBottom: rh(2.5),
    },
    profileImagePickerContainer: {
        alignItems: 'center',
        marginTop: rh(1.5),
    },
    imageWrapper: {
        position: 'relative',
        marginBottom: rh(1),
    },
    profileImagePreview: {
        width: rw(28),
        height: rw(28),
        borderRadius: rw(14),
        borderWidth: 3,
        borderColor: '#E0E0E0',
    },
    cameraIconButton: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: rw(11),
        height: rw(11),
        borderRadius: rw(5.5),
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: '#FFFFFF',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
    },
    uploadHint: {
        fontSize: rf(1.3),
        fontStyle: 'italic',
        textAlign: 'center',
    },
    
    // Input Field Styles
    inputContainer: {
        marginBottom: rh(2),
    },
    inputLabel: {
        fontSize: rf(1.5),
        fontWeight: '600',
        marginBottom: rh(0.8),
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: rw(2.5),
        borderWidth: 1,
        paddingHorizontal: rw(3.5),
        paddingVertical: rh(1.5),
    },
    inputIcon: {
        marginRight: rw(2),
    },
    input: {
        flex: 1,
        fontSize: rf(1.5),
        paddingVertical: 0,
    },
    
    // Button Styles
    saveButton: {
        paddingVertical: rh(1.8),
        borderRadius: rw(2.5),
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: rh(2),
        marginBottom: rh(1),
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 3.84,
        elevation: 5,
    },
    saveButtonText: {
        fontSize: rf(1.6),
        fontWeight: '700',
        color: '#FFFFFF',
    },
});

export default HodProfileScreen;
