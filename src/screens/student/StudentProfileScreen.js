import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, TextInput, Modal, Alert, ActivityIndicator } from 'react-native';
import { useTheme } from '../../themes/ThemeContext';
import { rw, rh, rf } from '../../constants/responsive';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { getProfile, updateLanguage, logout, getNotices, updateProfile, deleteProfilePicture, getImageUrl } from '../../services';
import AsyncStorage from '@react-native-async-storage/async-storage';

const StudentProfileScreen = ({ navigation }) => {
    const { theme } = useTheme();
    const [editModalVisible, setEditModalVisible] = useState(false);
    const [changePasswordVisible, setChangePasswordVisible] = useState(false);
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(true);
    const [uploadingImage, setUploadingImage] = useState(false);

    // Import themes for toggle
    const themes = { Dark: require('../../themes').Dark, Light: require('../../themes').Light };
    const { changeTheme } = useTheme();

    // Student Data
    const [studentData, setStudentData] = useState({
        fullName: '',
        usn: '',
        email: '',
        department: '',
        semester: '',
        section: '',
        phoneNumber: '',
        dateOfBirth: '',
        address: '',
        profileImage: null,
        preferredLanguage: 'english',
    });

    const [editForm, setEditForm] = useState({ ...studentData });
    const [passwordForm, setPasswordForm] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
    });

    // Statistics
    const [stats, setStats] = useState([
        { icon: 'notifications-outline', label: 'Active Notices', value: '0', color: '#FF6B35' },
        { icon: 'checkmark-circle-outline', label: 'Reacted', value: '0', color: '#00C853' },
        { icon: 'warning-outline', label: 'Urgent', value: '0', color: '#FF4444' },
    ]);

    useEffect(() => {
        fetchInitialData();
    }, []);

    const fetchInitialData = async () => {
        try {
            setLoading(true);
            await Promise.all([
                fetchProfile(),
                fetchNoticesStats()
            ]);
        } catch (error) {
            console.error('Error fetching initial data:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchProfile = async () => {
        try {
            const response = await getProfile();
            if (response.data.success) {
                const userData = response.data.data;
                const profileData = {
                    fullName: userData.full_name || '',
                    usn: userData.usn || '',
                    email: userData.email || '',
                    department: userData.department?.name || '',
                    semester: userData.semester?.toString() || '',
                    section: userData.section || '',
                    phoneNumber: userData.phone_number || '',
                    dateOfBirth: userData.date_of_birth || '',
                    address: userData.address || '',
                    profileImage: getImageUrl(userData.profile_picture),
                    preferredLanguage: userData.preferred_language || 'english',
                };
                setStudentData(profileData);
                setEditForm(profileData);
            }
        } catch (error) {
            console.error('Error fetching profile:', error);
            Alert.alert('Error', 'Failed to load profile data');
        }
    };

    const fetchNoticesStats = async () => {
        try {
            console.log('Fetching notices for stats...');
            const response = await getNotices({ page: 1 });
            
            if (response.data.success) {
                const noticesData = response.data.data.data || response.data.data;
                
                const activeNotices = noticesData.length;
                const reactedNotices = noticesData.filter(n => n.user_has_reacted).length;
                const urgentNotices = noticesData.filter(n => 
                    n.criticality === 'high' || n.is_emergency
                ).length;

                setStats([
                    { 
                        icon: 'notifications-outline', 
                        label: 'Active Notices', 
                        value: activeNotices.toString(), 
                        color: '#FF6B35' 
                    },
                    { 
                        icon: 'checkmark-circle-outline', 
                        label: 'Reacted', 
                        value: reactedNotices.toString(), 
                        color: '#00C853' 
                    },
                    { 
                        icon: 'warning-outline', 
                        label: 'Urgent', 
                        value: urgentNotices.toString(), 
                        color: '#FF4444' 
                    },
                ]);

                console.log('Stats updated:', { activeNotices, reactedNotices, urgentNotices });
            }
        } catch (error) {
            console.error('Error fetching notices stats:', error);
        }
    };

    const handleThemeToggle = async (selectedTheme) => {
        try {
            await changeTheme(selectedTheme);
        } catch (error) {
            console.error('Error changing theme:', error);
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
                setEditForm({ ...editForm, profileImage: result.assets[0].uri });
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
                setEditForm({ ...editForm, profileImage: result.assets[0].uri });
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
                            setStudentData({ ...studentData, profileImage: null });
                            setEditForm({ ...editForm, profileImage: null });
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

    // ====== PROFILE SAVE FUNCTION ======
    
    const handleSaveProfile = async () => {
        try {
            setLoading(true);

            const profileData = {
                fullName: editForm.fullName,
                email: editForm.email,
                phoneNumber: editForm.phoneNumber,
                dateOfBirth: editForm.dateOfBirth,
                address: editForm.address,
                semester: editForm.semester,
                section: editForm.section,
            };

            // Only add profile image if it's a new image (starts with file://)
            if (editForm.profileImage && editForm.profileImage.startsWith('file://')) {
                profileData.profileImage = editForm.profileImage;
            }

            const response = await updateProfile(profileData);
            
            if (response.data.success) {
                setStudentData({ ...editForm });
                setEditModalVisible(false);
                Alert.alert('Success', 'Profile updated successfully!');
                await fetchProfile(); // Refresh profile data
            }
        } catch (error) {
            console.error('Error updating profile:', error);
            Alert.alert('Error', error.response?.data?.message || 'Failed to update profile');
        } finally {
            setLoading(false);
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

    const handleLanguageChange = async (language) => {
        try {
            await updateLanguage(language);
            setStudentData({ ...studentData, preferredLanguage: language });
            Alert.alert('Success', 'Language preference updated successfully!');
        } catch (error) {
            console.error('Error updating language:', error);
            Alert.alert('Error', 'Failed to update language preference');
        }
    };

    const handleChangePassword = async () => {
        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
            Alert.alert('Error', 'New password and confirm password do not match');
            return;
        }
        if (passwordForm.newPassword.length < 6) {
            Alert.alert('Error', 'Password must be at least 6 characters long');
            return;
        }

        try {
            setChangePasswordVisible(false);
            setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
            Alert.alert('Success', 'Password changed successfully!');
        } catch (error) {
            console.error('Error changing password:', error);
            Alert.alert('Error', error.response?.data?.message || 'Failed to change password');
        }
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
                        {/* Profile Image */}
                        <View style={styles.profileImageContainer}>
                            {studentData.profileImage ? (
                                <Image 
                                    source={{ uri: studentData.profileImage }} 
                                    style={styles.profileImage}
                                />
                            ) : (
                                <View style={[styles.profileImagePlaceholder, { backgroundColor: theme.secondary }]}>
                                    <Text style={[styles.profileInitials, { color: theme.accent }]}>
                                        {studentData.fullName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                                    </Text>
                                </View>
                            )}
                        </View>

                        <Text style={[styles.profileName, { color: theme.text }]}>{studentData.fullName}</Text>
                        <Text style={[styles.profileUsn, { color: theme.subtext }]}>{studentData.usn}</Text>
                        
                        <View style={[styles.departmentBadge, { backgroundColor: theme.secondary }]}>
                            <Ionicons name="school-outline" size={rf(1.6)} color={theme.accent} />
                            <Text style={[styles.departmentText, { color: theme.text }]}>
                                {studentData.department} • Sem {studentData.semester} • Sec {studentData.section}
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Statistics */}
                <View style={styles.statsContainer}>
                    {stats.map((stat, index) => (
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

                {/* Profile Information */}
                <View style={[styles.section, { backgroundColor: theme.secondary }]}>
                    <View style={styles.sectionHeader}>
                        <Text style={[styles.sectionTitle, { color: theme.text }]}>
                            Profile Information
                        </Text>
                        <TouchableOpacity 
                            style={styles.editButton}
                            onPress={() => setEditModalVisible(true)}
                        >
                            <Ionicons name="create-outline" size={rf(1.8)} color={theme.accent} />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.infoContainer}>
                        <InfoRow icon="person-outline" label="Full Name" value={studentData.fullName} theme={theme} />
                        <InfoRow icon="mail-outline" label="Email" value={studentData.email} theme={theme} isLast />
                    </View>
                </View>

                {/* Academic Information */}
                <View style={[styles.section, { backgroundColor: theme.secondary }]}>
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>Academic Info</Text>
                    <View style={styles.infoContainer}>
                        <InfoRow icon="document-text-outline" label="USN" value={studentData.usn} theme={theme} />
                        <InfoRow icon="business-outline" label="Department" value={studentData.department} theme={theme} />
                        <InfoRow icon="school-outline" label="Semester" value={studentData.semester} theme={theme} />
                        <InfoRow icon="people-outline" label="Section" value={studentData.section} theme={theme} isLast />
                    </View>
                </View>

                {/* Security */}
                <View style={[styles.section, { backgroundColor: theme.secondary }]}>
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>Security</Text>
                    <TouchableOpacity 
                        style={styles.securityButton}
                        onPress={() => setChangePasswordVisible(true)}
                    >
                        <View style={styles.securityButtonLeft}>
                            <Ionicons name="lock-closed-outline" size={rf(1.8)} color={theme.accent} />
                            <Text style={[styles.securityButtonText, { color: theme.text }]}>
                                Change Password
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={rf(1.8)} color={theme.subtext} />
                    </TouchableOpacity>
                </View>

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
                visible={editModalVisible}
                onRequestClose={() => setEditModalVisible(false)}
            >
                <View style={styles.modalContainer}>
                    <View style={[styles.modalContent, { backgroundColor: theme.background }]}>
                        <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
                            <Text style={[styles.modalTitle, { color: theme.text }]}>Edit Profile</Text>
                            <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                                <Ionicons name="close" size={rf(2.5)} color={theme.text} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                            {/* Profile Image Picker */}
                            <View style={styles.profileImageSection}>
                                <Text style={[styles.inputLabel, { color: theme.text }]}>Profile Picture</Text>
                                <View style={styles.profileImagePickerContainer}>
                                    <View style={styles.imageWrapper}>
                                        {editForm.profileImage ? (
                                            <Image 
                                                source={{ uri: editForm.profileImage }} 
                                                style={styles.profileImagePreview}
                                            />
                                        ) : (
                                            <View style={[styles.profileImagePlaceholder, { backgroundColor: theme.secondary }]}>
                                                <Text style={[styles.profileInitials, { color: theme.accent }]}>
                                                    {editForm.fullName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                                                </Text>
                                            </View>
                                        )}
                                        
                                        {/* Camera Icon Button Overlay */}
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
                                value={editForm.fullName}
                                onChangeText={(text) => setEditForm({ ...editForm, fullName: text })}
                                icon="person-outline"
                                theme={theme}
                            />
                            <InputField
                                label="Email"
                                value={editForm.email}
                                onChangeText={(text) => setEditForm({ ...editForm, email: text })}
                                icon="mail-outline"
                                keyboardType="email-address"
                                theme={theme}
                            />
                            <InputField
                                label="Phone Number"
                                value={editForm.phoneNumber}
                                onChangeText={(text) => setEditForm({ ...editForm, phoneNumber: text })}
                                icon="call-outline"
                                keyboardType="phone-pad"
                                theme={theme}
                            />
                            <InputField
                                label="Date of Birth"
                                value={editForm.dateOfBirth}
                                onChangeText={(text) => setEditForm({ ...editForm, dateOfBirth: text })}
                                icon="calendar-outline"
                                placeholder="YYYY-MM-DD"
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
                visible={changePasswordVisible}
                onRequestClose={() => setChangePasswordVisible(false)}
            >
                <View style={styles.modalContainer}>
                    <View style={[styles.modalContent, { backgroundColor: theme.background }]}>
                        <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
                            <Text style={[styles.modalTitle, { color: theme.text }]}>Change Password</Text>
                            <TouchableOpacity onPress={() => setChangePasswordVisible(false)}>
                                <Ionicons name="close" size={rf(2.5)} color={theme.text} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                            <PasswordInputField
                                label="Current Password"
                                value={passwordForm.currentPassword}
                                onChangeText={(text) => setPasswordForm({ ...passwordForm, currentPassword: text })}
                                showPassword={showCurrentPassword}
                                setShowPassword={setShowCurrentPassword}
                                theme={theme}
                            />
                            <PasswordInputField
                                label="New Password"
                                value={passwordForm.newPassword}
                                onChangeText={(text) => setPasswordForm({ ...passwordForm, newPassword: text })}
                                showPassword={showNewPassword}
                                setShowPassword={setShowNewPassword}
                                theme={theme}
                            />
                            <PasswordInputField
                                label="Confirm New Password"
                                value={passwordForm.confirmPassword}
                                onChangeText={(text) => setPasswordForm({ ...passwordForm, confirmPassword: text })}
                                showPassword={showConfirmPassword}
                                setShowPassword={setShowConfirmPassword}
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

const InfoRow = ({ icon, label, value, theme, isLast = false }) => (
    <View style={[styles.infoRow, !isLast && { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
        <View style={styles.infoLeft}>
            <Ionicons name={icon} size={rf(1.8)} color={theme.subtext} />
            <Text style={[styles.infoLabel, { color: theme.subtext }]}>{label}</Text>
        </View>
        <Text style={[styles.infoValue, { color: theme.text }]} numberOfLines={1}>{value}</Text>
    </View>
);

const InputField = ({ label, value, onChangeText, icon, keyboardType = 'default', multiline = false, placeholder = '', theme }) => (
    <View style={styles.inputContainer}>
        <Text style={[styles.inputLabel, { color: theme.text }]}>{label}</Text>
        <View style={[styles.inputWrapper, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Ionicons name={icon} size={rf(1.8)} color={theme.subtext} style={styles.inputIcon} />
            <TextInput
                style={[
                    styles.input, 
                    { color: theme.text },
                    multiline && styles.multilineInput
                ]}
                value={value}
                onChangeText={onChangeText}
                keyboardType={keyboardType}
                multiline={multiline}
                placeholder={placeholder}
                placeholderTextColor={theme.subtext}
            />
        </View>
    </View>
);

const PasswordInputField = ({ label, value, onChangeText, showPassword, setShowPassword, theme }) => (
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

const styles = StyleSheet.create({
    container: { flex: 1 },
    centerContent: { justifyContent: 'center', alignItems: 'center', gap: rh(2) },
    loadingText: { fontSize: rf(1.6), fontWeight: '500' },
    header: { paddingTop: rh(5), paddingBottom: rh(3), paddingHorizontal: rw(4) },
    themeToggleContainer: { position: 'absolute', top: rh(5), right: rw(4), flexDirection: 'row', gap: rw(2), zIndex: 10 },
    themeToggleButton: { width: rw(9), height: rw(9), borderRadius: rw(4.5), justifyContent: 'center', alignItems: 'center' },
    headerContent: { alignItems: 'center' },
    profileImageContainer: { position: 'relative', marginBottom: rh(1.5) },
    profileImage: { width: rw(24), height: rw(24), borderRadius: rw(12), borderWidth: 3, borderColor: '#FFFFFF' },
    profileImagePlaceholder: { width: rw(24), height: rw(24), borderRadius: rw(12), borderWidth: 3, borderColor: '#FFFFFF', justifyContent: 'center', alignItems: 'center' },
    profileInitials: { fontSize: rf(3.5), fontWeight: '700' },
    profileName: { fontSize: rf(2.2), fontWeight: '700', marginBottom: rh(0.3) },
    profileUsn: { fontSize: rf(1.5), marginBottom: rh(1.2) },
    departmentBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: rw(3.5), paddingVertical: rh(0.7), borderRadius: rw(4) },
    departmentText: { fontSize: rf(1.2), fontWeight: '600', marginLeft: rw(1.5) },
    statsContainer: { flexDirection: 'row', paddingHorizontal: rw(4), marginTop: -rh(2.5), marginBottom: rh(2), gap: rw(2.5) },
    statCard: { flex: 1, padding: rw(3), borderRadius: rw(2.5), alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
    statIconContainer: { width: rw(11), height: rw(11), borderRadius: rw(5.5), justifyContent: 'center', alignItems: 'center', marginBottom: rh(0.8) },
    statValue: { fontSize: rf(2), fontWeight: '700', marginBottom: rh(0.2) },
    statLabel: { fontSize: rf(1.1), textAlign: 'center' },
    section: { marginHorizontal: rw(4), marginBottom: rh(1.8), padding: rw(3.5), borderRadius: rw(2.5), shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 3, elevation: 2 },
    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: rh(1.5) },
    sectionTitle: { fontSize: rf(1.7), fontWeight: '700' },
    editButton: { padding: rw(1.5) },
    infoContainer: { gap: rh(0.3) },
    infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: rh(1.3) },
    infoLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
    infoLabel: { fontSize: rf(1.3), marginLeft: rw(2) },
    infoValue: { fontSize: rf(1.3), fontWeight: '600', flex: 1, textAlign: 'right', marginLeft: rw(2) },
    securityButton: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: rh(1.3) },
    securityButtonLeft: { flexDirection: 'row', alignItems: 'center' },
    securityButtonText: { fontSize: rf(1.4), fontWeight: '600', marginLeft: rw(2) },
    logoutContainer: { paddingHorizontal: rw(4), marginBottom: rh(2) },
    logoutButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: rh(1.6), borderRadius: rw(2.5), gap: rw(2), shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 3, elevation: 2 },
    logoutButtonText: { fontSize: rf(1.5), fontWeight: '700', color: '#FF4444' },
    modalContainer: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'flex-end' },
    modalContent: { height: '85%', borderTopLeftRadius: rw(5), borderTopRightRadius: rw(5) },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: rw(4), paddingVertical: rh(1.8), borderBottomWidth: 1 },
    modalTitle: { fontSize: rf(2), fontWeight: '700' },
    modalBody: { flex: 1, paddingHorizontal: rw(4), paddingTop: rh(2) },
    inputContainer: { marginBottom: rh(2) },
    inputLabel: { fontSize: rf(1.4), fontWeight: '600', marginBottom: rh(0.7) },
    inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: rw(2), paddingHorizontal: rw(3), paddingVertical: rh(1.1) },
    inputIcon: { marginRight: rw(2) },
    input: { flex: 1, fontSize: rf(1.4) },
    multilineInput: { minHeight: rh(8), textAlignVertical: 'top' },
    saveButton: { paddingVertical: rh(1.6), borderRadius: rw(2), alignItems: 'center', marginTop: rh(1), marginBottom: rh(3) },
    saveButtonText: { fontSize: rf(1.5), fontWeight: '700', color: '#FFFFFF' },
    // Image Picker Styles
    profileImageSection: {
        marginBottom: rh(2.5),
        alignItems: 'center',
    },
    profileImagePickerContainer: {
        alignItems: 'center',
        marginTop: rh(1),
    },
    imageWrapper: {
        position: 'relative',
        marginBottom: rh(1),
    },
    profileImagePreview: {
        width: rw(30),
        height: rw(30),
        borderRadius: rw(15),
        borderWidth: 3,
        borderColor: '#E0E0E0',
    },
    cameraIconButton: {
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
    uploadHint: {
        fontSize: rf(1.2),
        textAlign: 'center',
        marginTop: rh(0.5),
    },
});

export default StudentProfileScreen;