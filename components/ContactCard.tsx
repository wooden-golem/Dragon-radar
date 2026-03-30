/**
 * ContactCard
 * A list item for displaying a trusted contact with their status,
 * online/offline indicator, and quick-action buttons.
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { Colors, Spacing, Radius, Typography } from '../constants/theme';
import type { Contact } from '../types';

interface Props {
  contact: Contact;
  isOnline?: boolean;
  isSharing?: boolean;       // they are currently sharing their location with me
  onRequestLocation?: () => void;
  onPress?: () => void;
  onToggleFavourite?: () => void;
}

export default function ContactCard({
  contact,
  isOnline,
  isSharing,
  onRequestLocation,
  onPress,
  onToggleFavourite,
}: Props) {
  const initials = contact.displayName
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.75}>
      {/* Avatar */}
      <View style={[styles.avatar, { borderColor: contact.energyColor }]}>
        <Text style={[styles.initials, { color: contact.energyColor }]}>{initials}</Text>
        {/* Online dot */}
        {isOnline !== undefined && (
          <View
            style={[
              styles.onlineDot,
              { backgroundColor: isOnline ? Colors.statusActive : Colors.statusOffline },
            ]}
          />
        )}
      </View>

      {/* Info */}
      <View style={styles.info}>
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>{contact.displayName}</Text>
          {contact.isFavorite && (
            <Text style={styles.starIcon}>★</Text>
          )}
        </View>
        <Text style={styles.handle}>@{contact.username}</Text>
        {isSharing && (
          <View style={styles.sharingBadge}>
            <View style={styles.sharingDot} />
            <Text style={styles.sharingText}>Sharing location</Text>
          </View>
        )}
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        {contact.status === 'active' && onRequestLocation && !isSharing && (
          <TouchableOpacity style={styles.radarButton} onPress={onRequestLocation}>
            <Text style={styles.radarButtonText}>📡</Text>
          </TouchableOpacity>
        )}
        {onToggleFavourite && (
          <TouchableOpacity onPress={onToggleFavourite} style={styles.starButton}>
            <Text
              style={[
                styles.starButtonText,
                contact.isFavorite && { color: Colors.accentYellow },
              ]}
            >
              {contact.isFavorite ? '★' : '☆'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.backgroundCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderCard,
    marginBottom: Spacing.sm,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.backgroundSurface,
    marginRight: Spacing.md,
  },
  initials: {
    fontSize: Typography.fontSize.md,
    fontWeight: Typography.fontWeight.bold,
    letterSpacing: 1,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.backgroundCard,
  },
  info: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  name: {
    color: Colors.textPrimary,
    fontSize: Typography.fontSize.base,
    fontWeight: Typography.fontWeight.semibold,
    flex: 1,
  },
  starIcon: {
    color: Colors.accentYellow,
    fontSize: 12,
  },
  handle: {
    color: Colors.textMuted,
    fontSize: Typography.fontSize.sm,
    marginTop: 2,
  },
  sharingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  sharingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.statusActive,
  },
  sharingText: {
    color: Colors.statusActive,
    fontSize: Typography.fontSize.xs,
    fontWeight: Typography.fontWeight.medium,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  radarButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.radarGreenFaint,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarButtonText: { fontSize: 16 },
  starButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  starButtonText: {
    fontSize: 20,
    color: Colors.textMuted,
  },
});
