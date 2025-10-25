//import libraries
import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { useTheme } from '../../themes/ThemeContext';
import { rw, rh, rf } from '../../constants/responsive';
import { Ionicons } from '@expo/vector-icons';
import { forgotPassword } from '../../services/auth';

// create a component
const ForgotPasswordScreen = ({ navigation }) => {
    const { theme } = useTheme();
    const [identifier, setIdentifier] = useState(''); // Email or USN
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    const validateEmail = (email) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    };

    const validateUSN = (usn) => {
        return usn.trim().length >= 5;
    };

    // Helper function to mask email
    const maskEmail = (email) => {
        if (!email) return '';
        const [username, domain] = email.split('@');
        if (username.length <= 2) {
            return `${username[0]}***@${domain}`;
        }
        const visibleChars = Math.max(2, Math.floor(username.length * 0.3));
        const maskedPart = '*'.repeat(username.length - visibleChars);
        return `${username.substring(0, visibleChars)}${maskedPart}@${domain}`;
    };

    const handleResetPassword = async () => {
        // Clear previous errors
        setErrorMessage('');

        // Validation
        if (!identifier.trim()) {
            setErrorMessage('Please enter your Email or USN');
            return;
        }

        const trimmedIdentifier = identifier.trim();
        const isEmail = validateEmail(trimmedIdentifier);
        const isUSN = validateUSN(trimmedIdentifier);

        if (!isEmail && !isUSN) {
            setErrorMessage('Please enter a valid Email or USN');
            return;
        }

        setLoading(true);

        try {
            // Send email or USN to backend
            const response = await forgotPassword(trimmedIdentifier.toLowerCase());
            
            console.log('✅ Full Success Response:', JSON.stringify(response, null, 2));
            console.log('Response Data:', response.data);
            console.log('Response Data Data:', response.data?.data);
            
            // Get the email from response (backend will return the user's email)
            // Check multiple possible locations
            const userEmail = response.data?.data?.email || response.data?.email || response.email || trimmedIdentifier;
            
            console.log('📧 User Email:', userEmail);
            console.log('🔤 Trimmed Identifier:', trimmedIdentifier);
            
            const maskedEmail = maskEmail(userEmail);
            
            // Show success message with email info
            if (isUSN) {
                // If user entered USN, show which email received OTP
                Alert.alert(
                    '✅ OTP Sent Successfully',
                    `Verification code has been sent to your registered email:\n\n${maskedEmail}\n\nPlease check your email inbox.`,
                    [{ 
                        text: 'OK',
                        onPress: () => {
                            // Navigate to OTP verification
                            navigation.navigate('OtpVerification', { 
                                email: userEmail,
                                identifier: trimmedIdentifier,
                                maskedEmail: maskedEmail
                            });
                        }
                    }]
                );
            } else {
                // If user entered email, directly navigate
                navigation.navigate('OtpVerification', { 
                    email: userEmail,
                    identifier: trimmedIdentifier,
                    maskedEmail: maskedEmail
                });
            }
        } catch (error) {
            console.error('Forgot Password Error:', error);
            
            // Handle different error scenarios
            if (error.response) {
                const status = error.response.status;
                const data = error.response.data;
                const message = data?.message || data?.error;
                
                if (status === 404) {
                    setErrorMessage('No account found with this Email/USN');
                } else if (status === 429) {
                    setErrorMessage('Too many attempts. Please try again later');
                } else if (status === 422) {
                    // Validation errors
                    const errors = data?.errors;
                    if (errors) {
                        const errorMessages = Object.values(errors).flat();
                        setErrorMessage(errorMessages[0] || 'Invalid Email/USN format');
                    } else {
                        setErrorMessage(message || 'Please enter a valid Email or USN');
                    }
                } else if (status === 500) {
                    setErrorMessage('Failed to send OTP. Please try again');
                } else {
                    setErrorMessage(message || 'Failed to send OTP. Please try again');
                }
            } else if (error.request) {
                setErrorMessage('Network error. Please check your connection');
            } else {
                setErrorMessage('Something went wrong. Please try again');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleBackToLogin = () => {
        navigation.goBack();
    };

    const handleIdentifierChange = (text) => {
        setIdentifier(text);
        // Clear error when user starts typing
        if (errorMessage) {
            setErrorMessage('');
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
                    {/* Title */}
                    <Text style={[styles.title, { color: theme.text }]}>
                        Forgot Password
                    </Text>

                    {/* Description */}
                    <Text style={[styles.description, { color: theme.subtext }]}>
                        Enter your college Email or USN and we'll send you a verification code to reset your password.
                    </Text>

                    {/* Email/USN Input */}
                    <View style={styles.inputContainer}>
                        <View style={[styles.inputWrapper, { 
                            backgroundColor: theme.card,
                            borderColor: errorMessage ? '#f44336' : theme.border,
                            borderWidth: errorMessage ? 2 : 1,
                        }]}>
                            <Ionicons 
                                name={validateEmail(identifier) ? "mail-outline" : "person-outline"} 
                                size={rf(2)} 
                                color={theme.subtext} 
                                style={styles.inputIcon}
                            />
                            <TextInput
                                style={[styles.input, { color: theme.text }]}
                                placeholder="Email or USN"
                                placeholderTextColor={theme.subtext}
                                value={identifier}
                                onChangeText={handleIdentifierChange}
                                autoCapitalize="none"
                                editable={!loading}
                            />
                        </View>
                        
                        {/* Hint Text */}
                        <View style={styles.hintContainer}>
                            <Ionicons name="information-circle" size={rf(1.6)} color={theme.accent} />
                            <Text style={[styles.hintText, { color: theme.subtext }]}>
                                Students can use USN or Email
                            </Text>
                        </View>
                        
                        {/* Error Message */}
                        {errorMessage ? (
                            <View style={styles.errorContainer}>
                                <Ionicons name="alert-circle" size={rf(1.6)} color="#f44336" />
                                <Text style={styles.errorText}>{errorMessage}</Text>
                            </View>
                        ) : null}
                    </View>

                    {/* Reset Password Button */}
                    <TouchableOpacity 
                        style={[styles.resetButton, { 
                            backgroundColor: loading ? theme.border : theme.accent 
                        }]}
                        onPress={handleResetPassword}
                        activeOpacity={0.8}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#FFFFFF" size="small" />
                        ) : (
                            <>
                                <Ionicons name="mail-outline" size={rf(2.2)} color="#FFFFFF" style={{ marginRight: rw(2) }} />
                                <Text style={styles.resetButtonText}>
                                    Send Verification Code
                                </Text>
                            </>
                        )}
                    </TouchableOpacity>

                    {/* Back to Login Link */}
                    <View style={styles.loginContainer}>
                        <Text style={[styles.loginText, { color: theme.subtext }]}>
                            Remember your password?{' '}
                        </Text>
                        <TouchableOpacity 
                            onPress={handleBackToLogin} 
                            activeOpacity={0.7}
                            disabled={loading}
                        >
                            <Text style={[styles.loginLink, { color: theme.accent }]}>
                                Login
                            </Text>
                        </TouchableOpacity>
                    </View>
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
    title: {
        fontSize: rf(3),
        fontWeight: '700',
        marginBottom: rh(2),
    },
    description: {
        fontSize: rf(1.6),
        lineHeight: rf(2.4),
        marginBottom: rh(3),
    },
    inputContainer: {
        width: '100%',
        marginBottom: rh(2),
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: rw(4),
        borderRadius: rw(2.5),
        width: '100%',
    },
    inputIcon: {
        marginRight: rw(3),
    },
    input: {
        flex: 1,
        paddingVertical: rh(1.8),
        fontSize: rf(1.8),
    },
    hintContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: rh(0.8),
        paddingHorizontal: rw(1),
    },
    hintText: {
        fontSize: rf(1.3),
        marginLeft: rw(1),
        fontStyle: 'italic',
    },
    errorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: rh(1),
        paddingHorizontal: rw(1),
    },
    errorText: {
        color: '#f44336',
        fontSize: rf(1.4),
        marginLeft: rw(1.5),
        flex: 1,
    },
    resetButton: {
        flexDirection: 'row',
        width: '100%',
        paddingVertical: rh(1.8),
        borderRadius: rw(2.5),
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: rh(2),
        marginBottom: rh(3),
    },
    resetButtonText: {
        color: '#FFFFFF',
        fontSize: rf(2),
        fontWeight: '600',
    },
    loginContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
    },
    loginText: {
        fontSize: rf(1.6),
        fontWeight: '400',
    },
    loginLink: {
        fontSize: rf(1.6),
        fontWeight: '600',
    },
});

//make this component available to the app
export default ForgotPasswordScreen;