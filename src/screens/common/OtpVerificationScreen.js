//import libraries
import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useTheme } from '../../themes/ThemeContext';
import { rw, rh, rf } from '../../constants/responsive';
import { Ionicons } from '@expo/vector-icons';
import { verifyOtp, resendOtp } from '../../services/auth';

// create a component
const OtpVerificationScreen = ({ navigation, route }) => {
    const { theme } = useTheme();
    const { email } = route.params || {};
    
    const [otp, setOtp] = useState(['', '', '', '', '', '']);
    const [timer, setTimer] = useState(60);
    const [canResend, setCanResend] = useState(false);
    const [loading, setLoading] = useState(false);
    const [resending, setResending] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    
    const otpInputs = useRef([]);

    // Timer Effect
    useEffect(() => {
        if (timer > 0) {
            const interval = setInterval(() => {
                setTimer(prev => prev - 1);
            }, 1000);
            return () => clearInterval(interval);
        } else {
            setCanResend(true);
        }
    }, [timer]);

    // Handle OTP Input
    const handleOtpChange = (text, index) => {
        // Clear error when user starts typing
        if (errorMessage) {
            setErrorMessage('');
        }

        if (text.length <= 1 && /^\d*$/.test(text)) {
            const newOtp = [...otp];
            newOtp[index] = text;
            setOtp(newOtp);

            // Auto focus next input
            if (text && index < 5) {
                otpInputs.current[index + 1]?.focus();
            }
        }
    };

    // Handle OTP Backspace
    const handleOtpKeyPress = (e, index) => {
        if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
            otpInputs.current[index - 1]?.focus();
        }
    };

    // Verify OTP
    const handleVerifyOtp = async () => {
        const otpCode = otp.join('');
        
        if (otpCode.length !== 6) {
            setErrorMessage('Please enter complete 6-digit OTP');
            return;
        }
        
        setLoading(true);
        setErrorMessage('');

        try {
            const response = await verifyOtp(email, otpCode);
            
            // Success - navigate to new password screen directly (no alert)
            navigation.navigate('NewPassword', { 
                email: email, 
                otp: otpCode 
            });
        } catch (error) {
            console.error('OTP Verification Error:', error);
            
            // Handle different error scenarios
            if (error.response) {
                const status = error.response.status;
                const data = error.response.data;
                const message = data?.message || data?.error;
                
                if (status === 400) {
                    if (message?.toLowerCase().includes('expired')) {
                        setErrorMessage('OTP has expired. Please request a new one');
                        setCanResend(true);
                        setTimer(0);
                    } else {
                        setErrorMessage('Invalid OTP. Please check and try again');
                    }
                    // Clear OTP inputs for retry
                    setOtp(['', '', '', '', '', '']);
                    otpInputs.current[0]?.focus();
                } else if (status === 422) {
                    // Validation errors
                    const errors = data?.errors;
                    if (errors) {
                        const errorMessages = Object.values(errors).flat();
                        setErrorMessage(errorMessages[0] || 'Validation error');
                    } else {
                        setErrorMessage(message || 'Invalid OTP format');
                    }
                } else {
                    setErrorMessage(message || 'OTP verification failed. Please try again');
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

    // Resend OTP
    const handleResendOtp = async () => {
        if (!canResend || resending) return;

        setResending(true);
        setErrorMessage('');

        try {
            const response = await resendOtp(email);
            
            // Reset states
            setTimer(60);
            setCanResend(false);
            setOtp(['', '', '', '', '', '']);
            otpInputs.current[0]?.focus();
            
            // Show success message briefly
            Alert.alert(
                'Success', 
                response.data.message || 'OTP has been resent to your email'
            );
        } catch (error) {
            console.error('Resend OTP Error:', error);
            
            // Handle different error scenarios
            if (error.response) {
                const status = error.response.status;
                const data = error.response.data;
                const message = data?.message || data?.error;
                
                if (status === 429) {
                    setErrorMessage('Too many attempts. Please try again later');
                } else if (status === 404) {
                    setErrorMessage('Account not found');
                } else if (status === 500) {
                    setErrorMessage('Failed to send OTP. Please try again');
                } else {
                    setErrorMessage(message || 'Failed to resend OTP');
                }
            } else if (error.request) {
                setErrorMessage('Network error. Please check your connection');
            } else {
                setErrorMessage('Something went wrong. Please try again');
            }
        } finally {
            setResending(false);
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            {/* Back Button */}
            <TouchableOpacity 
                style={styles.backButton}
                onPress={() => navigation.goBack()}
                activeOpacity={0.7}
                disabled={loading || resending}
            >
                <Ionicons name="arrow-back" size={rf(2.8)} color={theme.text} />
            </TouchableOpacity>

            <ScrollView 
                style={styles.scrollView}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                <View style={[styles.card, { backgroundColor: theme.surface }]}>
                    {/* Icon */}
                    <View style={styles.iconContainer}>
                        <View style={[styles.iconCircle, { backgroundColor: theme.accent + '20' }]}>
                            <Ionicons name="mail-outline" size={rf(4)} color={theme.accent} />
                        </View>
                    </View>

                    {/* Title */}
                    <Text style={[styles.title, { color: theme.text }]}>
                        Verify OTP
                    </Text>

                    {/* Description */}
                    <Text style={[styles.description, { color: theme.subtext }]}>
                        We've sent a 6-digit verification code to
                    </Text>
                    <Text style={[styles.email, { color: theme.text }]}>
                        {email}
                    </Text>

                    {/* OTP Input Boxes */}
                    <View style={styles.otpContainer}>
                        {otp.map((digit, index) => (
                            <TextInput
                                key={index}
                                ref={ref => otpInputs.current[index] = ref}
                                style={[styles.otpInput, { 
                                    backgroundColor: theme.card,
                                    color: theme.text,
                                    borderColor: errorMessage 
                                        ? '#f44336' 
                                        : digit 
                                        ? theme.accent 
                                        : theme.border,
                                    borderWidth: errorMessage ? 2 : digit ? 2 : 1,
                                }]}
                                value={digit}
                                onChangeText={text => handleOtpChange(text, index)}
                                onKeyPress={e => handleOtpKeyPress(e, index)}
                                keyboardType="number-pad"
                                maxLength={1}
                                selectTextOnFocus
                                editable={!loading && !resending}
                            />
                        ))}
                    </View>

                    {/* Error Message */}
                    {errorMessage ? (
                        <View style={styles.errorContainer}>
                            <Ionicons name="alert-circle" size={rf(1.8)} color="#f44336" />
                            <Text style={styles.errorText}>{errorMessage}</Text>
                        </View>
                    ) : null}

                    {/* Timer / Resend */}
                    <View style={styles.resendContainer}>
                        {!canResend ? (
                            <Text style={[styles.timerText, { color: theme.subtext }]}>
                                Resend code in <Text style={{ color: theme.accent, fontWeight: '600' }}>{timer}s</Text>
                            </Text>
                        ) : (
                            <View style={styles.resendRow}>
                                <Text style={[styles.resendLabel, { color: theme.subtext }]}>
                                    Didn't receive code?{' '}
                                </Text>
                                <TouchableOpacity 
                                    onPress={handleResendOtp} 
                                    activeOpacity={0.7}
                                    disabled={resending || loading}
                                >
                                    {resending ? (
                                        <ActivityIndicator color={theme.accent} size="small" />
                                    ) : (
                                        <Text style={[styles.resendText, { color: theme.accent }]}>
                                            Resend OTP
                                        </Text>
                                    )}
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>

                    {/* Verify Button */}
                    <TouchableOpacity 
                        style={[styles.verifyButton, { 
                            backgroundColor: (loading || otp.join('').length !== 6) ? theme.border : theme.accent 
                        }]}
                        onPress={handleVerifyOtp}
                        activeOpacity={0.8}
                        disabled={otp.join('').length !== 6 || loading || resending}
                    >
                        {loading ? (
                            <ActivityIndicator color="#FFFFFF" size="small" />
                        ) : (
                            <Text style={styles.verifyButtonText}>
                                Verify & Continue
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
        paddingHorizontal: rw(5),
    },
    backButton: {
        width: rw(10),
        height: rw(10),
        justifyContent: 'center',
        alignItems: 'flex-start',
        marginBottom: rh(2),
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: rh(4),
    },
    card: {
        borderRadius: rw(4),
        padding: rw(5),
    },
    iconContainer: {
        alignItems: 'center',
        marginBottom: rh(2.5),
    },
    iconCircle: {
        width: rw(18),
        height: rw(18),
        borderRadius: rw(9),
        justifyContent: 'center',
        alignItems: 'center',
    },
    title: {
        fontSize: rf(3),
        fontWeight: '700',
        marginBottom: rh(1.5),
        textAlign: 'center',
    },
    description: {
        fontSize: rf(1.6),
        textAlign: 'center',
        marginBottom: rh(0.5),
        lineHeight: rf(2.2),
    },
    email: {
        fontSize: rf(1.6),
        fontWeight: '600',
        textAlign: 'center',
        marginBottom: rh(3),
    },
    otpContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: rh(2),
        gap: rw(2),
    },
    otpInput: {
        width: rw(12),
        height: rw(12),
        borderRadius: rw(2),
        fontSize: rf(2.2),
        fontWeight: '600',
        textAlign: 'center',
    },
    errorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f443361a',
        paddingVertical: rh(1.2),
        paddingHorizontal: rw(3),
        borderRadius: rw(2),
        marginBottom: rh(2),
    },
    errorText: {
        color: '#f44336',
        fontSize: rf(1.4),
        marginLeft: rw(2),
        flex: 1,
        lineHeight: rf(2),
    },
    resendContainer: {
        alignItems: 'center',
        marginBottom: rh(2.5),
        minHeight: rh(3),
    },
    timerText: {
        fontSize: rf(1.5),
    },
    resendRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        justifyContent: 'center',
    },
    resendLabel: {
        fontSize: rf(1.5),
    },
    resendText: {
        fontSize: rf(1.5),
        fontWeight: '600',
        textDecorationLine: 'underline',
    },
    verifyButton: {
        width: '100%',
        paddingVertical: rh(1.8),
        borderRadius: rw(2.5),
        alignItems: 'center',
        marginTop: rh(1),
    },
    verifyButtonText: {
        color: '#FFFFFF',
        fontSize: rf(1.9),
        fontWeight: '600',
    },
});

//make this component available to the app
export default OtpVerificationScreen;