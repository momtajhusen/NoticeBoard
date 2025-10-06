//import libraries
import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useTheme } from '../../themes/ThemeContext';
import { rw, rh, rf } from '../../constants/responsive';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { login, studentLogin } from '../../services';

// create a component
const LoginScreen = ({ route, navigation }) => {
    const { theme } = useTheme();
    const [usn, setUsn] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});

    // Get role data from navigation params
    const { 
        role = 'student', 
        icon = 'school-outline', 
        title = 'Student Login', 
        description = 'Welcome back! Please enter your credentials to access your student account.',
        iconBg = 'rgba(255, 107, 53, 0.1)'
    } = route?.params || {};

    const clearErrors = () => {
        setErrors({});
    };

    const validateInputs = () => {
        const newErrors = {};

        if (role === 'student') {
            if (!usn.trim()) {
                newErrors.usn = 'USN is required';
            }
        } else {
            if (!email.trim()) {
                newErrors.email = 'Email is required';
            } else if (!/\S+@\S+\.\S+/.test(email)) {
                newErrors.email = 'Please enter a valid email address';
            }
        }

        if (!password.trim()) {
            newErrors.password = 'Password is required';
        } else if (password.length < 6) {
            newErrors.password = 'Password must be at least 6 characters';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleLogin = async () => {
        clearErrors();

        // Validate inputs
        if (!validateInputs()) {
            return;
        }

        setLoading(true);

        try {
            let response;

            // Call appropriate API based on role
            if (role === 'student') {
                response = await studentLogin({
                    usn: usn.trim().toUpperCase(),
                    password: password
                });
            } else {
                response = await login({
                    email: email.trim().toLowerCase(),
                    password: password
                });
            }

            // Check if login was successful
            if (response.data.success) {
                const { user, token } = response.data.data;

                // Save token, user, and role to AsyncStorage
                await AsyncStorage.setItem('auth_token', token);
                await AsyncStorage.setItem('user_data', JSON.stringify(user));
                await AsyncStorage.setItem('user_role', user.role); // 👈 role direct store

                // Navigate based on user role
                if (user.role === 'student') {
                    navigation.replace('StudentBottomNavigation');
                } else if (user.role === 'lecturer') {
                    navigation.replace('LecturerBottomNavigation');
                } else if (user.role === 'hod') {
                    navigation.replace('HodBottomNavigation');
                }
            }
        } catch (error) {
            console.error('Login Error:', error);

            const newErrors = {};

            if (error.response) {
                const errorStatus = error.response.status;
                const errorData = error.response.data;

                if (errorStatus === 401) {
                    // Invalid credentials
                    if (role === 'student') {
                        newErrors.usn = 'Invalid USN or password';
                        newErrors.password = ' ';
                    } else {
                        newErrors.email = 'Invalid email or password';
                        newErrors.password = ' ';
                    }
                } else if (errorStatus === 403) {
                    // Account inactive
                    newErrors.general = 'Your account has been deactivated. Please contact administrator.';
                } else if (errorStatus === 422) {
                    // Validation errors from backend
                    const backendErrors = errorData?.errors || {};
                    Object.keys(backendErrors).forEach(key => {
                        newErrors[key] = backendErrors[key][0];
                    });
                } else {
                    newErrors.general = errorData?.message || 'Login failed. Please try again.';
                }
            } else if (error.request) {
                // Network error
                newErrors.general = 'Unable to connect to server. Please check your internet connection.';
            } else {
                newErrors.general = 'An unexpected error occurred. Please try again.';
            }

            setErrors(newErrors);
        } finally {
            setLoading(false);
        }
    };

    const handleForgotPassword = () => {
        navigation.navigate('ForgotPasswordScreen', { role });
    };

    const handleSignUp = () => {
        if (role === 'student') {
            navigation.navigate('StudentSignupScreen');
        } else if (role === 'lecturer') {
            navigation.navigate('LecturerSignupScreen');
        } else if (role === 'hod') {
            navigation.navigate('HodSignupScreen');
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

            <View style={[styles.card, { backgroundColor: theme.surface }]}>
                {/* User Icon */}
                <View style={[styles.iconContainer, { backgroundColor: iconBg }]}>
                    <Ionicons name={icon} size={rw(12)} color={theme.accent} />
                </View>

                {/* Title */}
                <Text style={[styles.title, { color: theme.text }]}>
                    {title}
                </Text>

                {/* Subtitle */}
                <Text style={[styles.subtitle, { color: theme.subtext }]}>
                    {description}
                </Text>

                {/* General Error Message */}
                {errors.general && (
                    <View style={[styles.generalErrorContainer, { backgroundColor: 'rgba(239, 68, 68, 0.1)' }]}>
                        <Ionicons name="alert-circle" size={rf(2)} color="#EF4444" />
                        <Text style={styles.generalErrorText}>
                            {errors.general}
                        </Text>
                    </View>
                )}

                {/* Conditional Input - USN for Student, Email for HOD/Lecturer */}
                {role === 'student' ? (
                    <View style={styles.inputContainer}>
                        <TextInput
                            style={[
                                styles.input, 
                                { 
                                    backgroundColor: theme.card, 
                                    color: theme.text,
                                    borderColor: errors.usn ? '#EF4444' : theme.border 
                                }
                            ]}
                            placeholder="USN"
                            placeholderTextColor={theme.subtext}
                            value={usn}
                            onChangeText={(text) => {
                                setUsn(text);
                                if (errors.usn) {
                                    setErrors(prev => ({ ...prev, usn: null }));
                                }
                            }}
                            autoCapitalize="characters"
                            editable={!loading}
                        />
                        {errors.usn && (
                            <View style={styles.errorContainer}>
                                <Ionicons name="alert-circle-outline" size={rf(1.6)} color="#EF4444" />
                                <Text style={styles.errorText}>{errors.usn}</Text>
                            </View>
                        )}
                    </View>
                ) : (
                    <View style={styles.inputContainer}>
                        <TextInput
                            style={[
                                styles.input, 
                                { 
                                    backgroundColor: theme.card, 
                                    color: theme.text,
                                    borderColor: errors.email ? '#EF4444' : theme.border 
                                }
                            ]}
                            placeholder="College Email"
                            placeholderTextColor={theme.subtext}
                            value={email}
                            onChangeText={(text) => {
                                setEmail(text);
                                if (errors.email) {
                                    setErrors(prev => ({ ...prev, email: null }));
                                }
                            }}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            editable={!loading}
                        />
                        {errors.email && (
                            <View style={styles.errorContainer}>
                                <Ionicons name="alert-circle-outline" size={rf(1.6)} color="#EF4444" />
                                <Text style={styles.errorText}>{errors.email}</Text>
                            </View>
                        )}
                    </View>
                )}

                {/* Password Input */}
                <View style={styles.inputContainer}>
                    <View style={styles.passwordContainer}>
                        <TextInput
                            style={[
                                styles.input, 
                                styles.passwordInput, 
                                { 
                                    backgroundColor: theme.card, 
                                    color: theme.text,
                                    borderColor: errors.password ? '#EF4444' : theme.border 
                                }
                            ]}
                            placeholder="Password"
                            placeholderTextColor={theme.subtext}
                            value={password}
                            onChangeText={(text) => {
                                setPassword(text);
                                if (errors.password) {
                                    setErrors(prev => ({ ...prev, password: null }));
                                }
                            }}
                            secureTextEntry={!showPassword}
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
                                size={rf(2.2)} 
                                color={theme.subtext} 
                            />
                        </TouchableOpacity>
                    </View>
                    {errors.password && errors.password.trim() !== '' && (
                        <View style={styles.errorContainer}>
                            <Ionicons name="alert-circle-outline" size={rf(1.6)} color="#EF4444" />
                            <Text style={styles.errorText}>{errors.password}</Text>
                        </View>
                    )}
                </View>

                {/* Forgot Password */}
                <TouchableOpacity 
                    style={styles.forgotPassword}
                    onPress={handleForgotPassword}
                    activeOpacity={0.7}
                    disabled={loading}
                >
                    <Text style={[styles.forgotPasswordText, { color: theme.accent }]}>
                        Forgot Password?
                    </Text>
                </TouchableOpacity>

                {/* Login Button */}
                <TouchableOpacity 
                    style={[
                        styles.loginButton, 
                        { backgroundColor: theme.accent },
                        loading && styles.buttonDisabled
                    ]}
                    onPress={handleLogin}
                    activeOpacity={0.8}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                        <Text style={styles.loginButtonText}>
                            Login
                        </Text>
                    )}
                </TouchableOpacity>

                {/* Sign Up Link */}
                <View style={styles.signUpContainer}>
                    <Text style={[styles.signUpText, { color: theme.subtext }]}>
                        Don't have an account?{' '}
                    </Text>
                    <TouchableOpacity 
                        onPress={handleSignUp} 
                        activeOpacity={0.7}
                        disabled={loading}
                    >
                        <Text style={[styles.signUpLink, { color: theme.accent }]}>
                            Sign Up
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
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
        marginBottom: rh(2),
    },
    card: {
        flex: 1,
        borderRadius: rw(4),
        padding: rw(6),
        alignItems: 'center',
    },
    iconContainer: {
        width: rw(25),
        height: rw(25),
        borderRadius: rw(12.5),
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: rh(2),
        marginBottom: rh(3),
    },
    title: {
        fontSize: rf(3),
        fontWeight: '700',
        marginBottom: rh(1.5),
        textAlign: 'center',
    },
    subtitle: {
        fontSize: rf(1.6),
        fontWeight: '400',
        textAlign: 'center',
        lineHeight: rf(2.4),
        marginBottom: rh(4),
        paddingHorizontal: rw(2),
    },
    generalErrorContainer: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        padding: rw(3),
        borderRadius: rw(2),
        marginBottom: rh(2),
        gap: rw(2),
    },
    generalErrorText: {
        flex: 1,
        fontSize: rf(1.5),
        color: '#EF4444',
        fontWeight: '500',
    },
    inputContainer: {
        width: '100%',
        marginBottom: rh(2),
    },
    input: {
        width: '100%',
        paddingVertical: rh(1.8),
        paddingHorizontal: rw(4),
        borderRadius: rw(2.5),
        fontSize: rf(1.8),
        borderWidth: 1,
    },
    passwordContainer: {
        position: 'relative',
        width: '100%',
    },
    passwordInput: {
        paddingRight: rw(12),
    },
    eyeIcon: {
        position: 'absolute',
        right: rw(4),
        top: '35%',
        transform: [{ translateY: -rf(1.1) }],
        padding: rw(2),
    },
    errorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: rh(0.8),
        paddingHorizontal: rw(1),
        gap: rw(1),
    },
    errorText: {
        fontSize: rf(1.4),
        color: '#EF4444',
        fontWeight: '400',
    },
    forgotPassword: {
        alignSelf: 'flex-end',
        marginBottom: rh(3),
        marginTop: rh(1),
    },
    forgotPasswordText: {
        fontSize: rf(1.6),
        fontWeight: '500',
    },
    loginButton: {
        width: '100%',
        paddingVertical: rh(1.8),
        borderRadius: rw(2.5),
        alignItems: 'center',
        marginBottom: rh(3),
    },
    buttonDisabled: {
        opacity: 0.6,
    },
    loginButtonText: {
        color: '#FFFFFF',
        fontSize: rf(2),
        fontWeight: '600',
    },
    signUpContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        position: 'absolute',
        bottom: rh(4),
    },
    signUpText: {
        fontSize: rf(1.6),
        fontWeight: '400',
    },
    signUpLink: {
        fontSize: rf(1.6),
        fontWeight: '600',
    },
});

export default LoginScreen;