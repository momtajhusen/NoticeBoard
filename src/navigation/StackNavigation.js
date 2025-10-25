// src/navigation/StackNavigation.js
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import SplashScreen from '../screens/common/SplashScreen';
import UserTypeSelectionScreen from '../screens/common/UserTypeSelectionScreen';
import LoginScreen from '../screens/common/LoginScreen';
import StudentSignupScreen from '../screens/student/StudentSignupScreen';
import LecturerSignupScreen from '../screens/lecturer/LecturerSignupScreen';
import HodSignupScreen from '../screens/hod/HODSignupScreen';
import ForgotPasswordScreen from '../screens/common/ForgotPasswordScreen';

import StudentBottomNavigation from './StudentBottomNavigation';
import LecturerBottomNavigation from './LecturerBottomNavigation';
import HodBottomNavigation from './HodBottomNavigation';
import OtpVerificationScreen from '../screens/common/OtpVerificationScreen';
import NewPasswordScreen from '../screens/common/NewPasswordScreen';

const Stack = createNativeStackNavigator();

export default function StackNavigation() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen name="UserTypeSelection" component={UserTypeSelectionScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="StudentSignupScreen" component={StudentSignupScreen} />
      <Stack.Screen name="LecturerSignupScreen" component={LecturerSignupScreen} />
      <Stack.Screen name="HodSignupScreen" component={HodSignupScreen} />
      <Stack.Screen name="ForgotPasswordScreen" component={ForgotPasswordScreen} />

      <Stack.Screen name="StudentBottomNavigation" component={StudentBottomNavigation} />
      <Stack.Screen name="LecturerBottomNavigation" component={LecturerBottomNavigation} />
      <Stack.Screen name="HodBottomNavigation" component={HodBottomNavigation} />

      <Stack.Screen name="OtpVerification" component={OtpVerificationScreen} />
      <Stack.Screen name="NewPassword" component={NewPasswordScreen} />


    </Stack.Navigator>
  );
}