import React, { useRef, useState, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Modal, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { useTheme } from "../themes/ThemeContext";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { registerPushToken } from "../services";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export default function usePushNotifications() {
  const [expoPushToken, setExpoPushToken] = useState("");
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const notificationListener = useRef();
  const responseListener = useRef();
  const { theme } = useTheme();
  const [role, setRole] = useState("student");
  const hasCheckedRef = useRef(false);

const checkPermissionStatus = React.useCallback(async () => {
    try {
      const storedRole = await AsyncStorage.getItem("user_role");
      if (storedRole) setRole(storedRole);

      // Check current permission status
      const { status } = await Notifications.getPermissionsAsync();
      
      // Check if user just logged in (no auth token means fresh login)
      const hasAskedBefore = await AsyncStorage.getItem("notification_permission_asked");
      
      console.log("Current Notification Status:", status);
      console.log("Has Asked Before:", hasAskedBefore);

      // Save current status
      await AsyncStorage.setItem("notification_permission_status", status);

      // If permission is granted AND we asked before, auto-register silently
      if (status === "granted" && hasAskedBefore === "true") {
        console.log("Auto-registering token for returning user");
        await requestPermissionAndRegister();
        return;
      }

      // If permission is granted BUT we haven't asked (new login), show modal
      if (status === "granted" && !hasAskedBefore) {
        console.log("New login detected - showing modal despite granted permission");
        setShowPermissionModal(true);
        return;
      }

      // If permission is not granted, show modal
      if (status !== "granted") {
        console.log("Permission not granted - showing modal");
        setShowPermissionModal(true);
        return;
      }
      
    } catch (e) {
      console.error("Error checking permission status:", e);
    }
  }, []);

  // Initial check on mount
  useEffect(() => {
    if (!hasCheckedRef.current) {
      checkPermissionStatus();
      hasCheckedRef.current = true;
    }
  }, [checkPermissionStatus]);

  const getNotificationContentByRole = (role) => {
    switch (role) {
      case "student":
        return {
          title: "Enable Notifications",
          message:
            "Stay updated with your latest notices, events, and urgent announcements. Enable notifications to never miss anything.",
        };
      case "lecturer":
        return {
          title: "Enable Notifications",
          message:
            "Keep track of notices, approvals, and updates instantly. Enable notifications to stay informed.",
        };
      case "hod":
        return {
          title: "Enable Notifications",
          message:
            "Receive all critical notices and updates immediately. Enable notifications to stay on top of approvals and alerts.",
        };
      default:
        return {
          title: "Enable Notifications",
          message:
            "Enable notifications to stay updated with the latest information.",
        };
    }
  };

  const requestPermissionAndRegister = async () => {
    if (!Device.isDevice) {
      console.warn("Push Notifications require a physical device.");
      return null;
    }

    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      // Mark that we asked for permission
      await AsyncStorage.setItem("notification_permission_asked", "true");
      await AsyncStorage.setItem("notification_permission_status", finalStatus);

      if (finalStatus !== "granted") {
        console.log("Permission not granted for notifications");
        return null;
      }

      const projectId = Constants.expoConfig?.extra?.eas?.projectId;
      if (!projectId) {
        console.error("Project ID not found in app config.");
        return null;
      }

      const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
      const token = tokenData.data;
      setExpoPushToken(token);

      console.log("Expo Push Token:", token);

      // Register Listeners
      if (!notificationListener.current) {
        notificationListener.current =
          Notifications.addNotificationReceivedListener((notification) => {
            console.log("📩 Notification received:", notification);
          });
      }
      if (!responseListener.current) {
        responseListener.current =
          Notifications.addNotificationResponseReceivedListener((response) => {
            console.log("📬 Notification response:", response);
            // Handle notification tap here
          });
      }

      // Send token to backend
      try {
        const response = await registerPushToken({
          token: token,
          deviceType: Platform.OS,
          deviceName: Device.deviceName || 'Unknown Device',
          appVersion: Constants.expoConfig?.version || '1.0.0'
        });

        console.log("Push token registered successfully:", response.data);
      } catch (error) {
        console.error("=== ERROR REGISTERING PUSH TOKEN ===");
        console.error("Error Message:", error.message);
        console.error("Error Response:", error.response?.data);
        console.error("Status Code:", error.response?.status);
        console.error("====================================");
      }

      return token;
    } catch (error) {
      console.error("Error in requestPermissionAndRegister:", error);
      return null;
    }
  };

  const PermissionModal = () => {
    const { title, message } = getNotificationContentByRole(role);

    return (
      <Modal visible={showPermissionModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: theme.secondary }]}>
            <Ionicons name="notifications" size={48} color={theme.accent} />
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              {title}
            </Text>
            <Text style={[styles.modalMessage, { color: theme.subtext }]}>
              {message}
            </Text>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.button, { backgroundColor: theme.border }]}
                onPress={async () => {
                  await AsyncStorage.setItem("notification_permission_asked", "true");
                  setShowPermissionModal(false);
                }}
              >
                <Text style={[styles.buttonText, { color: theme.text }]}>
                  Not Now
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, { backgroundColor: theme.accent }]}
                onPress={async () => {
                  await requestPermissionAndRegister();
                  setShowPermissionModal(false);
                }}
              >
                <Text style={styles.buttonText}>Allow</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  return { expoPushToken, PermissionModal, checkPermissionStatus };
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalBox: {
    width: "90%",
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    marginTop: 10,
    textAlign: "center",
  },
  modalMessage: {
    fontSize: 14,
    textAlign: "center",
    marginVertical: 10,
    lineHeight: 20,
  },
  modalButtons: {
    flexDirection: "row",
    marginTop: 20,
    gap: 15,
    width: "100%",
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
  },
});