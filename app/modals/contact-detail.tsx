/**
 * Contact Detail Modal
 * Shows a contact's current status, location (if shared), and management options.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useContactsStore } from '../../store/contactsStore';
import { useLocationStore } from '../../store/locationStore';
import { useAuthStore } from '../../store/authStore';
import { sendLocationRequest } from '../../services/location';
import { blockContact, removeContact, toggleFavourite } from '../../services/contacts';
import { formatDistance, bearing } from '../../services/location';
import { Colors, Spacing, Radius, Typography } from '../../constants/theme';

export default function ContactDetailModal() {
  const { contactId } = useLocalSearchParams<{ contactId: string }>();
  const { contacts } = useContactsStore();
  const { user } = useAuthStore();
  const { contactLocations, myLocation } = useLocationStore();
  const [isRequesting, setIsRequesting] = useState(false);

  const contact = contacts.find((c) => c.id === contactId);
  if (!contact || !user) return null;

  const location = contactLocations[contact.userId];
  const distance = location && myLocation
    ? formatDistance(
        Math.round(
          (haversineDistance ?? (() => 0))(
            myLocation.latitude, myLocation.longitude,
            location.latitude, location.longitude,
          ),
        ),
      )
    : null;

  // Distance calculation inline (to avoid circular imports)
  function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
    const R = 6_371_000;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  const initials = contact.displayName
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  async function handleRequestLocation() {
    setIsRequesting(true);
    try {
      const { error } = await sendLocationRequest(
        user!.id, user!.displayName, user!.username, contact!.userId,
      );
      if (error) Alert.alert('Error', error);
      else Alert.alert('Request Sent', `${contact!.displayName} will be notified.`);
    } finally {
      setIsRequesting(false);
    }
  }

  function handleBlock() {
    Alert.alert(
      'Block Contact',
      `Block ${contact.displayName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          style: 'destructive',
          onPress: async () => {
            await blockContact(user.id, contact.id, user.displayName, contact.userId);
            router.back();
          },
        },
      ],
    );
  }

  function handleRemove() {
    Alert.alert(
      'Remove Contact',
      `Remove ${contact.displayName} from your trusted contacts?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            await removeContact(user.id, contact.id);
            router.back();
          },
        },
      ],
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <LinearGradient
        colors={[Colors.backgroundSurface, Colors.background]}
        style={StyleSheet.absoluteFill}
      />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Handle bar */}
        <View style={styles.handle} />

        {/* Avatar */}
        <View style={styles.avatarSection}>
          <View style={[styles.avatar, { borderColor: contact.energyColor }]}>
            <Text style={[styles.initials, { color: contact.energyColor }]}>{initials}</Text>
            {location && (
              <View style={styles.liveIndicator}>
                <View style={styles.liveDot} />
              </View>
            )}
          </View>
          <Text style={styles.name}>{contact.displayName}</Text>
          <Text style={styles.handle}>@{contact.username}</Text>
          {contact.isFavorite && <Text style={styles.favouriteLabel}>★ Favourite</Text>}
        </View>

        {/* Location status */}
        <View style={styles.locationCard}>
          {location ? (
            <>
              <View style={styles.locationHeader}>
                <View style={styles.liveBadge}>
                  <View style={styles.liveBadgeDot} />
                  <Text style={styles.liveBadgeText}>LIVE</Text>
                </View>
                <Text style={styles.locationTitle}>Location Active</Text>
              </View>
              {distance && (
                <Text style={styles.locationDistance}>{distance} away</Text>
              )}
            </>
          ) : (
            <View style={styles.noLocation}>
              <Text style={styles.noLocationIcon}>📡</Text>
              <Text style={styles.noLocationText}>Location not shared</Text>
              <Text style={styles.noLocationSub}>
                Send a request to see their location on your radar.
              </Text>
            </View>
          )}
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          {!location && (
            <TouchableOpacity
              style={styles.primaryAction}
              onPress={handleRequestLocation}
              disabled={isRequesting}
            >
              <Text style={styles.primaryActionText}>
                {isRequesting ? 'Sending…' : '📡  Request Location'}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.secondaryAction}
            onPress={() => toggleFavourite(user.id, contact.id, !contact.isFavorite)}
          >
            <Text style={styles.secondaryActionText}>
              {contact.isFavorite ? '★  Remove from Favourites' : '☆  Add to Favourites'}
            </Text>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity style={styles.dangerAction} onPress={handleBlock}>
            <Text style={styles.dangerActionText}>🚷  Block Contact</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.dangerAction} onPress={handleRemove}>
            <Text style={styles.dangerActionText}>🗑️  Remove Contact</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.closeBtn} onPress={() => router.back()}>
          <Text style={styles.closeBtnText}>Close</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.backgroundSurface },
  scroll: { paddingHorizontal: Spacing.screenPadding, paddingBottom: Spacing.xxl },
  handle: {
    alignSelf: 'center',
    width: 40, height: 4,
    backgroundColor: Colors.borderCard,
    borderRadius: 2,
    marginTop: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  avatarSection: { alignItems: 'center', marginBottom: Spacing.xl },
  avatar: {
    width: 80, height: 80, borderRadius: 40, borderWidth: 3,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.backgroundCard, marginBottom: Spacing.md,
  },
  initials: { fontSize: Typography.fontSize.xxl, fontWeight: Typography.fontWeight.bold },
  liveIndicator: {
    position: 'absolute', bottom: 2, right: 2,
    width: 16, height: 16, borderRadius: 8,
    backgroundColor: Colors.backgroundSurface,
    alignItems: 'center', justifyContent: 'center',
  },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.statusActive },
  name: {
    color: Colors.textPrimary, fontSize: Typography.fontSize.xxl,
    fontWeight: Typography.fontWeight.bold,
  },
  handle: { color: Colors.textMuted, fontSize: Typography.fontSize.base, marginTop: 4 },
  favouriteLabel: { color: Colors.accentYellow, fontSize: Typography.fontSize.sm, marginTop: 4 },
  locationCard: {
    backgroundColor: Colors.backgroundCard,
    borderRadius: Radius.xl, padding: Spacing.lg,
    borderWidth: 1, borderColor: Colors.borderCard,
    marginBottom: Spacing.lg, minHeight: 100,
    justifyContent: 'center',
  },
  locationHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.sm },
  liveBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(0,255,136,0.12)',
    paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: Radius.full, borderWidth: 1, borderColor: Colors.borderActive,
  },
  liveBadgeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.statusActive },
  liveBadgeText: {
    color: Colors.radarGreen, fontSize: Typography.fontSize.xs,
    fontWeight: Typography.fontWeight.bold, letterSpacing: 1,
  },
  locationTitle: { color: Colors.textPrimary, fontSize: Typography.fontSize.base, fontWeight: Typography.fontWeight.medium },
  locationDistance: { color: Colors.textMuted, fontSize: Typography.fontSize.sm },
  noLocation: { alignItems: 'center' },
  noLocationIcon: { fontSize: 32, marginBottom: Spacing.sm },
  noLocationText: { color: Colors.textPrimary, fontSize: Typography.fontSize.base, fontWeight: Typography.fontWeight.medium },
  noLocationSub: { color: Colors.textMuted, fontSize: Typography.fontSize.sm, textAlign: 'center', marginTop: 4, lineHeight: 18 },
  actions: { gap: Spacing.sm, marginBottom: Spacing.lg },
  primaryAction: {
    backgroundColor: Colors.radarGreen, borderRadius: Radius.lg,
    height: 52, alignItems: 'center', justifyContent: 'center',
  },
  primaryActionText: { color: Colors.textInverse, fontSize: Typography.fontSize.base, fontWeight: Typography.fontWeight.bold },
  secondaryAction: {
    backgroundColor: Colors.backgroundCard, borderRadius: Radius.lg,
    height: 52, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: Colors.borderCard,
  },
  secondaryActionText: { color: Colors.textPrimary, fontSize: Typography.fontSize.base },
  divider: { height: 1, backgroundColor: Colors.borderCard, marginVertical: Spacing.xs },
  dangerAction: {
    backgroundColor: Colors.backgroundCard, borderRadius: Radius.lg,
    height: 52, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,68,68,0.2)',
  },
  dangerActionText: { color: Colors.statusDenied, fontSize: Typography.fontSize.base },
  closeBtn: {
    alignItems: 'center', padding: Spacing.md,
  },
  closeBtnText: { color: Colors.textMuted, fontSize: Typography.fontSize.base },
});
