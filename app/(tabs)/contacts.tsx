/**
 * Contacts Screen
 * Browse trusted contacts, accept pending invites, and search for new contacts.
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';

import ContactCard from '../../components/ContactCard';
import { useAuthStore } from '../../store/authStore';
import { useContactsStore } from '../../store/contactsStore';
import { useLocationStore } from '../../store/locationStore';
import {
  sendContactInvite,
  acceptContactInvite,
  blockContact,
  removeContact,
  toggleFavourite,
  subscribeToContacts,
} from '../../services/contacts';
import { sendLocationRequest } from '../../services/location';
import { searchUsersByUsername } from '../../services/auth';

import { Colors, Spacing, Radius, Typography } from '../../constants/theme';
import type { Contact, User } from '../../types';

type Tab = 'contacts' | 'pending' | 'search';

export default function ContactsScreen() {
  const { user } = useAuthStore();
  const { contacts, pendingInvites, setContacts } = useContactsStore();
  const { contactLocations } = useLocationStore();

  const [tab, setTab] = useState<Tab>('contacts');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    if (!user) return;
    return subscribeToContacts(user.id, setContacts);
  }, [user?.id]);

  // Live search
  useEffect(() => {
    if (!user || !searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const results = await searchUsersByUsername(searchQuery.trim(), user.id);
        setSearchResults(results);
      } finally {
        setIsSearching(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery, user?.id]);

  async function handleInvite(targetUser: User) {
    if (!user) return;
    const { error } = await sendContactInvite(user as unknown as User, targetUser);
    if (error) {
      Alert.alert('Error', error);
    } else {
      Alert.alert('Invite Sent', `Invite sent to ${targetUser.displayName}.`);
    }
  }

  async function handleAcceptInvite(contact: Contact) {
    if (!user) return;
    // Find the mirror record in the other user's contacts
    await acceptContactInvite(user.id, contact.id, contact.userId, '');
  }

  async function handleRequestLocation(contact: Contact) {
    if (!user) return;
    const { error } = await sendLocationRequest(
      user.id,
      user.displayName,
      user.username,
      contact.userId,
    );
    if (error) {
      Alert.alert('Error', error);
    } else {
      Alert.alert(
        'Request Sent',
        `${contact.displayName} will be notified and can choose whether to share their location.`,
      );
    }
  }

  async function handleToggleFavourite(contact: Contact) {
    if (!user) return;
    await toggleFavourite(user.id, contact.id, !contact.isFavorite);
  }

  function handleBlock(contact: Contact) {
    Alert.alert(
      'Block Contact',
      `Block ${contact.displayName}? They won't be able to send you location requests.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          style: 'destructive',
          onPress: () => user && blockContact(user.id, contact.id, user.displayName, contact.userId),
        },
      ],
    );
  }

  const activeContacts = contacts.filter((c) => c.status === 'active');
  const favourites = activeContacts.filter((c) => c.isFavorite);
  const others = activeContacts.filter((c) => !c.isFavorite);

  function renderContact({ item }: { item: Contact }) {
    const isSharing = !!contactLocations[item.userId];
    return (
      <ContactCard
        contact={item}
        isSharing={isSharing}
        onRequestLocation={() => handleRequestLocation(item)}
        onPress={() =>
          router.push({ pathname: '/modals/contact-detail', params: { contactId: item.id } })
        }
        onToggleFavourite={() => handleToggleFavourite(item)}
      />
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <LinearGradient
        colors={[Colors.backgroundMid, Colors.background]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>CONTACTS</Text>
          {pendingInvites.length > 0 && (
            <View style={styles.pendingBadge}>
              <Text style={styles.pendingBadgeText}>{pendingInvites.length}</Text>
            </View>
          )}
        </View>

        {/* Tabs */}
        <View style={styles.tabs}>
          {(['contacts', 'pending', 'search'] as Tab[]).map((t) => (
            <TouchableOpacity
              key={t}
              style={[styles.tabBtn, tab === t && styles.tabBtnActive]}
              onPress={() => setTab(t)}
            >
              <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
                {t === 'pending' && pendingInvites.length > 0
                  ? ` (${pendingInvites.length})`
                  : ''}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Content */}
        {tab === 'contacts' && (
          <FlatList
            data={[...favourites, ...others]}
            keyExtractor={(c) => c.id}
            renderItem={renderContact}
            ListHeaderComponent={
              favourites.length > 0 ? (
                <Text style={styles.sectionHeader}>★ FAVOURITES</Text>
              ) : null
            }
            ListEmptyComponent={
              <View style={styles.empty}>
                <Text style={styles.emptyIcon}>📡</Text>
                <Text style={styles.emptyTitle}>No contacts yet</Text>
                <Text style={styles.emptyBody}>
                  Search for friends by username to add them as trusted contacts.
                </Text>
                <TouchableOpacity
                  style={styles.emptyAction}
                  onPress={() => setTab('search')}
                >
                  <Text style={styles.emptyActionText}>Find Contacts</Text>
                </TouchableOpacity>
              </View>
            }
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        )}

        {tab === 'pending' && (
          <FlatList
            data={pendingInvites}
            keyExtractor={(c) => c.id}
            renderItem={({ item }) => (
              <View style={styles.pendingCard}>
                <View style={[styles.pendingAvatar, { borderColor: item.energyColor }]}>
                  <Text style={[styles.pendingInitials, { color: item.energyColor }]}>
                    {item.displayName.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.pendingInfo}>
                  <Text style={styles.pendingName}>{item.displayName}</Text>
                  <Text style={styles.pendingHandle}>@{item.username}</Text>
                  <Text style={styles.pendingStatus}>
                    {item.status === 'pending_received' ? 'Wants to connect' : 'Invite sent'}
                  </Text>
                </View>
                {item.status === 'pending_received' && (
                  <View style={styles.pendingActions}>
                    <TouchableOpacity
                      style={styles.acceptBtn}
                      onPress={() => handleAcceptInvite(item)}
                    >
                      <Text style={styles.acceptBtnText}>Accept</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.declineBtn}
                      onPress={() => user && removeContact(user.id, item.id)}
                    >
                      <Text style={styles.declineBtnText}>Decline</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Text style={styles.emptyIcon}>✉️</Text>
                <Text style={styles.emptyTitle}>No pending invites</Text>
              </View>
            }
            contentContainerStyle={styles.listContent}
          />
        )}

        {tab === 'search' && (
          <View style={styles.searchContainer}>
            <View style={styles.searchBar}>
              <Text style={styles.searchIcon}>🔍</Text>
              <TextInput
                style={styles.searchInput}
                placeholder="Search by @username"
                placeholderTextColor={Colors.textMuted}
                value={searchQuery}
                onChangeText={setSearchQuery}
                autoCapitalize="none"
                autoCorrect={false}
              />
              {isSearching && <ActivityIndicator color={Colors.radarGreen} size="small" />}
            </View>

            <FlatList
              data={searchResults}
              keyExtractor={(u) => u.id}
              renderItem={({ item }) => {
                const alreadyContact = contacts.some((c) => c.userId === item.id);
                return (
                  <View style={styles.searchResult}>
                    <View style={[styles.searchAvatar, { borderColor: item.energyColor }]}>
                      <Text style={[styles.searchInitials, { color: item.energyColor }]}>
                        {item.displayName.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.searchInfo}>
                      <Text style={styles.searchName}>{item.displayName}</Text>
                      <Text style={styles.searchHandle}>@{item.username}</Text>
                    </View>
                    {!alreadyContact && (
                      <TouchableOpacity
                        style={styles.inviteBtn}
                        onPress={() => handleInvite(item)}
                      >
                        <Text style={styles.inviteBtnText}>+ Add</Text>
                      </TouchableOpacity>
                    )}
                    {alreadyContact && (
                      <Text style={styles.alreadyAdded}>Added ✓</Text>
                    )}
                  </View>
                );
              }}
              contentContainerStyle={styles.listContent}
            />
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1, paddingHorizontal: Spacing.screenPadding },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
  },
  title: {
    color: Colors.radarGreen,
    fontSize: Typography.fontSize.xl,
    fontWeight: Typography.fontWeight.bold,
    letterSpacing: Typography.letterSpacing.widest,
  },
  pendingBadge: {
    backgroundColor: Colors.statusPending,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingBadgeText: { color: Colors.textInverse, fontSize: 11, fontWeight: 'bold' },
  tabs: {
    flexDirection: 'row',
    backgroundColor: Colors.backgroundCard,
    borderRadius: Radius.lg,
    padding: 3,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderCard,
  },
  tabBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: Radius.md },
  tabBtnActive: { backgroundColor: Colors.radarGreenFaint, borderWidth: 1, borderColor: Colors.borderActive },
  tabText: { color: Colors.textMuted, fontSize: Typography.fontSize.sm },
  tabTextActive: { color: Colors.radarGreen, fontWeight: Typography.fontWeight.semibold },
  sectionHeader: {
    color: Colors.accentYellow,
    fontSize: Typography.fontSize.xs,
    fontWeight: Typography.fontWeight.bold,
    letterSpacing: Typography.letterSpacing.widest,
    marginBottom: Spacing.sm,
  },
  listContent: { paddingBottom: Spacing.xxl },
  empty: { alignItems: 'center', paddingTop: Spacing.xxl },
  emptyIcon: { fontSize: 48, marginBottom: Spacing.md },
  emptyTitle: { color: Colors.textPrimary, fontSize: Typography.fontSize.lg, fontWeight: Typography.fontWeight.semibold, marginBottom: Spacing.sm },
  emptyBody: { color: Colors.textMuted, fontSize: Typography.fontSize.base, textAlign: 'center', lineHeight: 22 },
  emptyAction: {
    marginTop: Spacing.lg,
    backgroundColor: Colors.radarGreenFaint,
    borderWidth: 1,
    borderColor: Colors.borderActive,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  emptyActionText: { color: Colors.radarGreen, fontWeight: Typography.fontWeight.semibold },
  pendingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.backgroundCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.borderCard,
  },
  pendingAvatar: {
    width: 44, height: 44, borderRadius: 22, borderWidth: 2,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.backgroundSurface, marginRight: Spacing.md,
  },
  pendingInitials: { fontSize: Typography.fontSize.md, fontWeight: Typography.fontWeight.bold },
  pendingInfo: { flex: 1 },
  pendingName: { color: Colors.textPrimary, fontSize: Typography.fontSize.base, fontWeight: Typography.fontWeight.medium },
  pendingHandle: { color: Colors.textMuted, fontSize: Typography.fontSize.sm },
  pendingStatus: { color: Colors.statusPending, fontSize: Typography.fontSize.xs, marginTop: 2 },
  pendingActions: { gap: 6 },
  acceptBtn: {
    backgroundColor: Colors.radarGreen, borderRadius: Radius.full,
    paddingHorizontal: Spacing.md, paddingVertical: 6,
  },
  acceptBtnText: { color: Colors.textInverse, fontSize: Typography.fontSize.sm, fontWeight: Typography.fontWeight.bold },
  declineBtn: {
    borderWidth: 1, borderColor: Colors.borderSubtle, borderRadius: Radius.full,
    paddingHorizontal: Spacing.md, paddingVertical: 6,
  },
  declineBtnText: { color: Colors.textMuted, fontSize: Typography.fontSize.sm },
  searchContainer: { flex: 1 },
  searchBar: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.backgroundCard,
    borderRadius: Radius.lg, paddingHorizontal: Spacing.md,
    marginBottom: Spacing.md, borderWidth: 1, borderColor: Colors.borderCard,
    height: 48,
  },
  searchIcon: { marginRight: Spacing.sm, fontSize: 16 },
  searchInput: {
    flex: 1, color: Colors.textPrimary, fontSize: Typography.fontSize.base,
  },
  searchResult: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.backgroundCard, borderRadius: Radius.lg,
    padding: Spacing.md, marginBottom: Spacing.sm,
    borderWidth: 1, borderColor: Colors.borderCard,
  },
  searchAvatar: {
    width: 40, height: 40, borderRadius: 20, borderWidth: 2,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.backgroundSurface, marginRight: Spacing.md,
  },
  searchInitials: { fontSize: Typography.fontSize.md, fontWeight: Typography.fontWeight.bold },
  searchInfo: { flex: 1 },
  searchName: { color: Colors.textPrimary, fontSize: Typography.fontSize.base, fontWeight: Typography.fontWeight.medium },
  searchHandle: { color: Colors.textMuted, fontSize: Typography.fontSize.sm },
  inviteBtn: {
    backgroundColor: Colors.radarGreenFaint, borderWidth: 1,
    borderColor: Colors.borderActive, borderRadius: Radius.full,
    paddingHorizontal: Spacing.md, paddingVertical: 6,
  },
  inviteBtnText: { color: Colors.radarGreen, fontSize: Typography.fontSize.sm, fontWeight: Typography.fontWeight.semibold },
  alreadyAdded: { color: Colors.textMuted, fontSize: Typography.fontSize.sm },
});
