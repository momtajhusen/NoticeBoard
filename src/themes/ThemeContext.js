import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Dark, Light } from '../themes';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
    const [theme, setTheme] = useState({ ...Dark }); // Create copy, not reference

    const changeTheme = async (newTheme) => {
        // CRITICAL FIX: Always create a NEW object, never use direct reference
        const themeCopy = { ...newTheme };
        setTheme(themeCopy);
        
        // Save the new theme to AsyncStorage as a string
        try {
            await AsyncStorage.setItem('selectTheme', JSON.stringify(newTheme));
        } catch (error) {
            console.error('Error saving theme:', error);
        }
    };

    const handleCardClick = async (selectedThemeData) => {
        await changeTheme(selectedThemeData);
    };

    useEffect(() => {
        const loadTheme = async () => {
            try {
                const storedTheme = await AsyncStorage.getItem('selectTheme');
                if (storedTheme) {
                    try {
                        const parsedTheme = JSON.parse(storedTheme);
                        // CRITICAL FIX: Create a NEW object from parsed data
                        // This prevents the "read-only property" error
                        setTheme({ ...parsedTheme });
                    } catch (parseError) {
                        console.error('Error parsing stored theme, using default:', parseError);
                        setTheme({ ...Dark });
                    }
                } else {
                    setTheme({ ...Dark }); // Default to Dark if no stored theme
                }
            } catch (error) {
                console.error('Error loading theme from AsyncStorage:', error);
                setTheme({ ...Dark }); // Default to Dark on error
            }
        };

        loadTheme();
    }, []);

    return (
        <ThemeContext.Provider value={{ theme, changeTheme, handleCardClick }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useTheme must be used within ThemeProvider');
    }
    return context;
};