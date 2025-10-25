//import libraries
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '../../themes/ThemeContext';
import { rw, rh, rf } from '../../constants/responsive';
import { Ionicons } from '@expo/vector-icons';

// Role Card Component
const RoleCard = ({ icon, title, description, onPress, iconBg }) => {
    const { theme } = useTheme();
    
    return (
        <TouchableOpacity 
            style={[styles.roleCard, { backgroundColor: theme.card }]} 
            onPress={onPress}
            activeOpacity={0.7}
        >
            <View style={[styles.iconContainer, { backgroundColor: iconBg }]}>
                <Ionicons name={icon} size={rf(3)} color={theme.accent} />
            </View>
            
            <View style={styles.textContainer}>
                <Text style={[styles.roleTitle, { color: theme.text }]}>
                    {title}
                </Text>
                <Text style={[styles.roleDescription, { color: theme.subtext }]}>
                    {description}
                </Text>
            </View>
            
            <Ionicons 
                name="chevron-forward" 
                size={rf(2.5)} 
                color={theme.subtext} 
            />
        </TouchableOpacity>
    );
};

// create a component
const UserTypeSelectionScreen = ({ navigation }) => {
    const { theme } = useTheme();

    const handleRoleSelect = (role) => {
        console.log(`Selected role: ${role}`);
        
        // Define role-specific data
        const roleData = {
            student: {
                role: 'student',
                icon: 'school-outline',
                title: 'Student Login',
                description: 'Welcome back! Please enter your credentials to access your student account.',
                iconBg: 'rgba(255, 107, 53, 0.1)'
            },
            lecturer: {
                role: 'lecturer',
                icon: 'person-outline',
                title: 'Lecturer Login',
                description: 'Welcome back! Please enter your credentials to access your lecturer account.',
                iconBg: 'rgba(59, 130, 246, 0.1)'
            },
            hod: {
                role: 'hod',
                icon: 'business-outline',
                title: 'HOD Login',
                description: 'Welcome back! Please enter your credentials to access your HOD account.',
                iconBg: 'rgba(100, 116, 139, 0.1)'
            }
        };
        
        // Navigate to LoginScreen with role-specific data
        navigation.navigate('Login', roleData[role]);
    };

    const handleGuestContinue = () => {
        console.log('Continue as guest');
        // Navigate to guest view
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <View style={[styles.card, { backgroundColor: theme.surface }]}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={[styles.title, { color: theme.text }]}>
                        Select Your Role
                    </Text>
                    <Text style={[styles.subtitle, { color: theme.subtext }]}>
                        Choose your role to proceed to the{'\n'}login or sign-up page.
                    </Text>
                </View>

                {/* Role Options */}
                <View style={styles.rolesContainer}>
                    <RoleCard
                        icon="school-outline"
                        title="Student"
                        description="Access notices and updates"
                        onPress={() => handleRoleSelect('student')}
                        iconBg="rgba(255, 107, 53, 0.1)"
                    />

                    <RoleCard
                        icon="person-outline"
                        title="Lecturer"
                        description="Post and manage notices"
                        onPress={() => handleRoleSelect('lecturer')}
                        iconBg="rgba(59, 130, 246, 0.1)"
                    />

                    <RoleCard
                        icon="business-outline"
                        title="HOD"
                        description="Oversee departmental notices"
                        onPress={() => handleRoleSelect('hod')}
                        iconBg="rgba(100, 116, 139, 0.1)"
                    />
                </View>

                {/* Guest Button */}
                {/* <TouchableOpacity 
                    style={[styles.guestButton, { backgroundColor: theme.accent }]}
                    onPress={handleGuestContinue}
                    activeOpacity={0.8}
                >
                    <Text style={styles.guestButtonText}>
                        Continue as Guest
                    </Text>
                </TouchableOpacity> */}
            </View>
        </View>
    );
};

// define your styles
const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: rw(4),
    },
    card: {
        width: '100%',
        maxWidth: rw(90),
        borderRadius: rw(4),
        padding: rw(6),
    },
    header: {
        marginBottom: rh(4),
        alignItems: 'center',
    },
    title: {
        fontSize: rf(3),
        fontWeight: '700',
        marginBottom: rh(1),
        textAlign: 'center',
    },
    subtitle: {
        fontSize: rf(1.6),
        fontWeight: '400',
        textAlign: 'center',
        lineHeight: rf(2.4),
        paddingHorizontal: rw(2),
    },
    rolesContainer: {
        gap: rh(2),
        marginBottom: rh(4),
    },
    roleCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: rw(4),
        borderRadius: rw(3),
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 1,
        },
        shadowOpacity: 0.05,
        shadowRadius: 3,
        elevation: 2,
    },
    iconContainer: {
        width: rw(12),
        height: rw(12),
        borderRadius: rw(2.5),
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: rw(3),
    },
    textContainer: {
        flex: 1,
    },
    roleTitle: {
        fontSize: rf(2),
        fontWeight: '600',
        marginBottom: rh(0.3),
    },
    roleDescription: {
        fontSize: rf(1.5),
        fontWeight: '400',
    },
    guestButton: {
        paddingVertical: rh(1.8),
        borderRadius: rw(3),
        alignItems: 'center',
        marginTop: rh(2),
    },
    guestButtonText: {
        color: '#FFFFFF',
        fontSize: rf(2),
        fontWeight: '600',
    },
});

//make this component available to the app
export default UserTypeSelectionScreen;