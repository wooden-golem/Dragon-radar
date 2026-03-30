/**
 * Push Notification service
 * Uses Expo Notifications + Firebase Cloud Messaging (FCM).
 */

import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { updateUserProfile } from './auth';
import type { PushNotificationPayload } from '../types';

// Configure default notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

// ─── Registration ─────────────────────────────────────────────────────────────

export async function registerForPushNotifications(
  userId: string,
): Promise<string | null> {
  if (!Device.isDevice) {
    console.warn('[Notifications] Push notifications require a physical device.');
    return null;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return null;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('location-requests', {
      name: 'Location Requests',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#00ff88',
      sound: 'default',
    });

    await Notifications.setNotificationChannelAsync('emergency', {
      name: 'Emergency Alerts',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 500, 200, 500],
      lightColor: '#ff2244',
      sound: 'default',
    });
  }

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;

  const token = (
    await Notifications.getExpoPushTokenAsync({ projectId })
  ).data;

  // Persist the token on the user's Firestore doc so Cloud Functions can reach them
  await updateUserProfile(userId, { fcmToken: token });

  return token;
}

// ─── Local Notification Helpers ───────────────────────────────────────────────

export async function showLocationRequestNotification(
  requesterName: string,
  requestId: string,
): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: '📡 Location Request',
      body: `${requesterName} wants to find you on Dragon Radar`,
      data: { type: 'location_request', requestId } satisfies Partial<PushNotificationPayload>,
      sound: 'default',
      categoryIdentifier: 'location-request',
    },
    trigger: null, // immediate
  });
}

export async function showRequestApprovedNotification(
  contactName: string,
): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: '✅ Request Approved',
      body: `${contactName} allowed you to see their location`,
      sound: 'default',
    },
    trigger: null,
  });
}

export async function showEmergencyNotification(
  senderName: string,
): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: '🆘 Emergency Alert',
      body: `${senderName} has activated emergency mode`,
      sound: 'default',
      priority: Notifications.AndroidNotificationPriority.MAX,
    },
    trigger: null,
  });
}

// ─── Notification Response Handler ───────────────────────────────────────────

export function subscribeToNotificationResponse(
  handler: (response: Notifications.NotificationResponse) => void,
): () => void {
  const sub = Notifications.addNotificationResponseReceivedListener(handler);
  return () => sub.remove();
}

export function subscribeToForegroundNotifications(
  handler: (notification: Notifications.Notification) => void,
): () => void {
  const sub = Notifications.addNotificationReceivedListener(handler);
  return () => sub.remove();
}

// ─── Action Categories ────────────────────────────────────────────────────────

/** Register interactive notification buttons (iOS). */
export async function registerNotificationCategories(): Promise<void> {
  await Notifications.setNotificationCategoryAsync('location-request', [
    {
      identifier: 'APPROVE_ONCE',
      buttonTitle: 'Allow Once',
      options: { opensAppToForeground: true },
    },
    {
      identifier: 'APPROVE_1H',
      buttonTitle: 'Allow 1 Hour',
      options: { opensAppToForeground: false },
    },
    {
      identifier: 'DENY',
      buttonTitle: 'Deny',
      options: { opensAppToForeground: false, isDestructive: true },
    },
  ]);
}
