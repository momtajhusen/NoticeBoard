// App.js
import React from 'react';
import { StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import StackNavigation from './src/navigation/StackNavigation';
import { PaperProvider } from 'react-native-paper'; // UI library
import { MenuProvider } from 'react-native-popup-menu'; // Popup menus
import { ThemeProvider } from './src/themes/ThemeContext'; // Theme system

// ✅ Import SafeAreaView
import { SafeAreaView } from 'react-native-safe-area-context';

// ✅ Import notification hook
// import usePushNotifications from './src/components/usePushNotifications';

const App = () => {
  // ✅ Call hook to trigger notification setup
  // const { expoPushToken } = usePushNotifications();

  // console.log("Expo Push Token:", expoPushToken);

  return (
    <ThemeProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: 'black' }}>
        <MenuProvider>
          <PaperProvider>
            <NavigationContainer>
              <StatusBar barStyle="light-content" backgroundColor="black" />
              <StackNavigation />
            </NavigationContainer>
          </PaperProvider>
        </MenuProvider>
      </SafeAreaView>
    </ThemeProvider>
  );
};

export default App;
