/**
 * SharingStatusBar
 * Persistent banner shown when the user is actively sharing their location.
 * Features a one-tap "Stop Sharing" button and a countdown timer.
 */

import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Spacing, Radius, Typography } from '../constants/theme';
import type { LocationSession } from '../types';

interface Props {
  sessions: LocationSession[];
  onStopAll: () => void;
}

function formatTimeLeft(expiresAt?: { toDate: () => Date } | null): string {
  if (!expiresAt) return '∞';
  const diff = expiresAt.toDate().getTime() - Date.now();
  if (diff <= 0) return 'Ending…';
  const m = Math.floor(diff / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  if (m >= 60) return `${Math.floor(m / 60)}h ${m % 60}m`;
  return `${m}m ${s.toString().padStart(2, '0')}s`;
}

export default function SharingStatusBar({ sessions, onStopAll }: Props) {
  const [, setTick] = useState(0);
  const pulseAnim = React.useRef(new Animated.Value(1)).current;

  // Re-render every second for countdown
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  // Pulse animation
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.3, duration: 700, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, []);

  if (sessions.length === 0) return null;

  const soonestExpiry = sessions
    .map((s) => s.expiresAt)
    .filter(Boolean)
    .sort((a, b) => (a!.toDate().getTime() - b!.toDate().getTime()))[0];

  const viewerCount = sessions.length;

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['rgba(0,255,136,0.12)', 'rgba(0,255,136,0.06)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.gradient}
      >
        <View style={styles.left}>
          <Animated.View
            style={[styles.dot, { transform: [{ scale: pulseAnim }] }]}
          />
          <View>
            <Text style={styles.title}>Sharing Location</Text>
            <Text style={styles.subtitle}>
              {viewerCount} contact{viewerCount > 1 ? 's' : ''} •{' '}
              {soonestExpiry ? formatTimeLeft(soonestExpiry as any) : '∞'}
            </Text>
          </View>
        </View>
        <TouchableOpacity style={styles.stopButton} onPress={onStopAll}>
          <Text style={styles.stopText}>Stop</Text>
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: Spacing.screenPadding,
    marginBottom: Spacing.md,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.borderActive,
  },
  gradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.statusActive,
    shadowColor: Colors.statusActive,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 4,
  },
  title: {
    color: Colors.radarGreen,
    fontSize: Typography.fontSize.sm,
    fontWeight: Typography.fontWeight.semibold,
  },
  subtitle: {
    color: Colors.textMuted,
    fontSize: Typography.fontSize.xs,
  },
  stopButton: {
    backgroundColor: Colors.statusDenied,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  stopText: {
    color: '#fff',
    fontSize: Typography.fontSize.sm,
    fontWeight: Typography.fontWeight.bold,
  },
});
