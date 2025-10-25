//import libraries
import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useTheme } from '../../themes/ThemeContext';
import { rw, rh, rf } from '../../constants/responsive';
import { Ionicons } from '@expo/vector-icons';
import { resetPassword } from '../../services/auth';

// create a component
const NewPasswordScreen = ({ navigation, route }) => {
    const { theme } = useTheme();
    const { email, otp } = route.params || {};
    
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);

    // Password validation (backend requires min 6 characters)
    const isPasswordValid = newPassword.length >= 6;
    const passwordsMatch = newPassword === confirmPassword && confirmPassword !== '';

    // Reset Password
    const handleResetPassword = async () => {
        // Validation
        if (!newPassword || !confirmPassword) {
            Alert.alert('Error', 'Please fill all fields');
            return;
        }
        
        if (newPassword.length < 6) {
            Alert.alert('Error', 'Password must be at least 6 characters');
            return;
        }
        
        if (newPassword !== confirmPassword) {
            Alert.alert('Error', 'Passwords do not match');
            return;
        }

        setLoading(true);

        try {
            const response = await resetPassword(email, otp, newPassword, confirmPassword);
            
            // Success - navigate to login
            Alert.alert(
                'Success',
                response.data.message || 'Your password has been reset successfully!',
                [{ 
                    text: 'Login Now', 
                    onPress: () => {
                        // Navigate to login and reset the navigation stack
                        navigation.reset({
                            index: 0,
                            routes: [{ name: 'Login' }],
                        });
                    }
                }]
            );
        } catch (error) {
            console.error('Reset Password Error:', error);
            
            // Handle different error scenarios based on backend response
            if (error.response) {
                const status = error.response.status;
                const data = error.response.data;
                const message = data?.message || data?.error;
                
                if (status === 400) {
                    // Invalid or expired OTP
                    if (message?.includes('expired')) {
                        Alert.alert(
                            'OTP Expired', 
                            'Your OTP has expired. Please request a new one.',
                            [{ 
                                text: 'OK', 
                                onPress: () => navigation.navigate('ForgotPassword')
                            }]
                        );
                    } else {
                        Alert.alert('Error', message || 'Invalid OTP. Please try again.');
                    }
                } else if (status === 404) {
                    Alert.alert('Error', 'User not found');
                } else if (status === 422) {
                    // Validation errors
                    const errors = data?.errors;
                    if (errors) {
                        const errorMessages = Object.values(errors).flat().join('\n');
                        Alert.alert('Validation Error', errorMessages);
                    } else {
                        Alert.alert('Error', message || 'Please check your password');
                    }
                } else {
                    Alert.alert('Error', message || 'Failed to reset password');
                }
            } else if (error.request) {
                Alert.alert('Network Error', 'Please check your internet connection');
            } else {
                Alert.alert('Error', 'Something went wrong. Please try again');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            {/* Back Button */}
            <TouchableOpacity 
                style={styles.backButton}
                onPress={() => navigation.goBack()}
                activeOpacity={0.7}
                disabled={loading}
            >
                <Ionicons name="arrow-back" size={rf(2.8)} color={theme.text} />
            </TouchableOpacity>

            <ScrollView 
                style={styles.scrollView}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                <View style={[styles.card, { backgroundColor: theme.surface }]}>
                    {/* Success Icon */}
                    <View style={styles.iconContainer}>
                        <View style={[styles.iconCircle, { backgroundColor: '#4CAF50' + '20' }]}>
                            <Ionicons name="checkmark-circle" size={rf(6)} color="#4CAF50" />
                        </View>
                    </View>

                    {/* Title */}
                    <Text style={[styles.title, { color: theme.text }]}>
                        Create New Password
                    </Text>

                    {/* Description */}
                    <Text style={[styles.description, { color: theme.subtext }]}>
                        Your new password must be different from previously used passwords.
                    </Text>

                    {/* New Password Input */}
                    <View style={styles.inputContainer}>
                        <Text style={[styles.label, { color: theme.text }]}>
                            New Password
                        </Text>
                        <View style={styles.passwordInputWrapper}>
                            <TextInput
                                style={[styles.input, { 
                                    backgroundColor: theme.card, 
                                    color: theme.text,
                                    borderColor: theme.border 
                                }]}
                                placeholder="Enter new password"
                                placeholderTextColor={theme.subtext}
                                value={newPassword}
                                onChangeText={setNewPassword}
                                secureTextEntry={!showPassword}
                                autoCapitalize="none"
                                editable={!loading}
                            />
                            <TouchableOpacity 
                                style={styles.eyeIcon}
                                onPress={() => setShowPassword(!showPassword)}
                                activeOpacity={0.7}
                                disabled={loading}
                            >
                                <Ionicons 
                                    name={showPassword ? "eye-off-outline" : "eye-outline"} 
                                    size={rf(2.4)} 
                                    color={theme.subtext} 
                                />
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Confirm Password Input */}
                    <View style={styles.inputContainer}>
                        <Text style={[styles.label, { color: theme.text }]}>
                            Confirm Password
                        </Text>
                        <View style={styles.passwordInputWrapper}>
                            <TextInput
                                style={[styles.input, { 
                                    backgroundColor: theme.card, 
                                    color: theme.text,
                                    borderColor: confirmPassword && !passwordsMatch ? '#f44336' : theme.border 
                                }]}
                                placeholder="Re-enter new password"
                                placeholderTextColor={theme.subtext}
                                value={confirmPassword}
                                onChangeText={setConfirmPassword}
                                secureTextEntry={!showConfirmPassword}
                                autoCapitalize="none"
                                editable={!loading}
                            />
                            <TouchableOpacity 
                                style={styles.eyeIcon}
                                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                                activeOpacity={0.7}
                                disabled={loading}
                            >
                                <Ionicons 
                                    name={showConfirmPassword ? "eye-off-outline" : "eye-outline"} 
                                    size={rf(2.4)} 
                                    color={theme.subtext} 
                                />
                            </TouchableOpacity>
                        </View>
                        {confirmPassword && !passwordsMatch && (
                            <Text style={styles.errorText}>
                                Passwords do not match
                            </Text>
                        )}
                    </View>

                    {/* Password Requirements */}
                    <View style={styles.requirementsContainer}>
                        <Text style={[styles.requirementsTitle, { color: theme.text }]}>
                            Password must contain:
                        </Text>
                        <View style={styles.requirementRow}>
                            <Ionicons 
                                name={isPasswordValid ? "checkmark-circle" : "ellipse-outline"} 
                                size={rf(2)} 
                                color={isPasswordValid ? '#4CAF50' : theme.subtext} 
                            />
                            <Text style={[styles.requirementText, { 
                                color: isPasswordValid ? '#4CAF50' : theme.subtext 
                            }]}>
                                At least 6 characters
                            </Text>
                        </View>
                        <View style={styles.requirementRow}>
                            <Ionicons 
                                name={passwordsMatch ? "checkmark-circle" : "ellipse-outline"} 
                                size={rf(2)} 
                                color={passwordsMatch ? '#4CAF50' : theme.subtext} 
                            />
                            <Text style={[styles.requirementText, { 
                                color: passwordsMatch ? '#4CAF50' : theme.subtext 
                            }]}>
                                Passwords match
                            </Text>
                        </View>
                    </View>

                    {/* Reset Button */}
                    <TouchableOpacity 
                        style={[styles.resetButton, { 
                            backgroundColor: (isPasswordValid && passwordsMatch && !loading) ? theme.accent : theme.border 
                        }]}
                        onPress={handleResetPassword}
                        activeOpacity={0.8}
                        disabled={!(isPasswordValid && passwordsMatch) || loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#FFFFFF" size="small" />
                        ) : (
                            <Text style={styles.resetButtonText}>
                                Reset Password
                            </Text>
                        )}
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </View>
    );
};

