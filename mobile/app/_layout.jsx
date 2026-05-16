import { Stack } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import SafeScreen from "../components/SafeScreen";
import AppAuthRedirect from "../services/AppAuthRedirect";
import { setupNotificationChannel } from "../services/notifications";
import AlarmModal from "../components/AlarmModal";

// Helper to get notifee safely
const getNotifee = () => {
  try {
    return require("@notifee/react-native").default;
  } catch (e) {
    return null;
  }
};

const getNotifeeConstants = () => {
  try {
    return require("@notifee/react-native");
  } catch (e) {
    return { EventType: {} };
  }
};

// Check if Notifee is available (will be false in Expo Go)
const isNotifeeAvailable = !!getNotifee()?.requestPermission;

if (isNotifeeAvailable) {
  getNotifee().onBackgroundEvent(async ({ type, detail }) => {
    console.log("Background event:", type, detail);
  });
}

export default function RootLayout() {
  const [activeAlarm, setActiveAlarm] = useState(null);

  useEffect(() => {
    if (!isNotifeeAvailable) {
      console.warn("Notifee is not available. Please use a development build.");
      return;
    }

    async function initNotifications() {
      const notifee = getNotifee();
      if (!notifee) return;

      // 1. Setup Channel (Android only)
      await setupNotificationChannel();

      // 2. Request Permissions using Notifee & Expo
      const notifeeSettings = await notifee.requestPermission();
      if (notifeeSettings.authorizationStatus === 0) {
        console.warn('Failed to get push token for push notification!');
      }

      // 3. Check if app opened via an alarm
      const initialNotification = await notifee.getInitialNotification();
      if (initialNotification?.notification?.data?.isAlarm) {
        setActiveAlarm({
          ...initialNotification.notification,
          data: initialNotification.notification.data
        });
      }
    }

    initNotifications();

    // 4. Listen for foreground alarming
    const { EventType } = getNotifeeConstants();
    const unsubscribe = getNotifee().onForegroundEvent(({ type, detail }) => {
      if (
        (type === EventType.DELIVERED || type === EventType.PRESS || type === EventType.ACTION_PRESS) &&
        detail.notification?.data?.isAlarm
      ) {
        setActiveAlarm({
          ...detail.notification,
          data: detail.notification.data
        });
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  return (
    <SafeAreaProvider>
      <SafeScreen>
        <AppAuthRedirect />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="(admin-stack)" />
        </Stack>
        <AlarmModal notification={activeAlarm} onDismiss={() => setActiveAlarm(null)} />
      </SafeScreen>
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}
