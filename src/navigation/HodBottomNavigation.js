//import libraries
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTheme } from '../themes/ThemeContext';
import { Ionicons } from '@expo/vector-icons';

// Import screens
import HodHomeScreen from '../screens/hod/HodHomeScreen';
import HodApprovalsScreen from '../screens/hod/HodApprovalsScreen';
import HodDraftNoticeScreen from '../screens/hod/HodDraftNoticeScreen';
import HodNoticesScreen from '../screens/hod/HodNoticesScreen';
import HodProfileScreen from '../screens/hod/HodProfileScreen';

const Tab = createBottomTabNavigator();

// create a component
const HodBottomNavigation = () => {
    const { theme } = useTheme();

    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarIcon: ({ focused, color }) => {
                    let iconName;

                    if (route.name === 'Home') {
                        iconName = focused ? 'home' : 'home-outline';
                    } else if (route.name === 'Approvals') {
                        iconName = focused ? 'checkmark-circle' : 'checkmark-circle-outline';
                    } else if (route.name === 'Draft') {
                        iconName = focused ? 'create' : 'create-outline';
                    } else if (route.name === 'Notices') {
                        iconName = focused ? 'notifications' : 'notifications-outline';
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
                component={HodHomeScreen}
                options={{
                    tabBarLabel: 'Home',
                }}
            />
            <Tab.Screen 
                name="Approvals" 
                component={HodApprovalsScreen}
                options={{
                    tabBarLabel: 'Approvals',
                }}
            />
            <Tab.Screen 
                name="Draft" 
                component={HodDraftNoticeScreen}
                options={{
                    tabBarLabel: 'Draft Notice',
                }}
            />
            <Tab.Screen 
                name="Notices" 
                component={HodNoticesScreen}
                options={{
                    tabBarLabel: 'Notices',
                }}
            />
            <Tab.Screen 
                name="Profile" 
                component={HodProfileScreen}
                options={{
                    tabBarLabel: 'Profile',
                }}
            />
        </Tab.Navigator>
    );
};

//make this component available to the app
export default HodBottomNavigation;