// define your styles
const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingTop: rh(6),
        paddingHorizontal: rw(4),
    },
    backButton: {
        width: rw(10),
        height: rw(10),
        justifyContent: 'center',
        alignItems: 'flex-start',
        marginBottom: rh(1),
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: rh(4),
    },
    card: {
        borderRadius: rw(4),
        padding: rw(6),
    },
    iconContainer: {
        alignItems: 'center',
        marginBottom: rh(2),
    },
    iconCircle: {
        width: rw(24),
        height: rw(24),
        borderRadius: rw(12),
        justifyContent: 'center',
        alignItems: 'center',
    },
    title: {
        fontSize: rf(3),
        fontWeight: '700',
        marginBottom: rh(2),
        textAlign: 'center',
    },
    description: {
        fontSize: rf(1.6),
        lineHeight: rf(2.4),
        marginBottom: rh(3),
        textAlign: 'center',
    },
    inputContainer: {
        width: '100%',
        marginBottom: rh(2.5),
    },
    label: {
        fontSize: rf(1.7),
        fontWeight: '600',
        marginBottom: rh(1),
    },
    passwordInputWrapper: {
        position: 'relative',
    },
    input: {
        width: '100%',
        paddingVertical: rh(1.8),
        paddingHorizontal: rw(4),
        paddingRight: rw(12),
        borderRadius: rw(2.5),
        fontSize: rf(1.8),
        borderWidth: 1,
    },
    eyeIcon: {
        position: 'absolute',
        right: rw(4),
        top: '50%',
        transform: [{ translateY: -rf(1.2) }],
    },
    errorText: {
        color: '#f44336',
        fontSize: rf(1.4),
        marginTop: rh(0.5),
        marginLeft: rw(1),
    },
    requirementsContainer: {
        marginBottom: rh(3),
        paddingHorizontal: rw(2),
    },
    requirementsTitle: {
        fontSize: rf(1.6),
        fontWeight: '600',
        marginBottom: rh(1),
    },
    requirementRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: rh(0.8),
    },
    requirementText: {
        fontSize: rf(1.5),
        marginLeft: rw(2),
    },
    resetButton: {
        width: '100%',
        paddingVertical: rh(1.8),
        borderRadius: rw(2.5),
        alignItems: 'center',
        marginTop: rh(1),
    },
    resetButtonText: {
        color: '#FFFFFF',
        fontSize: rf(2),
        fontWeight: '600',
    },
});

//make this component available to the app
export default NewPasswordScreen;