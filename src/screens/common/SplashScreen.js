//import libraries
import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { useTheme } from '../../themes/ThemeContext';
import { rw, rh, rf } from '../../constants/responsive';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// create a component
const SplashScreen = () => {
    const { theme } = useTheme();
    const navigation = useNavigation();
    
    // Initialize animations with useRef to prevent recreation
    const progressAnim = useRef(new Animated.Value(0)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        checkAuthStatus();
    }, []);

    const checkAuthStatus = async () => {
        // Fade in animation
        Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
        }).start();

        // Progress bar animation
        Animated.timing(progressAnim, {
            toValue: 1,
            duration: 2000,
            useNativeDriver: false,
        }).start();

        try {
            // Check for auth token and user data
            const token = await AsyncStorage.getItem('auth_token');
            const userDataString = await AsyncStorage.getItem('user_data');

            // Wait for animations to complete (minimum 2.5 seconds)
            await new Promise(resolve => setTimeout(resolve, 2500));

            if (token && userDataString) {
                // User is logged in
                const userData = JSON.parse(userDataString);
                const userRole = userData.role;

                // Navigate based on user role
                switch (userRole) {
                    case 'student':
                        navigation.replace('StudentBottomNavigation');
                        break;
                    case 'lecturer':
                        navigation.replace('LecturerBottomNavigation');
                        break;
                    case 'hod':
                        navigation.replace('HodBottomNavigation');
                        break;
                    default:
                        // If role is invalid, clear storage and go to user selection
                        await AsyncStorage.clear();
                        navigation.replace('UserTypeSelection');
                }
            } else {
                // User is not logged in, go to user type selection
                navigation.replace('UserTypeSelection');
            }
        } catch (error) {
            console.error('Error checking auth status:', error);
            // On error, clear storage and navigate to user selection
            await AsyncStorage.clear();
            navigation.replace('UserTypeSelection');
        }
    };

    const progressWidth = progressAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['0%', '100%'],
    });

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
                {/* Note Icon */}
                <View style={styles.iconContainer}>
                    <Ionicons 
                        name="document-text-outline" 
                        size={rw(20)} 
                        color={theme.accent} 
                    />
                </View>

                {/* Title */}
                <Text style={[styles.title, { color: theme.text, marginTop: rh(2) }]}>
                    College Notices
                </Text>

                {/* Subtitle */}
                <Text style={[styles.subtitle, { color: theme.subtext }]}>
                    Stay updated, stay connected.
                </Text>

                {/* Loading Bar */}
                <View style={styles.loadingContainer}>
                    <View style={[styles.progressBarBg, { backgroundColor: theme.tertiary }]}>
                        <Animated.View 
                            style={[
                                styles.progressBar, 
                                { 
                                    backgroundColor: theme.accent,
                                    width: progressWidth 
                                }
                            ]} 
                        />
                    </View>
                    <Text style={[styles.loadingText, { color: theme.subtext }]}>
                        Loading...
                    </Text>
                </View>

                {/* Footer */}
                <Text style={[styles.footer, { color: theme.subtext }]}>
                    Powered by Campus Connect
                </Text>
            </Animated.View>
        </View>
    );
};

// define your styles
const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        alignItems: 'center',
        width: '100%',
        paddingHorizontal: rw(8),
    },
    iconContainer: {
        marginBottom: rh(4),
    },
    title: {
        fontSize: rf(3.2),
        fontWeight: '700',
        marginTop: rh(2),
        marginBottom: rh(1),
        textAlign: 'center',
    },
    subtitle: {
        fontSize: rf(1.8),
        fontWeight: '400',
        textAlign: 'center',
        marginBottom: rh(6),
    },
    loadingContainer: {
        width: '80%',
        alignItems: 'center',
        marginTop: rh(4),
    },
    progressBarBg: {
        width: '100%',
        height: rh(0.6),
        borderRadius: rh(0.3),
        overflow: 'hidden',
        marginBottom: rh(1.5),
    },
    progressBar: {
        height: '100%',
        borderRadius: rh(0.3),
    },
    loadingText: {
        fontSize: rf(1.6),
        fontWeight: '400',
    },
    footer: {
        position: 'absolute',
        bottom: rh(4),
        fontSize: rf(1.4),
        fontWeight: '400',
    },
});

export default SplashScreen;