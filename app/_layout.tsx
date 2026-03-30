/**
 * Root layout
 * Initialises auth, notifications, and deep-link routing.
 */

import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { Platform } from 'react-native';
import { subscribeToAuthState } from '../services/auth';
import { fetchUserProfile } from '../services/auth';
import { registerForPushNotifications, registerNotificationCategories, subscribeToNotificationResponse } from '../services/notifications';
import { useAuthStore } from '../store/authStore';
import { Colors } from '../constants/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { setUser, setLoading } = useAuthStore();

  useEffect(() => {
    // Watch Firebase auth state
    const unsubAuth = subscribeToAuthState(async (firebaseUser) => {
      if (firebaseUser) {
        const profile = await fetchUserProfile(firebaseUser.uid);
        setUser(profile);

        // Register push notifications
        await registerNotificationCategories();
        await registerForPushNotifications(firebaseUser.uid);
      } else {
        setUser(null);
      }
      SplashScreen.hideAsync();
    });

    // Handle notification taps (deep link into request screen)
    const unsubNotif = subscribeToNotificationResponse((response) => {
      const data = response.notification.request.content.data;
      // Navigation handled by expo-router's linking
    });

    return () => {
      unsubAuth();
      unsubNotif();
    };
  }, []);

  return (
    <>
      <StatusBar style="light" backgroundColor={Colors.background} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Colors.background },
          animation: Platform.OS === 'ios' ? 'default' : 'fade_from_bottom',
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="auth/login" />
        <Stack.Screen name="auth/signup" />
        <Stack.Screen
          name="modals/location-request"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="modals/contact-detail"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
      </Stack>
    </>
  );
}
