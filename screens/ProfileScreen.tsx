import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert,
  TextInput, ActivityIndicator, Modal, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AuthService } from '../services/authService';
import { api } from '../lib/api';
import { useTheme, useThemeContext, ThemeColors } from '../contexts/ThemeContext';
import { SkeletonProfile } from '../components/SkeletonLoader';

const STATUS_COLORS: Record<string, string> = {
  planning: '#F59E0B',
  confirmed: '#10B981',
  ongoing: '#3B82F6',
  completed: '#6B7280',
};

export default function ProfileScreen({ navigation }: any) {
  const theme = useTheme();
  const { toggle } = useThemeContext();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [userTrips, setUserTrips] = useState<any[]>([]);
  const [stats, setStats] = useState({ total: 0, upcoming: 0, completed: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [rewardsPoints, setRewardsPoints] = useState(0);

  const LEVELS = [
    { name: 'Bronze', min: 0, color: '#CD7F32' },
    { name: 'Silver', min: 500, color: '#9CA3AF' },
    { name: 'Gold', min: 1500, color: '#F59E0B' },
    { name: 'Platinum', min: 3000, color: '#8B5CF6' },
  ];
  const currentLevel = [...LEVELS].reverse().find(l => rewardsPoints >= l.min) || LEVELS[0];

  // Edit profile modal
  const [editModal, setEditModal] = useState(false);
  const [editFullName, setEditFullName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [saving, setSaving] = useState(false);

  // Info modals
  const [privacyModal, setPrivacyModal] = useState(false);
  const [helpModal, setHelpModal] = useState(false);
  const [paymentModal, setPaymentModal] = useState(false);

  const getDisplayName = (u: any, p: any) => {
    if (p?.full_name) return p.full_name;
    if (u?.name) return u.name;
    const email = u?.email || '';
    if (!email) return 'Traveler';
    return email.split('@')[0]
      .replace(/[._-]+/g, ' ')
      .split(' ')
      .filter(Boolean)
      .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  };

  const load = useCallback(async () => {
    try {
      const currentUser = await AuthService.getUser();
      setUser(currentUser);

      if (!currentUser) return;

      const [profileRes, tripsRes, alertsRes, docsRes] = await Promise.all([
        api.post('/api/profile/init', {}).catch(() => ({ data: null })),
        api.get('/api/trips?limit=20').catch(() => ({ data: null })),
        api.get('/api/price-alerts').catch(() => ({ data: null })),
        api.get('/api/documents').catch(() => ({ data: null })),
      ]);

      if (profileRes.data?.data?.profile) setProfile(profileRes.data.data.profile);

      const trips = tripsRes.data?.data?.trips || [];
      setUserTrips(trips.slice(0, 5));
      setStats({
        total: trips.length,
        upcoming: trips.filter((t: any) => t.status === 'planning' || t.status === 'confirmed').length,
        completed: trips.filter((t: any) => t.status === 'completed').length,
      });
      const alerts = alertsRes.data?.data?.alerts?.length || 0;
      const docs = docsRes.data?.data?.documents?.length || 0;
      const pts = trips.length * 100 + alerts * 150 + docs * 50;
      setRewardsPoints(pts);
    } catch (e) {
      console.error('Profile load error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openEdit = () => {
    setEditFullName(profile?.full_name || '');
    setEditPhone(profile?.phone || '');
    setEditBio(profile?.bio || '');
    setEditLocation(profile?.location || '');
    setEditModal(true);
  };

  const saveProfile = async () => {
    setSaving(true);
    const res = await api.put('/api/profile', {
      full_name: editFullName.trim() || null,
      phone: editPhone.trim() || null,
      bio: editBio.trim() || null,
      location: editLocation.trim() || null,
    });
    setSaving(false);
    if (res.error) { Alert.alert('Error', res.error.message); return; }
    if (res.data?.data?.profile) setProfile(res.data.data.profile);
    setEditModal(false);
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: () => AuthService.signOut() },
    ]);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <SkeletonProfile />
      </SafeAreaView>
    );
  }

  const displayName = getDisplayName(user, profile);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.avatarContainer}>
            <Text style={styles.avatarText}>{displayName.charAt(0).toUpperCase()}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.displayName}>{displayName}</Text>
            <Text style={styles.email}>{user?.email}</Text>
            <View style={styles.levelBadge}>
              <Ionicons name="trophy" size={12} color={currentLevel.color} />
              <Text style={[styles.levelBadgeText, { color: currentLevel.color }]}>{currentLevel.name} Member · {rewardsPoints} pts</Text>
            </View>
            {profile?.location && (
              <View style={styles.locationRow}>
                <Ionicons name="location-outline" size={13} color="rgba(255,255,255,0.8)" />
                <Text style={styles.locationText}>{profile.location}</Text>
              </View>
            )}
          </View>
          <TouchableOpacity onPress={openEdit} style={styles.editBtn}>
            <Ionicons name="create-outline" size={20} color="white" />
          </TouchableOpacity>
        </View>

        {profile?.bio ? (
          <View style={styles.bioCard}>
            <Text style={styles.bioText}>{profile.bio}</Text>
          </View>
        ) : null}

        {/* Stats */}
        <View style={styles.statsCard}>
          <View style={styles.stat}>
            <Text style={styles.statNum}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total Trips</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statNum}>{stats.upcoming}</Text>
            <Text style={styles.statLabel}>Upcoming</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statNum}>{stats.completed}</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
        </View>

        {/* Recent Trips */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>My Trips</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Plan')}>
              <Text style={styles.seeAll}>+ New Trip</Text>
            </TouchableOpacity>
          </View>

          {userTrips.length > 0 ? (
            userTrips.map((trip: any) => (
              <TouchableOpacity
                key={trip.id}
                style={styles.tripItem}
                onPress={() => navigation.getParent()?.navigate('TripDetail', { tripId: trip.id })}
              >
                <View style={styles.tripIconWrap}>
                  <Ionicons name="airplane-outline" size={20} color="#0066CC" />
                </View>
                <View style={styles.tripInfo}>
                  <Text style={styles.tripTitle} numberOfLines={1}>{trip.name || trip.title}</Text>
                  <Text style={styles.tripDestination} numberOfLines={1}>{trip.destination}</Text>
                </View>
                <View style={[styles.tripStatusBadge, { backgroundColor: (STATUS_COLORS[trip.status] || '#6B7280') + '20' }]}>
                  <Text style={[styles.tripStatusText, { color: STATUS_COLORS[trip.status] || '#6B7280' }]}>
                    {trip.status}
                  </Text>
                </View>
              </TouchableOpacity>
            ))
          ) : (
            <TouchableOpacity style={styles.createTripCard} onPress={() => navigation.navigate('Plan')}>
              <Ionicons name="sparkles-outline" size={24} color="#0066CC" />
              <Text style={styles.createTripText}>Plan Your First Trip</Text>
              <Text style={styles.createTripSub}>Let AI find perfect stays for your dream trip</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Tools */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>My Travel</Text>
          {[
            { icon: 'receipt-outline', label: 'My Bookings', action: () => navigation.getParent()?.navigate('BookingHistory'), color: '#0066CC' },
            { icon: 'trophy-outline', label: 'Rewards & Achievements', action: () => navigation.getParent()?.navigate('Rewards'), color: '#F59E0B' },
            { icon: 'heart-outline', label: 'Saved Properties', action: () => navigation.navigate('Explore'), color: '#EF4444' },
            { icon: 'folder-outline', label: 'Travel Documents', action: () => navigation.getParent()?.navigate('Documents'), color: '#3B82F6' },
            { icon: 'people-outline', label: 'Group Trips', action: () => navigation.getParent()?.navigate('GroupTrip'), color: '#10B981' },
            { icon: 'notifications-outline', label: 'Price Alerts', action: () => navigation.getParent()?.navigate('PriceAlerts'), color: '#8B5CF6' },
            { icon: 'earth-outline', label: 'Destination Guide', action: () => navigation.getParent()?.navigate('DestinationGuide'), color: '#0066CC' },
            { icon: 'bag-outline', label: 'Smart Packing', action: () => navigation.getParent()?.navigate('SmartPacking'), color: '#EC4899' },
            { icon: 'warning-outline', label: 'Emergency Info', action: () => navigation.getParent()?.navigate('EmergencyInfo'), color: '#DC2626' },
            { icon: 'chatbubble-outline', label: 'Language Phrasebook', action: () => navigation.getParent()?.navigate('Phrasebook'), color: '#7C3AED' },
          ].map(item => (
            <TouchableOpacity key={item.label} style={styles.menuItem} onPress={item.action}>
              <Ionicons name={item.icon as any} size={20} color={item.color} style={styles.menuIcon} />
              <Text style={styles.menuText}>{item.label}</Text>
              <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
            </TouchableOpacity>
          ))}
        </View>

        {/* Account */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          {[
            { icon: 'person-outline', label: 'Edit Profile', action: openEdit },
            { icon: 'notifications-outline', label: 'Notifications', action: () => navigation.getParent()?.navigate('NotificationSettings') },
            { icon: 'shield-checkmark-outline', label: 'Privacy', action: () => setPrivacyModal(true) },
            { icon: 'card-outline', label: 'Payment Methods', action: () => setPaymentModal(true) },
            { icon: 'help-circle-outline', label: 'Help & Support', action: () => setHelpModal(true) },
            { icon: 'document-text-outline', label: 'Legal', action: () => navigation.getParent()?.navigate('Legal') },
          ].map(item => (
            <TouchableOpacity key={item.label} style={styles.menuItem} onPress={item.action}>
              <Ionicons name={item.icon as any} size={20} color={theme.textSub} style={styles.menuIcon} />
              <Text style={styles.menuText}>{item.label}</Text>
              <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
            </TouchableOpacity>
          ))}
          {/* Dark mode toggle */}
          <TouchableOpacity style={styles.menuItem} onPress={toggle}>
            <Ionicons name={theme.isDark ? 'moon' : 'sunny-outline'} size={20} color={theme.isDark ? '#8B5CF6' : '#F59E0B'} style={styles.menuIcon} />
            <Text style={styles.menuText}>{theme.isDark ? 'Dark Mode' : 'Light Mode'}</Text>
            <View style={[styles.toggleTrack, theme.isDark && styles.toggleTrackOn]}>
              <View style={[styles.toggleThumb, theme.isDark && styles.toggleThumbOn]} />
            </View>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color="#EF4444" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.footerText}>TravelGenius v1.0.0</Text>
          <Text style={styles.footerSub}>Your AI Travel Companion</Text>
        </View>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal visible={editModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setEditModal(false)}>
              <Text style={styles.modalCancel}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Edit Profile</Text>
            <TouchableOpacity onPress={saveProfile} disabled={saving}>
              {saving ? <ActivityIndicator size="small" color="#0066CC" /> : <Text style={styles.modalSave}>Save</Text>}
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalBody}>
            {[
              { label: 'Full Name', value: editFullName, setter: setEditFullName, placeholder: 'Your name' },
              { label: 'Phone', value: editPhone, setter: setEditPhone, placeholder: '+1 234 567 8900', keyboard: 'phone-pad' as const },
              { label: 'Location', value: editLocation, setter: setEditLocation, placeholder: 'e.g. New York, USA' },
              { label: 'Bio', value: editBio, setter: setEditBio, placeholder: 'Tell us about yourself...', multiline: true },
            ].map(f => (
              <View key={f.label} style={styles.formField}>
                <Text style={styles.formLabel}>{f.label}</Text>
                <TextInput
                  style={[styles.formInput, f.multiline && { height: 100, textAlignVertical: 'top' }]}
                  value={f.value}
                  onChangeText={f.setter}
                  placeholder={f.placeholder}
                  placeholderTextColor="#9CA3AF"
                  keyboardType={f.keyboard || 'default'}
                  multiline={!!f.multiline}
                />
              </View>
            ))}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Privacy Policy Modal */}
      <Modal visible={privacyModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setPrivacyModal(false)}>
              <Text style={styles.modalCancel}>Close</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Privacy Policy</Text>
            <View style={{ width: 48 }} />
          </View>
          <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
            {[
              {
                icon: 'shield-checkmark-outline' as const,
                title: 'Data We Collect',
                body: 'We collect your email, name, and travel preferences to personalise your experience. Trip and booking data you enter is stored securely and never sold to third parties.',
              },
              {
                icon: 'server-outline' as const,
                title: 'How We Use It',
                body: 'Your data is used solely to power TravelGenius features: trip planning, price alerts, booking history, and AI recommendations. We do not share personal data with advertisers.',
              },
              {
                icon: 'people-outline' as const,
                title: 'Third-Party Services',
                body: 'We integrate with Amadeus (flight & hotel data), Stripe (payments), and Supabase (secure database). Each operates under its own privacy policy and industry-standard encryption.',
              },
              {
                icon: 'notifications-outline' as const,
                title: 'Push Notifications',
                body: 'If enabled, we send price-drop alerts and trip reminders. You can disable these at any time in Settings → Notifications.',
              },
              {
                icon: 'trash-outline' as const,
                title: 'Data Deletion',
                body: 'You may request full deletion of your account and associated data by contacting us at privacy@travelgenius.app. Deletion is processed within 30 days.',
              },
              {
                icon: 'lock-closed-outline' as const,
                title: 'Security',
                body: 'All data is encrypted in transit (TLS 1.3) and at rest (AES-256). Passwords are hashed with bcrypt and never stored in plain text.',
              },
            ].map(s => (
              <View key={s.title} style={styles.infoSection}>
                <View style={styles.infoIconWrap}>
                  <Ionicons name={s.icon} size={20} color="#0066CC" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.infoTitle}>{s.title}</Text>
                  <Text style={styles.infoBody}>{s.body}</Text>
                </View>
              </View>
            ))}
            <Text style={styles.infoFooter}>Last updated: June 2026 · privacy@travelgenius.app</Text>
            <View style={{ height: 40 }} />
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Help & Support Modal */}
      <Modal visible={helpModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setHelpModal(false)}>
              <Text style={styles.modalCancel}>Close</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Help & Support</Text>
            <View style={{ width: 48 }} />
          </View>
          <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
            <View style={styles.helpBanner}>
              <Ionicons name="chatbubble-ellipses-outline" size={28} color="white" />
              <View style={{ flex: 1 }}>
                <Text style={styles.helpBannerTitle}>We're here to help</Text>
                <Text style={styles.helpBannerSub}>Average response time: under 2 hours</Text>
              </View>
            </View>

            <Text style={styles.faqHeading}>Frequently Asked Questions</Text>
            {[
              { q: 'How do I create a trip?', a: 'Tap the + Plan button at the bottom of the screen, fill in your destination and dates, and tap "Create Trip".' },
              { q: 'How do price alerts work?', a: 'Open any property on the Explore screen and tap "Track Price". We check prices daily and notify you when your target is reached.' },
              { q: 'Can I book flights through the app?', a: 'Yes — go to the Flights tab from the Home screen, search your route, and tap "Book Now" on any result to complete the booking.' },
              { q: 'How do I add travel documents?', a: 'Go to Profile → Travel Documents. Tap the + button, choose the document type (passport, visa, ticket, etc.), and fill in the details.' },
              { q: 'How do I cancel or change a booking?', a: 'Go to Profile → My Bookings, find the booking, and tap "Manage". Cancellation terms depend on the property or airline policy.' },
              { q: 'Is my payment information secure?', a: 'Yes. Payments are handled by Stripe, a PCI-DSS Level 1 certified provider. We never store your card number on our servers.' },
              { q: 'How do I delete my account?', a: 'Email us at privacy@travelgenius.app with the subject "Account Deletion Request" and we\'ll process it within 30 days.' },
            ].map(item => (
              <View key={item.q} style={styles.faqItem}>
                <View style={styles.faqQ}>
                  <Ionicons name="help-circle" size={18} color="#0066CC" />
                  <Text style={styles.faqQText}>{item.q}</Text>
                </View>
                <Text style={styles.faqA}>{item.a}</Text>
              </View>
            ))}

            <Text style={styles.faqHeading}>Contact Us</Text>
            {[
              { icon: 'mail-outline' as const, label: 'Email Support', value: 'support@travelgenius.app', color: '#0066CC' },
              { icon: 'chatbubble-outline' as const, label: 'Live Chat', value: 'Available in-app · Mon–Fri 9am–6pm', color: '#10B981' },
              { icon: 'globe-outline' as const, label: 'Help Centre', value: 'help.travelgenius.app', color: '#7C3AED' },
            ].map(c => (
              <View key={c.label} style={styles.contactRow}>
                <View style={[styles.contactIcon, { backgroundColor: c.color + '15' }]}>
                  <Ionicons name={c.icon} size={20} color={c.color} />
                </View>
                <View>
                  <Text style={styles.contactLabel}>{c.label}</Text>
                  <Text style={styles.contactValue}>{c.value}</Text>
                </View>
              </View>
            ))}
            <View style={{ height: 40 }} />
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Payment Methods Modal */}
      <Modal visible={paymentModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setPaymentModal(false)}>
              <Text style={styles.modalCancel}>Close</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Payment Methods</Text>
            <View style={{ width: 48 }} />
          </View>
          <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
            <View style={styles.paymentEmpty}>
              <View style={styles.paymentEmptyIcon}>
                <Ionicons name="card-outline" size={40} color="#CBD5E1" />
              </View>
              <Text style={styles.paymentEmptyTitle}>No cards saved</Text>
              <Text style={styles.paymentEmptySub}>Add a card to speed up checkout when booking flights and hotels.</Text>
              <TouchableOpacity style={styles.addCardBtn}>
                <Ionicons name="add" size={18} color="white" />
                <Text style={styles.addCardText}>Add Card</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.paymentInfoBox}>
              <Ionicons name="lock-closed" size={16} color="#10B981" />
              <Text style={styles.paymentInfoText}>
                Payments are processed by <Text style={{ fontWeight: '700' }}>Stripe</Text> — PCI-DSS Level 1 certified. Your card details are never stored on our servers.
              </Text>
            </View>

            <Text style={styles.faqHeading}>Accepted Methods</Text>
            {[
              { icon: 'card-outline' as const, label: 'Visa / Mastercard / Amex' },
              { icon: 'phone-portrait-outline' as const, label: 'Apple Pay & Google Pay' },
              { icon: 'wallet-outline' as const, label: 'PayPal' },
            ].map(m => (
              <View key={m.label} style={styles.paymentMethodRow}>
                <Ionicons name={m.icon} size={20} color="#64748B" />
                <Text style={styles.paymentMethodText}>{m.label}</Text>
                <Ionicons name="checkmark-circle" size={18} color="#10B981" />
              </View>
            ))}
            <View style={{ height: 40 }} />
          </ScrollView>
        </SafeAreaView>
      </Modal>

    </SafeAreaView>
  );
}

