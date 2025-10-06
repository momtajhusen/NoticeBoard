//import libraries
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTheme } from '../themes/ThemeContext';
import { Ionicons } from '@expo/vector-icons';

// Import screens
import LecturerHomeScreen from '../screens/lecturer/LecturerHomeScreen';
import LecturerDraftNoticeScreen from '../screens/lecturer/LecturerDraftNoticeScreen';
import LecturerNoticesScreen from '../screens/lecturer/LecturerNoticesScreen';
import LecturerExpiredNoticesScreen from '../screens/lecturer/LecturerExpiredNoticesScreen';
import LecturerProfileScreen from '../screens/lecturer/LecturerProfileScreen';

const Tab = createBottomTabNavigator();

// create a components
const LecturerBottomNavigation = () => {
    const { theme } = useTheme();

    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarIcon: ({ focused, color }) => {
                    let iconName;

                    if (route.name === 'Home') {
                        iconName = focused ? 'home' : 'home-outline';
                    } else if (route.name === 'Draft') {
                        iconName = focused ? 'create' : 'create-outline';
                    } else if (route.name === 'Notices') {
                        iconName = focused ? 'notifications' : 'notifications-outline';
                    } else if (route.name === 'Expired') {
                        iconName = focused ? 'archive' : 'archive-outline';
                    } else if (route.name === 'Profile') {
                        iconName = focused ? 'person' : 'person-outline';
                    }

                    return <Ionicons name={iconName} size={24} color={color} />;
                },
                tabBarActiveTintColor: theme.accent,
                tabBarInactiveTintColor: theme.subtext,
                tabBarStyle: {
                    backgroundColor: theme.background,
                    borderTopColor: theme.border,
                    borderTopWidth: 1,
                    height: 80,
                    paddingBottom: 8,
                    paddingTop: 8,
                    elevation: 0,
                    shadowOpacity: 0,
                },
                tabBarLabelStyle: {
                    fontSize: 12,
                    fontWeight: '500',
                },
                tabBarItemStyle: {
                    justifyContent: 'center',
                    alignItems: 'center',
                },
            })}
        >
            <Tab.Screen 
                name="Home" 
                component={LecturerHomeScreen}
                options={{
                    tabBarLabel: 'Home',
                }}
            />
            <Tab.Screen 
                name="Draft" 
                component={LecturerDraftNoticeScreen}
                options={{
                    tabBarLabel: 'Draft Notice',
                }}
            />
            <Tab.Screen 
                name="Notices" 
                component={LecturerNoticesScreen}
                options={{
                    tabBarLabel: 'Notices',
                }}
            />
            {/* <Tab.Screen 
                name="Expired" 
                component={LecturerExpiredNoticesScreen}
                options={{
                    tabBarLabel: 'Expired',
                }}
            /> */}
            <Tab.Screen 
                name="Profile" 
                component={LecturerProfileScreen}
                options={{
                    tabBarLabel: 'Profile',
                }}
            />
        </Tab.Navigator>
    );
};

//make this component available to the app
export default LecturerBottomNavigation;