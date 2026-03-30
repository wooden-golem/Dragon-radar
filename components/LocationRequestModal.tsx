/**
 * LocationRequestModal
 * Shown when an incoming location request arrives.
 * The user can allow once, allow for a timed period, always allow, or deny.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Animated,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Spacing, Radius, Typography } from '../constants/theme';
import type { LocationRequest, SessionTimer } from '../types';
import { SESSION_TIMERS } from '../types';
import { respondToLocationRequest } from '../services/location';
import { useAuthStore } from '../store/authStore';

interface Props {
  request: LocationRequest | null;
  onDismiss: () => void;
}

export default function LocationRequestModal({ request, onDismiss }: Props) {
  const { user } = useAuthStore();
  const [selectedTimer, setSelectedTimer] = useState<SessionTimer>(SESSION_TIMERS[0]);
  const [isLoading, setIsLoading] = useState(false);

  if (!request || !user) return null;

  async function handleDecision(decision: 'approved' | 'denied') {
    if (!request || !user) return;
    setIsLoading(true);
    try {
      await respondToLocationRequest(
        request.id,
        user.id,
        user.displayName,
        request.requesterId,
        decision,
        decision === 'approved' ? (selectedTimer.seconds ? 'timed' : 'always') : 'denied',
        decision === 'approved' ? selectedTimer : undefined,
      );
    } finally {
      setIsLoading(false);
      onDismiss();
    }
  }

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={onDismiss}
    >
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <LinearGradient
            colors={[Colors.backgroundCard, Colors.backgroundSurface]}
            style={styles.gradient}
          >
            {/* Header */}
            <View style={styles.header}>
              <View style={styles.radarIcon}>
                <Text style={styles.radarIconText}>📡</Text>
              </View>
              <Text style={styles.title}>Location Request</Text>
              <Text style={styles.subtitle}>
                <Text style={styles.requesterName}>{request.requesterName}</Text>
                {' '}wants to find you on Dragon Radar
              </Text>
              <Text style={styles.handle}>@{request.requesterUsername}</Text>
            </View>

            {/* Timer selection */}
            <Text style={styles.sectionLabel}>ALLOW FOR</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.timerRow}
            >
              {SESSION_TIMERS.map((t) => (
                <TouchableOpacity
                  key={t.label}
                  style={[
                    styles.timerChip,
                    selectedTimer.label === t.label && styles.timerChipSelected,
                  ]}
                  onPress={() => setSelectedTimer(t)}
                >
                  <Text
                    style={[
                      styles.timerChipText,
                      selectedTimer.label === t.label && styles.timerChipTextSelected,
                    ]}
                  >
                    {t.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Privacy note */}
            <View style={styles.privacyNote}>
              <Text style={styles.privacyIcon}>🔒</Text>
              <Text style={styles.privacyText}>
                You can stop sharing at any time from the Radar screen.
                Your location is only shared with this contact.
              </Text>
            </View>

            {/* Action buttons */}
            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.denyButton}
                onPress={() => handleDecision('denied')}
                disabled={isLoading}
              >
                <Text style={styles.denyButtonText}>Deny</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.approveButton}
                onPress={() => handleDecision('approved')}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color={Colors.textInverse} />
                ) : (
                  <Text style={styles.approveButtonText}>Allow</Text>
                )}
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.overlayModal,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    overflow: 'hidden',
  },
  gradient: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  header: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  radarIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.radarGreenFaint,
    borderWidth: 1,
    borderColor: Colors.borderActive,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  radarIconText: {
    fontSize: 26,
  },
  title: {
    color: Colors.radarGreen,
    fontSize: Typography.fontSize.xl,
    fontWeight: Typography.fontWeight.bold,
    letterSpacing: Typography.letterSpacing.wide,
    marginBottom: Spacing.sm,
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.fontSize.base,
    textAlign: 'center',
  },
  requesterName: {
    color: Colors.textPrimary,
    fontWeight: Typography.fontWeight.semibold,
  },
  handle: {
    color: Colors.textMuted,
    fontSize: Typography.fontSize.sm,
    marginTop: 4,
  },
  sectionLabel: {
    color: Colors.textMuted,
    fontSize: Typography.fontSize.xs,
    fontWeight: Typography.fontWeight.bold,
    letterSpacing: Typography.letterSpacing.widest,
    marginBottom: Spacing.sm,
  },
  timerRow: {
    gap: Spacing.sm,
    paddingBottom: Spacing.md,
  },
  timerChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    backgroundColor: Colors.backgroundSurface,
  },
  timerChipSelected: {
    borderColor: Colors.radarGreen,
    backgroundColor: Colors.radarGreenFaint,
  },
  timerChipText: {
    color: Colors.textSecondary,
    fontSize: Typography.fontSize.sm,
  },
  timerChipTextSelected: {
    color: Colors.radarGreen,
    fontWeight: Typography.fontWeight.semibold,
  },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: Colors.backgroundSurface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.borderCard,
  },
  privacyIcon: { fontSize: 14 },
  privacyText: {
    flex: 1,
    color: Colors.textMuted,
    fontSize: Typography.fontSize.sm,
    lineHeight: 18,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  denyButton: {
    flex: 1,
    height: 50,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.statusDenied,
    alignItems: 'center',
    justifyContent: 'center',
  },
  denyButtonText: {
    color: Colors.statusDenied,
    fontSize: Typography.fontSize.md,
    fontWeight: Typography.fontWeight.semibold,
  },
  approveButton: {
    flex: 2,
    height: 50,
    borderRadius: Radius.lg,
    backgroundColor: Colors.radarGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  approveButtonText: {
    color: Colors.textInverse,
    fontSize: Typography.fontSize.md,
    fontWeight: Typography.fontWeight.bold,
    letterSpacing: Typography.letterSpacing.wide,
  },
});
