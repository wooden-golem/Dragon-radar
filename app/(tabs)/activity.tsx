/**
 * Activity Log Screen
 * Full audit trail of all location requests, approvals, denials, and sharing events.
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuthStore } from '../../store/authStore';
import { subscribeToActivityLog } from '../../services/activity';
import { Colors, Spacing, Radius, Typography } from '../../constants/theme';
import type { ActivityEvent, ActivityEventType } from '../../types';

const EVENT_CONFIG: Record<
  ActivityEventType,
  { icon: string; label: string; color: string }
> = {
  location_requested: { icon: '📡', label: 'Location requested', color: Colors.statusPending },
  location_approved: { icon: '✅', label: 'Location approved', color: Colors.statusActive },
  location_denied: { icon: '🚫', label: 'Location denied', color: Colors.statusDenied },
  location_revoked: { icon: '⛔', label: 'Location access revoked', color: Colors.statusDenied },
  sharing_started: { icon: '📶', label: 'Sharing started', color: Colors.accentBlue },
  sharing_ended: { icon: '📴', label: 'Sharing ended', color: Colors.textMuted },
  contact_added: { icon: '👥', label: 'Contact added', color: Colors.radarGreen },
  contact_blocked: { icon: '🚷', label: 'Contact blocked', color: Colors.statusDenied },
  emergency_activated: { icon: '🆘', label: 'Emergency mode activated', color: Colors.statusEmergency },
};

function formatRelativeTime(event: ActivityEvent): string {
  const ts = (event.createdAt as any)?.toDate?.() ?? new Date();
  const diff = Date.now() - ts.getTime();
  if (diff < 60_000) return 'just now';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
  return ts.toLocaleDateString();
}

function EventRow({ event }: { event: ActivityEvent }) {
  const config = EVENT_CONFIG[event.type] ?? {
    icon: '•',
    label: event.type,
    color: Colors.textMuted,
  };

  const description = event.targetName
    ? `${event.actorName} → ${event.targetName}`
    : event.actorName;

  return (
    <View style={styles.eventRow}>
      <View style={[styles.eventIconBg, { backgroundColor: `${config.color}18` }]}>
        <Text style={styles.eventIcon}>{config.icon}</Text>
      </View>
      <View style={styles.eventBody}>
        <Text style={[styles.eventLabel, { color: config.color }]}>{config.label}</Text>
        <Text style={styles.eventDescription} numberOfLines={1}>{description}</Text>
      </View>
      <Text style={styles.eventTime}>{formatRelativeTime(event)}</Text>
    </View>
  );
}

export default function ActivityScreen() {
  const { user } = useAuthStore();
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setIsLoading(true);
    const unsub = subscribeToActivityLog(user.id, 100, (evts) => {
      setEvents(evts);
      setIsLoading(false);
    });
    return unsub;
  }, [user?.id]);

  // Group events by date
  function groupByDate(events: ActivityEvent[]) {
    const groups: { date: string; events: ActivityEvent[] }[] = [];
    const seen = new Set<string>();

    for (const event of events) {
      const ts = (event.createdAt as any)?.toDate?.() ?? new Date();
      const dateKey = ts.toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      });
      if (!seen.has(dateKey)) {
        seen.add(dateKey);
        groups.push({ date: dateKey, events: [] });
      }
      groups[groups.length - 1].events.push(event);
    }

    return groups;
  }

  const grouped = groupByDate(events);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <LinearGradient
        colors={[Colors.backgroundMid, Colors.background]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>ACTIVITY LOG</Text>
          <Text style={styles.subtitle}>All location events</Text>
        </View>

        {isLoading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={Colors.radarGreen} />
          </View>
        ) : (
          <FlatList
            data={grouped}
            keyExtractor={(g) => g.date}
            renderItem={({ item }) => (
              <View>
                <Text style={styles.dateHeader}>{item.date}</Text>
                {item.events.map((e) => (
                  <EventRow key={e.id} event={e} />
                ))}
              </View>
            )}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Text style={styles.emptyIcon}>📋</Text>
                <Text style={styles.emptyTitle}>No activity yet</Text>
                <Text style={styles.emptyBody}>
                  Location requests, approvals, and sharing events will appear here.
                </Text>
              </View>
            }
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1, paddingHorizontal: Spacing.screenPadding },
  header: { marginTop: Spacing.md, marginBottom: Spacing.lg },
  title: {
    color: Colors.radarGreen,
    fontSize: Typography.fontSize.xl,
    fontWeight: Typography.fontWeight.bold,
    letterSpacing: Typography.letterSpacing.widest,
  },
  subtitle: {
    color: Colors.textMuted,
    fontSize: Typography.fontSize.sm,
    marginTop: 2,
  },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listContent: { paddingBottom: Spacing.xxl },
  dateHeader: {
    color: Colors.textMuted,
    fontSize: Typography.fontSize.xs,
    fontWeight: Typography.fontWeight.bold,
    letterSpacing: Typography.letterSpacing.widest,
    marginBottom: Spacing.sm,
    marginTop: Spacing.md,
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.backgroundCard,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.borderCard,
  },
  eventIconBg: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center',
    marginRight: Spacing.md,
  },
  eventIcon: { fontSize: 16 },
  eventBody: { flex: 1 },
  eventLabel: {
    fontSize: Typography.fontSize.sm,
    fontWeight: Typography.fontWeight.semibold,
  },
  eventDescription: {
    color: Colors.textMuted,
    fontSize: Typography.fontSize.xs,
    marginTop: 2,
  },
  eventTime: {
    color: Colors.textMuted,
    fontSize: Typography.fontSize.xs,
    marginLeft: Spacing.sm,
  },
  empty: { alignItems: 'center', paddingTop: Spacing.xxl },
  emptyIcon: { fontSize: 48, marginBottom: Spacing.md },
  emptyTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.fontSize.lg,
    fontWeight: Typography.fontWeight.semibold,
    marginBottom: Spacing.sm,
  },
  emptyBody: {
    color: Colors.textMuted,
    fontSize: Typography.fontSize.base,
    textAlign: 'center',
    lineHeight: 22,
  },
});
