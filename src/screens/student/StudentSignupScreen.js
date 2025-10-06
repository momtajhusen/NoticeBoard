//import libraries
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { useTheme } from '../../themes/ThemeContext';
import { rw, rh, rf } from '../../constants/responsive';
import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import { register, getDepartments } from '../../services';
import AsyncStorage from '@react-native-async-storage/async-storage';

// create a component
const StudentSignupScreen = ({ navigation }) => {
    const { theme } = useTheme();
    const [fullName, setFullName] = useState('');
    const [departmentId, setDepartmentId] = useState('');
    const [usn, setUsn] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [semester, setSemester] = useState('');
    const [section, setSection] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [departmentsLoading, setDepartmentsLoading] = useState(true);
    const [departments, setDepartments] = useState([]);
    const [errors, setErrors] = useState({});

    // Fetch departments on component mount
    useEffect(() => {
        fetchDepartments();
    }, []);

    const fetchDepartments = async () => {
        try {
            setDepartmentsLoading(true);
            const response = await getDepartments();
            if (response.data.success) {
                setDepartments(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching departments:', error);
            setErrors({ general: 'Failed to load departments. Please try again.' });
        } finally {
            setDepartmentsLoading(false);
        }
    };

    const clearErrors = () => {
        setErrors({});
    };

    const validateInputs = () => {
        const newErrors = {};

        // Full Name validation
        if (!fullName.trim()) {
            newErrors.fullName = 'Full name is required';
        } else if (fullName.trim().length < 3) {
            newErrors.fullName = 'Name must be at least 3 characters';
        }

        // Department validation
        if (!departmentId) {
            newErrors.department = 'Please select a department';
        }

        // USN validation
        if (!usn.trim()) {
            newErrors.usn = 'USN is required';
        } else if (usn.trim().length < 10) {
            newErrors.usn = 'Please enter a valid USN';
        }

        // Email validation
        if (!email.trim()) {
            newErrors.email = 'Email is required';
        } else if (!/\S+@\S+\.\S+/.test(email)) {
            newErrors.email = 'Please enter a valid email address';
        }

        // Password validation
        if (!password) {
            newErrors.password = 'Password is required';
        } else if (password.length < 6) {
            newErrors.password = 'Password must be at least 6 characters';
        }

        // Confirm password validation
        if (!confirmPassword) {
            newErrors.confirmPassword = 'Please confirm your password';
        } else if (password !== confirmPassword) {
            newErrors.confirmPassword = 'Passwords do not match';
        }

        // Semester validation
        if (!semester) {
            newErrors.semester = 'Please select semester';
        }

        // Section validation
        if (!section) {
            newErrors.section = 'Please select section';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSignUp = async () => {
        clearErrors();

        // Validate inputs
        if (!validateInputs()) {
            return;
        }

        setLoading(true);

        try {
            const response = await register({
                full_name: fullName.trim(),
                email: email.trim().toLowerCase(),
                password: password,
                password_confirmation: confirmPassword,
                role: 'student',
                department_id: parseInt(departmentId),
                usn: usn.trim().toUpperCase(),
                semester: parseInt(semester),
                section: section.trim().toUpperCase(),
            });

            if (response.data.success) {
                const { user, token } = response.data.data;

                // Save token to AsyncStorage
                await AsyncStorage.setItem('auth_token', token);
                await AsyncStorage.setItem('user_data', JSON.stringify(user));
                await AsyncStorage.setItem('user_role', user.role); 

                // Navigate to student dashboard
                navigation.replace('StudentBottomNavigation');
            }
        } catch (error) {
            console.error('Registration Error:', error);

            const newErrors = {};

            if (error.response) {
                const errorStatus = error.response.status;
                const errorData = error.response.data;

                if (errorStatus === 422) {
                    // Validation errors from backend
                    const backendErrors = errorData?.errors || {};
                    Object.keys(backendErrors).forEach(key => {
                        // Map backend error keys to frontend state keys
                        if (key === 'department_id') {
                            newErrors.department = backendErrors[key][0];
                        } else {
                            newErrors[key] = backendErrors[key][0];
                        }
                    });
                } else {
                    newErrors.general = errorData?.message || 'Registration failed. Please try again.';
                }
            } else if (error.request) {
                newErrors.general = 'Unable to connect to server. Please check your internet connection.';
            } else {
                newErrors.general = 'An unexpected error occurred. Please try again.';
            }

            setErrors(newErrors);
        } finally {
            setLoading(false);
        }
    };

    const handleLogin = () => {
        navigation.goBack();
    };

    // Semester options
    const semesters = ['1', '2', '3', '4', '5', '6', '7', '8'];

    // Section options
    const sections = ['A', 'B', 'C', 'D', 'E'];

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
                        Student Sign Up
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

                    {/* Full Name Input */}
                    <View style={styles.inputContainer}>
                        <TextInput
                            style={[styles.input, { 
                                backgroundColor: theme.card, 
                                color: theme.text,
                                borderColor: errors.fullName || errors.full_name ? '#EF4444' : theme.border 
                            }]}
                            placeholder="Full Name"
                            placeholderTextColor={theme.subtext}
                            value={fullName}
                            onChangeText={(text) => {
                                setFullName(text);
                                if (errors.fullName || errors.full_name) {
                                    setErrors(prev => ({ ...prev, fullName: null, full_name: null }));
                                }
                            }}
                            editable={!loading}
                        />
                        {(errors.fullName || errors.full_name) && (
                            <View style={styles.errorContainer}>
                                <Ionicons name="alert-circle-outline" size={rf(1.6)} color="#EF4444" />
                                <Text style={styles.errorText}>{errors.fullName || errors.full_name}</Text>
                            </View>
                        )}
                    </View>

                    {/* Department Picker */}
                    <View style={styles.inputContainer}>
                        <View style={[styles.pickerContainer, { 
                            backgroundColor: theme.card,
                            borderColor: errors.department || errors.department_id ? '#EF4444' : theme.border 
                        }]}>
                            {departmentsLoading ? (
                                <View style={styles.loadingContainer}>
                                    <ActivityIndicator size="small" color={theme.accent} />
                                    <Text style={[styles.loadingText, { color: theme.subtext }]}>Loading departments...</Text>
                                </View>
                            ) : (
                                <Picker
                                    selectedValue={departmentId}
                                    onValueChange={(itemValue) => {
                                        setDepartmentId(itemValue);
                                        if (errors.department || errors.department_id) {
                                            setErrors(prev => ({ ...prev, department: null, department_id: null }));
                                        }
                                    }}
                                    style={[styles.picker, { color: theme.text }]}
                                    dropdownIconColor={theme.text}
                                    enabled={!loading}
                                >
                                    <Picker.Item label="Select Department" value="" />
                                    {departments.map((dept) => (
                                        <Picker.Item key={dept.id} label={dept.name} value={dept.id.toString()} />
                                    ))}
                                </Picker>
                            )}
                        </View>
                        {/* Error message picker ke NICHE */}
                        {(errors.department || errors.department_id) && (
                            <View style={styles.errorContainer}>
                                <Ionicons name="alert-circle-outline" size={rf(1.6)} color="#EF4444" />
                                <Text style={styles.errorText}>{errors.department || errors.department_id}</Text>
                            </View>
                        )}
                    </View>

                    {/* USN Input */}
                    <View style={styles.inputContainer}>
                        <TextInput
                            style={[styles.input, { 
                                backgroundColor: theme.card, 
                                color: theme.text,
                                borderColor: errors.usn ? '#EF4444' : theme.border 
                            }]}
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

                    {/* College Email Input */}
                    <View style={styles.inputContainer}>
                        <TextInput
                            style={[styles.input, { 
                                backgroundColor: theme.card, 
                                color: theme.text,
                                borderColor: errors.email ? '#EF4444' : theme.border 
                            }]}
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

                    {/* Password Input */}
                    <View style={styles.inputContainer}>
                        <View style={styles.passwordContainer}>
                            <TextInput
                                style={[styles.input, styles.passwordInput, { 
                                    backgroundColor: theme.card, 
                                    color: theme.text,
                                    borderColor: errors.password ? '#EF4444' : theme.border 
                                }]}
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
                        {errors.password && (
                            <View style={styles.errorContainer}>
                                <Ionicons name="alert-circle-outline" size={rf(1.6)} color="#EF4444" />
                                <Text style={styles.errorText}>{errors.password}</Text>
                            </View>
                        )}
                    </View>

                    {/* Password Validation Text */}
                    {!errors.password && (
                        <Text style={[styles.validationText, { color: theme.subtext }]}>
                            Password must be at least 6 characters long.
                        </Text>
                    )}

                    {/* Confirm Password Input */}
                    <View style={styles.inputContainer}>
                        <View style={styles.passwordContainer}>
                            <TextInput
                                style={[styles.input, styles.passwordInput, { 
                                    backgroundColor: theme.card, 
                                    color: theme.text,
                                    borderColor: errors.confirmPassword || errors.password_confirmation ? '#EF4444' : theme.border 
                                }]}
                                placeholder="Confirm Password"
                                placeholderTextColor={theme.subtext}
                                value={confirmPassword}
                                onChangeText={(text) => {
                                    setConfirmPassword(text);
                                    if (errors.confirmPassword || errors.password_confirmation) {
                                        setErrors(prev => ({ ...prev, confirmPassword: null, password_confirmation: null }));
                                    }
                                }}
                                secureTextEntry={!showConfirmPassword}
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
                                    size={rf(2.2)} 
                                    color={theme.subtext} 
                                />
                            </TouchableOpacity>
                        </View>
                        {(errors.confirmPassword || errors.password_confirmation) && (
                            <View style={styles.errorContainer}>
                                <Ionicons name="alert-circle-outline" size={rf(1.6)} color="#EF4444" />
                                <Text style={styles.errorText}>{errors.confirmPassword || errors.password_confirmation}</Text>
                            </View>
                        )}
                    </View>

                    {/* Semester and Section Row */}
                    <View style={styles.rowContainer}>
                        {/* Semester Picker */}
                        <View style={{ flex: 1 }}>
                            <View style={[styles.halfInputContainer, styles.pickerContainer, { 
                                backgroundColor: theme.card,
                                borderColor: errors.semester ? '#EF4444' : theme.border 
                            }]}>
                                <Picker
                                    selectedValue={semester}
                                    onValueChange={(itemValue) => {
                                        setSemester(itemValue);
                                        if (errors.semester) {
                                            setErrors(prev => ({ ...prev, semester: null }));
                                        }
                                    }}
                                    style={[styles.picker, { color: theme.text }]}
                                    dropdownIconColor={theme.text}
                                    enabled={!loading}
                                >
                                    <Picker.Item label="Semester" value="" />
                                    {semesters.map((sem, index) => (
                                        <Picker.Item key={index} label={sem} value={sem} />
                                    ))}
                                </Picker>
                            </View>
                            {errors.semester && (
                                <View style={[styles.errorContainer, styles.pickerError]}>
                                    <Ionicons name="alert-circle-outline" size={rf(1.6)} color="#EF4444" />
                                    <Text style={styles.errorText}>{errors.semester}</Text>
                                </View>
                            )}
                        </View>

                        {/* Section Picker */}
                        <View style={{ flex: 1 }}>
                            <View style={[styles.halfInputContainer, styles.pickerContainer, { 
                                backgroundColor: theme.card,
                                borderColor: errors.section ? '#EF4444' : theme.border 
                            }]}>
                                <Picker
                                    selectedValue={section}
                                    onValueChange={(itemValue) => {
                                        setSection(itemValue);
                                        if (errors.section) {
                                            setErrors(prev => ({ ...prev, section: null }));
                                        }
                                    }}
                                    style={[styles.picker, { color: theme.text }]}
                                    dropdownIconColor={theme.text}
                                    enabled={!loading}
                                >
                                    <Picker.Item label="Section" value="" />
                                    {sections.map((sec, index) => (
                                        <Picker.Item key={index} label={sec} value={sec} />
                                    ))}
                                </Picker>
                            </View>
                            {errors.section && (
                                <View style={[styles.errorContainer, styles.pickerError]}>
                                    <Ionicons name="alert-circle-outline" size={rf(1.6)} color="#EF4444" />
                                    <Text style={styles.errorText}>{errors.section}</Text>
                                </View>
                            )}
                        </View>
                    </View>

                    {/* Sign Up Button */}
                    <TouchableOpacity 
                        style={[
                            styles.signUpButton, 
                            { backgroundColor: theme.accent },
                            loading && styles.buttonDisabled
                        ]}
                        onPress={handleSignUp}
                        activeOpacity={0.8}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                            <Text style={styles.signUpButtonText}>
                                Sign Up
                            </Text>
                        )}
                    </TouchableOpacity>

                    {/* Login Link */}
                    <View style={styles.loginContainer}>
                        <Text style={[styles.loginText, { color: theme.subtext }]}>
                            Already have an account?{' '}
                        </Text>
                        <TouchableOpacity onPress={handleLogin} activeOpacity={0.7} disabled={loading}>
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
        marginBottom: rh(3),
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
    pickerContainer: {
        borderRadius: rw(2.5),
        borderWidth: 1,
        overflow: 'hidden',
        justifyContent: 'center',
        minHeight: rh(6), // Add minimum height
    },
    picker: {
        width: '100%',
        height: rh(6),
    },
    loadingContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: rh(1.5),
        gap: rw(2),
    },
    loadingText: {
        fontSize: rf(1.6),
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
    pickerError: {
        marginTop: rh(0.8),  // Changed from negative margin
        marginBottom: 0,      // Remove bottom margin
    },
    errorText: {
        fontSize: rf(1.4),
        color: '#EF4444',
        fontWeight: '400',
    },
    validationText: {
        fontSize: rf(1.4),
        marginBottom: rh(2),
        marginTop: -rh(1),
    },
    rowContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: rw(3),
        marginBottom: rh(0.5), // Reduced margin
    },
    halfInputContainer: {
        flex: 1,
        borderRadius: rw(2.5),
        borderWidth: 1,
        overflow: 'hidden',
    },
    signUpButton: {
        width: '100%',
        paddingVertical: rh(1.8),
        borderRadius: rw(2.5),
        alignItems: 'center',
        marginTop: rh(2),
        marginBottom: rh(3),
    },
    buttonDisabled: {
        opacity: 0.6,
    },
    signUpButtonText: {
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

export default StudentSignupScreen;