function createStyles(t: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: t.background },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { backgroundColor: t.primary, paddingTop: 20, paddingBottom: 28, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center' },
    avatarContainer: { width: 68, height: 68, borderRadius: 34, backgroundColor: 'rgba(255,255,255,0.25)', justifyContent: 'center', alignItems: 'center', marginRight: 14 },
    avatarText: { fontSize: 26, fontWeight: 'bold', color: 'white' },
    profileInfo: { flex: 1 },
    displayName: { fontSize: 20, fontWeight: 'bold', color: 'white' },
    email: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
    locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
    locationText: { fontSize: 12, color: 'rgba(255,255,255,0.8)' },
    editBtn: { padding: 8, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 8 },
    levelBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 5, backgroundColor: 'rgba(255,255,255,0.15)', alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 },
    levelBadgeText: { fontSize: 11, fontWeight: '700' },
    bioCard: { backgroundColor: t.card, marginHorizontal: 16, marginTop: 12, borderRadius: 12, padding: 16, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
    bioText: { fontSize: 14, color: t.textSub, lineHeight: 20 },
    statsCard: { backgroundColor: t.card, marginHorizontal: 16, marginTop: 12, borderRadius: 14, flexDirection: 'row', paddingVertical: 20, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, elevation: 2 },
    stat: { flex: 1, alignItems: 'center' },
    statNum: { fontSize: 26, fontWeight: 'bold', color: t.text },
    statLabel: { fontSize: 12, color: t.textSub, marginTop: 4 },
    statDivider: { width: 1, backgroundColor: t.border },
    section: { backgroundColor: t.card, marginHorizontal: 16, marginTop: 12, borderRadius: 14, padding: 18, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
    sectionTitle: { fontSize: 17, fontWeight: 'bold', color: t.text },
    seeAll: { fontSize: 14, color: t.primary, fontWeight: '600' },
    tripItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: t.borderLight },
    tripIconWrap: { width: 44, height: 44, borderRadius: 22, backgroundColor: t.primaryLight, justifyContent: 'center', alignItems: 'center' },
    tripInfo: { flex: 1 },
    tripTitle: { fontSize: 15, fontWeight: '600', color: t.text },
    tripDestination: { fontSize: 13, color: t.textSub, marginTop: 2 },
    tripStatusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
    tripStatusText: { fontSize: 11, fontWeight: '600', textTransform: 'capitalize' },
    createTripCard: { alignItems: 'center', paddingVertical: 28, gap: 8, backgroundColor: t.surfaceAlt, borderRadius: 12 },
    createTripText: { fontSize: 17, fontWeight: 'bold', color: t.primary },
    createTripSub: { fontSize: 13, color: t.textSub, textAlign: 'center' },
    menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: t.borderLight },
    menuIcon: { marginRight: 14 },
    menuText: { flex: 1, fontSize: 15, color: t.text },
    logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: t.isDark ? 'rgba(239,68,68,0.15)' : '#FEF2F2', marginHorizontal: 16, marginTop: 12, paddingVertical: 16, borderRadius: 12 },
    logoutText: { color: '#EF4444', fontSize: 16, fontWeight: '600' },
    footer: { alignItems: 'center', paddingVertical: 28 },
    footerText: { fontSize: 13, color: t.textMuted },
    footerSub: { fontSize: 11, color: t.textMuted, marginTop: 2 },
    modal: { flex: 1, backgroundColor: t.background },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: t.border, backgroundColor: t.surface },
    modalTitle: { fontSize: 17, fontWeight: 'bold', color: t.text },
    modalCancel: { fontSize: 16, color: t.textSub },
    modalSave: { fontSize: 16, color: t.primary, fontWeight: '600' },
    modalBody: { padding: 20 },
    formField: { marginBottom: 20 },
    formLabel: { fontSize: 13, fontWeight: '600', color: t.textSub, marginBottom: 8 },
    formInput: { backgroundColor: t.input, borderWidth: 1, borderColor: t.inputBorder, borderRadius: 10, padding: 14, fontSize: 15, color: t.text },
    toggleTrack: { width: 44, height: 24, borderRadius: 12, backgroundColor: t.border, justifyContent: 'center', paddingHorizontal: 2 },
    toggleTrackOn: { backgroundColor: '#7C3AED' },
    toggleThumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: 'white', alignSelf: 'flex-start' },
    toggleThumbOn: { alignSelf: 'flex-end' },

    // Privacy modal
    infoSection: { flexDirection: 'row', gap: 12, marginBottom: 20 } as const,
    infoIconWrap: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center', marginTop: 2 } as const,
    infoTitle: { fontSize: 14, fontWeight: '600' as const, color: t.text, marginBottom: 4 },
    infoBody: { fontSize: 13, color: t.textSub, lineHeight: 20 },
    infoFooter: { fontSize: 11, color: t.textSub, textAlign: 'center' as const, marginTop: 8 },

    // Help modal
    helpBanner: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 14, backgroundColor: '#0066CC', borderRadius: 14, padding: 16, marginBottom: 24 },
    helpBannerTitle: { fontSize: 15, fontWeight: '700' as const, color: 'white' },
    helpBannerSub: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
    faqHeading: { fontSize: 13, fontWeight: '700' as const, color: t.textSub, textTransform: 'uppercase' as const, letterSpacing: 0.8, marginBottom: 10, marginTop: 4 },
    faqItem: { backgroundColor: t.card, borderRadius: 12, padding: 14, marginBottom: 8 },
    faqQ: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8, marginBottom: 6 },
    faqQText: { fontSize: 14, fontWeight: '600' as const, color: t.text, flex: 1 },
    faqA: { fontSize: 13, color: t.textSub, lineHeight: 19, paddingLeft: 26 },
    contactRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 14, backgroundColor: t.card, borderRadius: 12, padding: 14, marginBottom: 8 },
    contactIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center' as const, justifyContent: 'center' as const },
    contactLabel: { fontSize: 13, fontWeight: '600' as const, color: t.text },
    contactValue: { fontSize: 12, color: t.textSub, marginTop: 2 },

    // Payment modal
    paymentEmpty: { alignItems: 'center' as const, paddingVertical: 32 },
    paymentEmptyIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: t.card, alignItems: 'center' as const, justifyContent: 'center' as const, marginBottom: 16 },
    paymentEmptyTitle: { fontSize: 17, fontWeight: '700' as const, color: t.text, marginBottom: 6 },
    paymentEmptySub: { fontSize: 13, color: t.textSub, textAlign: 'center' as const, maxWidth: 260, lineHeight: 19, marginBottom: 20 },
    addCardBtn: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 6, backgroundColor: '#0066CC', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
    addCardText: { fontSize: 15, fontWeight: '600' as const, color: 'white' },
    paymentInfoBox: { flexDirection: 'row' as const, alignItems: 'flex-start' as const, gap: 10, backgroundColor: '#ECFDF5', borderRadius: 12, padding: 14, marginBottom: 20 },
    paymentInfoText: { fontSize: 13, color: '#065F46', lineHeight: 19, flex: 1 },
    paymentMethodRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12, backgroundColor: t.card, borderRadius: 12, padding: 14, marginBottom: 8 },
    paymentMethodText: { fontSize: 14, color: t.text, flex: 1 },
  });
}
