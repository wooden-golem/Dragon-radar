/**
 * Settings Screen
 * Privacy controls, profile management, and app configuration.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useAuthStore } from '../../store/authStore';
import { signOut, updateUserProfile } from '../../services/auth';
import { Colors, Spacing, Radius, Typography } from '../../constants/theme';

interface SettingRowProps {
  icon: string;
  label: string;
  sublabel?: string;
  value?: boolean;
  onToggle?: (v: boolean) => void;
  onPress?: () => void;
  destructive?: boolean;
  showArrow?: boolean;
}

function SettingRow({
  icon, label, sublabel, value, onToggle, onPress, destructive, showArrow,
}: SettingRowProps) {
  return (
    <TouchableOpacity
      style={styles.row}
      onPress={onPress}
      disabled={!onPress && !onToggle}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={styles.rowIcon}>
        <Text style={styles.rowIconText}>{icon}</Text>
      </View>
      <View style={styles.rowContent}>
        <Text style={[styles.rowLabel, destructive && styles.destructiveText]}>{label}</Text>
        {sublabel && <Text style={styles.rowSublabel}>{sublabel}</Text>}
      </View>
      {onToggle !== undefined && (
        <Switch
          value={value}
          onValueChange={onToggle}
          trackColor={{ false: Colors.backgroundSurface, true: Colors.radarGreen }}
          thumbColor={value ? '#fff' : Colors.textMuted}
        />
      )}
      {showArrow && <Text style={styles.arrow}>›</Text>}
    </TouchableOpacity>
  );
}

function SectionHeader({ title }: { title: string }) {
  return <Text style={styles.sectionHeader}>{title}</Text>;
}

export default function SettingsScreen() {
  const { user, setUser } = useAuthStore();

  const [isDiscoverable, setIsDiscoverable] = useState(user?.isDiscoverable ?? true);
  const [isSharingEnabled, setIsSharingEnabled] = useState(
    user?.isLocationSharingEnabled ?? true,
  );

  async function toggleDiscoverable(value: boolean) {
    if (!user) return;
    setIsDiscoverable(value);
    await updateUserProfile(user.id, { isDiscoverable: value });
  }

  async function toggleSharingEnabled(value: boolean) {
    if (!user) return;
    setIsSharingEnabled(value);
    await updateUserProfile(user.id, { isLocationSharingEnabled: value });
  }

  async function handleSignOut() {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          setUser(null);
          router.replace('/auth/login');
        },
      },
    ]);
  }

  function handleDeleteAccount() {
    Alert.alert(
      'Delete Account',
      'This will permanently delete your account and all location history. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Account',
          style: 'destructive',
          onPress: () => {
            // In production: call a cloud function to delete user data + auth account
            Alert.alert('Account deletion request submitted.');
          },
        },
      ],
    );
  }

  if (!user) return null;

  const initials = user.displayName
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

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
          <Text style={styles.title}>SETTINGS</Text>
        </View>

        {/* Profile card */}
        <View style={styles.profileCard}>
          <View style={[styles.profileAvatar, { borderColor: user.energyColor }]}>
            <Text style={[styles.profileInitials, { color: user.energyColor }]}>
              {initials}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{user.displayName}</Text>
            <Text style={styles.profileHandle}>@{user.username}</Text>
            <Text style={styles.profileEmail}>{user.email}</Text>
          </View>
          <View style={[styles.energyDot, { backgroundColor: user.energyColor }]} />
        </View>

        {/* Privacy */}
        <SectionHeader title="PRIVACY" />
        <View style={styles.section}>
          <SettingRow
            icon="🔍"
            label="Discoverable"
            sublabel="Allow others to find you by username"
            value={isDiscoverable}
            onToggle={toggleDiscoverable}
          />
          <View style={styles.divider} />
          <SettingRow
            icon="📡"
            label="Location Sharing"
            sublabel="Allow contacts to request your location"
            value={isSharingEnabled}
            onToggle={toggleSharingEnabled}
          />
        </View>

        {/* Location */}
        <SectionHeader title="LOCATION" />
        <View style={styles.section}>
          <SettingRow
            icon="📍"
            label="Location Permissions"
            sublabel="Manage system location access"
            onPress={() => {}}
            showArrow
          />
          <View style={styles.divider} />
          <SettingRow
            icon="🗺️"
            label="Default View"
            sublabel="Radar"
            onPress={() => {}}
            showArrow
          />
        </View>

        {/* Notifications */}
        <SectionHeader title="NOTIFICATIONS" />
        <View style={styles.section}>
          <SettingRow
            icon="🔔"
            label="Location Requests"
            sublabel="Get notified when a contact wants to find you"
            value
            onToggle={() => {}}
          />
          <View style={styles.divider} />
          <SettingRow
            icon="🆘"
            label="Emergency Alerts"
            sublabel="Always on — cannot be disabled"
            value
          />
        </View>

        {/* Privacy info */}
        <View style={styles.privacyInfo}>
          <Text style={styles.privacyInfoIcon}>🔒</Text>
          <Text style={styles.privacyInfoText}>
            Dragon Radar never tracks your location without your explicit consent.
            No IP-based tracking is used. You can revoke any sharing session at any time.
            All data is encrypted in transit and at rest.
          </Text>
        </View>

        {/* Account */}
        <SectionHeader title="ACCOUNT" />
        <View style={styles.section}>
          <SettingRow
            icon="📤"
            label="Export My Data"
            sublabel="Download a copy of your activity log"
            onPress={() => {}}
            showArrow
          />
          <View style={styles.divider} />
          <SettingRow
            icon="🚪"
            label="Sign Out"
            onPress={handleSignOut}
            showArrow
          />
          <View style={styles.divider} />
          <SettingRow
            icon="🗑️"
            label="Delete Account"
            sublabel="Permanently remove all data"
            onPress={handleDeleteAccount}
            destructive
            showArrow
          />
        </View>

        {/* Version */}
        <Text style={styles.version}>Dragon Radar v1.0.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingHorizontal: Spacing.screenPadding, paddingBottom: Spacing.xxl },
  header: { marginTop: Spacing.md, marginBottom: Spacing.lg },
  title: {
    color: Colors.radarGreen,
    fontSize: Typography.fontSize.xl,
    fontWeight: Typography.fontWeight.bold,
    letterSpacing: Typography.letterSpacing.widest,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.backgroundCard,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.borderCard,
  },
  profileAvatar: {
    width: 60, height: 60, borderRadius: 30, borderWidth: 2,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.backgroundSurface, marginRight: Spacing.md,
  },
  profileInitials: {
    fontSize: Typography.fontSize.xl,
    fontWeight: Typography.fontWeight.bold,
  },
  profileInfo: { flex: 1 },
  profileName: {
    color: Colors.textPrimary,
    fontSize: Typography.fontSize.lg,
    fontWeight: Typography.fontWeight.semibold,
  },
  profileHandle: { color: Colors.textMuted, fontSize: Typography.fontSize.sm, marginTop: 2 },
  profileEmail: { color: Colors.textMuted, fontSize: Typography.fontSize.xs, marginTop: 2 },
  energyDot: {
    width: 12, height: 12, borderRadius: 6,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8, shadowRadius: 4, elevation: 4,
  },
  sectionHeader: {
    color: Colors.textMuted,
    fontSize: Typography.fontSize.xs,
    fontWeight: Typography.fontWeight.bold,
    letterSpacing: Typography.letterSpacing.widest,
    marginBottom: Spacing.sm,
    marginTop: Spacing.sm,
  },
  section: {
    backgroundColor: Colors.backgroundCard,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.borderCard,
    marginBottom: Spacing.md,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    minHeight: 56,
  },
  rowIcon: {
    width: 34, height: 34, borderRadius: 8,
    backgroundColor: Colors.backgroundSurface,
    alignItems: 'center', justifyContent: 'center', marginRight: Spacing.md,
  },
  rowIconText: { fontSize: 16 },
  rowContent: { flex: 1 },
  rowLabel: {
    color: Colors.textPrimary,
    fontSize: Typography.fontSize.base,
    fontWeight: Typography.fontWeight.medium,
  },
  destructiveText: { color: Colors.statusDenied },
  rowSublabel: { color: Colors.textMuted, fontSize: Typography.fontSize.xs, marginTop: 2 },
  arrow: { color: Colors.textMuted, fontSize: 20 },
  divider: {
    height: 1,
    backgroundColor: Colors.borderCard,
    marginLeft: Spacing.md + 34 + Spacing.md,
  },
  privacyInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: Colors.radarGreenFaint,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  privacyInfoIcon: { fontSize: 14 },
  privacyInfoText: {
    flex: 1,
    color: Colors.radarGreenDim,
    fontSize: Typography.fontSize.xs,
    lineHeight: 18,
  },
  version: {
    color: Colors.textMuted,
    fontSize: Typography.fontSize.xs,
    textAlign: 'center',
    marginTop: Spacing.lg,
    letterSpacing: Typography.letterSpacing.wide,
  },
});
