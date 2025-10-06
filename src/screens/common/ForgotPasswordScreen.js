//import libraries
import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView } from 'react-native';
import { useTheme } from '../../themes/ThemeContext';
import { rw, rh, rf } from '../../constants/responsive';
import { Ionicons } from '@expo/vector-icons';

// create a component
const ForgotPasswordScreen = ({ navigation }) => {
    const { theme } = useTheme();
    const [email, setEmail] = useState('');

    const handleResetPassword = () => {
        console.log('Reset password for:', email);
        // Add your password reset logic here
    };

    const handleBackToLogin = () => {
        navigation.goBack();
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            {/* Back Button */}
            <TouchableOpacity 
                style={styles.backButton}
                onPress={() => navigation.goBack()}
                activeOpacity={0.7}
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
                        Enter your college email address and we'll send you a link to reset your password.
                    </Text>

                    {/* Email Input */}
                    <View style={styles.inputContainer}>
                        <TextInput
                            style={[styles.input, { 
                                backgroundColor: theme.card, 
                                color: theme.text,
                                borderColor: theme.border 
                            }]}
                            placeholder="College Email"
                            placeholderTextColor={theme.subtext}
                            value={email}
                            onChangeText={setEmail}
                            keyboardType="email-address"
                            autoCapitalize="none"
                        />
                    </View>

                    {/* Reset Password Button */}
                    <TouchableOpacity 
                        style={[styles.resetButton, { backgroundColor: theme.accent }]}
                        onPress={handleResetPassword}
                        activeOpacity={0.8}
                    >
                        <Text style={styles.resetButtonText}>
                            Reset Password
                        </Text>
                    </TouchableOpacity>

                    {/* Back to Login Link */}
                    <View style={styles.loginContainer}>
                        <Text style={[styles.loginText, { color: theme.subtext }]}>
                            Remember your password?{' '}
                        </Text>
                        <TouchableOpacity onPress={handleBackToLogin} activeOpacity={0.7}>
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
    input: {
        width: '100%',
        paddingVertical: rh(1.8),
        paddingHorizontal: rw(4),
        borderRadius: rw(2.5),
        fontSize: rf(1.8),
        borderWidth: 1,
    },
    resetButton: {
        width: '100%',
        paddingVertical: rh(1.8),
        borderRadius: rw(2.5),
        alignItems: 'center',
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