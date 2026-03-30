/**
 * Radar Home Screen
 * The primary screen — a Dragon Radar-style scanner showing approved contacts
 * as pulsing signals, with toggle between radar and map view.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Alert,
  RefreshControl,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as ExpoLocation from 'expo-location';
import { router } from 'expo-router';

import RadarScanner from '../../components/RadarScanner';
import RadarDot from '../../components/RadarDot';
import SharingStatusBar from '../../components/SharingStatusBar';
import LocationRequestModal from '../../components/LocationRequestModal';
import EmergencyButton from '../../components/EmergencyButton';

import { useAuthStore } from '../../store/authStore';
import { useLocationStore } from '../../store/locationStore';
import { useContactsStore } from '../../store/contactsStore';

import {
  requestForegroundPermission,
  uploadLocation,
  subscribeToContactLocation,
  subscribeToActiveSessions,
  subscribeToInboundRequests,
  endSharingSession,
  haversineDistance,
  bearing,
  formatDistance,
} from '../../services/location';
import { subscribeToContacts } from '../../services/contacts';

import { Colors, Spacing, Radius, Typography } from '../../constants/theme';
import type { RadarContact, LocationRequest } from '../../types';

const { width: SCREEN_W } = Dimensions.get('window');
const RADAR_SIZE = Math.min(SCREEN_W - Spacing.screenPadding * 2, 340);

export default function RadarScreen() {
  const { user } = useAuthStore();
  const {
    myLocation, setMyLocation,
    activeSessions, setActiveSessions,
    inboundRequests, setInboundRequests,
    contactLocations, setContactLocation,
    radarContacts, setRadarContacts,
    viewMode, setViewMode,
  } = useLocationStore();
  const { contacts, setContacts } = useContactsStore();

  const [activeRequest, setActiveRequest] = useState<LocationRequest | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);

  const locationWatchRef = useRef<ExpoLocation.LocationSubscription | null>(null);
  const contactUnsubscribers = useRef<Map<string, () => void>>(new Map());

  // ── Own location ──────────────────────────────────────────────────────────

  useEffect(() => {
    let mounted = true;

    async function startTracking() {
      const granted = await requestForegroundPermission();
      if (!granted) {
        setLocationError('Location permission is required to use Dragon Radar.');
        return;
      }

      const sub = await ExpoLocation.watchPositionAsync(
        {
          accuracy: ExpoLocation.Accuracy.Balanced,
          timeInterval: 5000,
          distanceInterval: 10,
        },
        (loc) => {
          if (!mounted) return;
          const live = {
            userId: user!.id,
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
            accuracy: loc.coords.accuracy ?? undefined,
            heading: loc.coords.heading ?? undefined,
            speed: loc.coords.speed ?? undefined,
            updatedAt: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0, toDate: () => new Date() },
          };
          setMyLocation(live);
          // Only upload if actively sharing
          if (activeSessions.length > 0) {
            uploadLocation(user!.id, loc.coords);
          }
        },
      );

      if (mounted) locationWatchRef.current = sub;
    }

    if (user) startTracking();
    return () => {
      mounted = false;
      locationWatchRef.current?.remove();
    };
  }, [user?.id]);

  // ── Contacts subscription ─────────────────────────────────────────────────

  useEffect(() => {
    if (!user) return;
    return subscribeToContacts(user.id, setContacts);
  }, [user?.id]);

  // ── Active sessions ───────────────────────────────────────────────────────

  useEffect(() => {
    if (!user) return;
    return subscribeToActiveSessions(user.id, setActiveSessions);
  }, [user?.id]);

  // ── Inbound requests ──────────────────────────────────────────────────────

  useEffect(() => {
    if (!user) return;
    return subscribeToInboundRequests(user.id, (requests) => {
      setInboundRequests(requests);
      // Surface the most recent pending request as a modal
      if (requests.length > 0 && !activeRequest) {
        setActiveRequest(requests[0]);
      }
    });
  }, [user?.id]);

  // ── Watch contact locations ───────────────────────────────────────────────

  useEffect(() => {
    const activeContacts = contacts.filter((c) => c.status === 'active');

    // Subscribe to any new contacts
    for (const c of activeContacts) {
      if (!contactUnsubscribers.current.has(c.userId)) {
        const unsub = subscribeToContactLocation(c.userId, (loc) => {
          setContactLocation(c.userId, loc);
        });
        contactUnsubscribers.current.set(c.userId, unsub);
      }
    }

    // Unsubscribe contacts that are no longer active
    const activeIds = new Set(activeContacts.map((c) => c.userId));
    for (const [id, unsub] of contactUnsubscribers.current) {
      if (!activeIds.has(id)) {
        unsub();
        contactUnsubscribers.current.delete(id);
      }
    }

    return () => {
      contactUnsubscribers.current.forEach((u) => u());
      contactUnsubscribers.current.clear();
    };
  }, [contacts]);

  // ── Compute radar positions ───────────────────────────────────────────────

  useEffect(() => {
    if (!myLocation) return;

    const computed: RadarContact[] = [];

    for (const c of contacts) {
      if (c.status !== 'active') continue;
      const loc = contactLocations[c.userId];
      if (!loc) continue;

      const dist = haversineDistance(
        myLocation.latitude, myLocation.longitude,
        loc.latitude, loc.longitude,
      );
      const brg = bearing(
        myLocation.latitude, myLocation.longitude,
        loc.latitude, loc.longitude,
      );

      // Normalise distance to 0-1 radar scale (max 5 km)
      const MAX_RADAR_DIST = 5000;
      const normDist = Math.min(dist / MAX_RADAR_DIST, 1);
      const brgRad = ((brg - 90) * Math.PI) / 180;

      computed.push({
        contact: c,
        location: loc,
        distance: dist,
        bearing: brg,
        radarX: normDist * Math.cos(brgRad),
        radarY: normDist * Math.sin(brgRad),
      });
    }

    setRadarContacts(computed);
  }, [myLocation, contacts, contactLocations]);

  // ── Stop all sharing ──────────────────────────────────────────────────────

  async function handleStopAllSharing() {
    if (!user) return;
    Alert.alert(
      'Stop Sharing',
      'Stop sharing your location with all contacts?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Stop All',
          style: 'destructive',
          onPress: async () => {
            for (const session of activeSessions) {
              await endSharingSession(session.id, user.id);
            }
          },
        },
      ],
    );
  }

  // ── UI ────────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <LinearGradient
        colors={[Colors.backgroundMid, Colors.background]}
        style={StyleSheet.absoluteFill}
      />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>DRAGON RADAR</Text>
            <Text style={styles.headerSubtitle}>
              {radarContacts.length > 0
                ? `${radarContacts.length} signal${radarContacts.length > 1 ? 's' : ''} detected`
                : 'Scanning…'}
            </Text>
          </View>
          {/* View toggle */}
          <View style={styles.viewToggle}>
            <TouchableOpacity
              style={[styles.toggleBtn, viewMode === 'radar' && styles.toggleBtnActive]}
              onPress={() => setViewMode('radar')}
            >
              <Text style={[styles.toggleText, viewMode === 'radar' && styles.toggleTextActive]}>
                Radar
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.toggleBtn, viewMode === 'map' && styles.toggleBtnActive]}
              onPress={() => setViewMode('map')}
            >
              <Text style={[styles.toggleText, viewMode === 'map' && styles.toggleTextActive]}>
                Map
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Sharing status */}
        <SharingStatusBar sessions={activeSessions} onStopAll={handleStopAllSharing} />

        {/* Location error */}
        {locationError && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{locationError}</Text>
          </View>
        )}

        {/* Radar */}
        {viewMode === 'radar' && (
          <View style={styles.radarWrapper}>
            <RadarScanner size={RADAR_SIZE} isScanning>
              {radarContacts.map((rc) => (
                <RadarDot
                  key={rc.contact.id}
                  radarContact={rc}
                  radarSize={RADAR_SIZE}
                  onPress={(rc) =>
                    router.push({
                      pathname: '/modals/contact-detail',
                      params: { contactId: rc.contact.id },
                    })
                  }
                />
              ))}
            </RadarScanner>

            {/* Range rings legend */}
            <View style={styles.legend}>
              {['1.25 km', '2.5 km', '3.75 km', '5 km'].map((label, i) => (
                <Text key={i} style={styles.legendItem}>{label}</Text>
              ))}
            </View>
          </View>
        )}

        {/* Detected contacts list */}
        {radarContacts.length > 0 && (
          <View style={styles.signalsList}>
            <Text style={styles.sectionLabel}>DETECTED SIGNALS</Text>
            {radarContacts.map((rc) => (
              <TouchableOpacity
                key={rc.contact.id}
                style={styles.signalRow}
                onPress={() =>
                  router.push({
                    pathname: '/modals/contact-detail',
                    params: { contactId: rc.contact.id },
                  })
                }
              >
                <View style={[styles.signalDot, { backgroundColor: rc.contact.energyColor }]} />
                <View style={styles.signalInfo}>
                  <Text style={styles.signalName}>{rc.contact.displayName}</Text>
                  <Text style={styles.signalDist}>{formatDistance(rc.distance)}</Text>
                </View>
                <Text style={styles.signalBearing}>{Math.round(rc.bearing)}°</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Emergency button */}
        <View style={styles.emergencySection}>
          <EmergencyButton
            onActivate={() =>
              Alert.alert(
                'Emergency Mode',
                'Your live location will be shared with all trusted contacts until you deactivate.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Activate', style: 'destructive', onPress: () => {} },
                ],
              )
            }
          />
        </View>
      </ScrollView>

      {/* Inbound location request modal */}
      <LocationRequestModal
        request={activeRequest}
        onDismiss={() => setActiveRequest(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    paddingHorizontal: Spacing.screenPadding,
    paddingBottom: Spacing.xxl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
  },
  headerTitle: {
    color: Colors.radarGreen,
    fontSize: Typography.fontSize.xl,
    fontWeight: Typography.fontWeight.bold,
    letterSpacing: Typography.letterSpacing.widest,
  },
  headerSubtitle: {
    color: Colors.textMuted,
    fontSize: Typography.fontSize.sm,
    marginTop: 2,
    letterSpacing: Typography.letterSpacing.wide,
  },
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: Colors.backgroundCard,
    borderRadius: Radius.full,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.borderCard,
  },
  toggleBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  toggleBtnActive: {
    backgroundColor: Colors.radarGreenFaint,
    borderWidth: 1,
    borderColor: Colors.borderActive,
  },
  toggleText: {
    color: Colors.textMuted,
    fontSize: Typography.fontSize.sm,
  },
  toggleTextActive: {
    color: Colors.radarGreen,
    fontWeight: Typography.fontWeight.semibold,
  },
  errorBanner: {
    backgroundColor: 'rgba(255,68,68,0.1)',
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.statusDenied,
    marginBottom: Spacing.md,
  },
  errorText: {
    color: Colors.statusDenied,
    fontSize: Typography.fontSize.sm,
  },
  radarWrapper: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: RADAR_SIZE,
    marginTop: Spacing.sm,
  },
  legendItem: {
    color: Colors.textMuted,
    fontSize: Typography.fontSize.xs,
  },
  signalsList: {
    marginBottom: Spacing.lg,
  },
  sectionLabel: {
    color: Colors.textMuted,
    fontSize: Typography.fontSize.xs,
    fontWeight: Typography.fontWeight.bold,
    letterSpacing: Typography.letterSpacing.widest,
    marginBottom: Spacing.sm,
  },
  signalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.backgroundCard,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.borderCard,
  },
  signalDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: Spacing.md,
  },
  signalInfo: { flex: 1 },
  signalName: {
    color: Colors.textPrimary,
    fontSize: Typography.fontSize.base,
    fontWeight: Typography.fontWeight.medium,
  },
  signalDist: {
    color: Colors.textMuted,
    fontSize: Typography.fontSize.sm,
    marginTop: 2,
  },
  signalBearing: {
    color: Colors.radarGreenDim,
    fontSize: Typography.fontSize.sm,
    fontWeight: Typography.fontWeight.bold,
  },
  emergencySection: {
    marginTop: Spacing.md,
  },
});
