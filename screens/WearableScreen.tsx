import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme, ThemeColors } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';

const FEATURES = [
  {
    icon: 'airplane-outline' as const,
    title: 'Flight Alerts',
    desc: 'Real-time gate changes, delays, and boarding notifications delivered to your wrist.',
    color: '#0066CC',
  },
  {
    icon: 'navigate-outline' as const,
    title: 'Turn-by-Turn Directions',
    desc: 'Haptic navigation prompts while walking. No need to look at your phone.',
    color: '#10B981',
  },
  {
    icon: 'ticket-outline' as const,
    title: 'Digital Boarding Pass',
    desc: 'Scan your watch at the gate. Works with Apple Wallet and Google Wallet.',
    color: '#8B5CF6',
  },
  {
    icon: 'cash-outline' as const,
    title: 'Currency Quick-View',
    desc: 'Raise your wrist to see today\'s exchange rate for your destination currency.',
    color: '#F59E0B',
  },
  {
    icon: 'time-outline' as const,
    title: 'Itinerary Glance',
    desc: 'See your next activity, check-in time, or reservation with a wrist raise.',
    color: '#EF4444',
  },
  {
    icon: 'pulse-outline' as const,
    title: 'Jet Lag Recovery',
    desc: 'Smart hydration and movement reminders to help you adjust to new time zones.',
    color: '#06B6D4',
  },
];

const SUPPORTED_DEVICES = [
  { name: 'Apple Watch', models: 'Series 4 and newer', icon: 'logo-apple' as const, platform: 'iOS' },
  { name: 'Wear OS', models: 'Galaxy Watch 4, Pixel Watch', icon: 'watch-outline' as const, platform: 'Android' },
  { name: 'Fitbit', models: 'Versa 3, Sense', icon: 'fitness-outline' as const, platform: 'Android/iOS' },
];

export default function WearableScreen() {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const showToast = useToast();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Wearable Companion</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.heroIcon}>
            <Ionicons name="watch-outline" size={52} color="#0066CC" />
          </View>
          <Text style={styles.heroTitle}>TravelGenius on Your Wrist</Text>
          <Text style={styles.heroSub}>
            Connect your smartwatch to get the most important travel information without reaching for your phone.
          </Text>
        </View>

        {/* Features */}
        <Text style={styles.sectionTitle}>Watch Features</Text>
        <View style={styles.featureGrid}>
          {FEATURES.map(f => (
            <View key={f.title} style={styles.featureCard}>
              <View style={[styles.featureIcon, { backgroundColor: f.color + '20' }]}>
                <Ionicons name={f.icon} size={24} color={f.color} />
              </View>
              <Text style={styles.featureTitle}>{f.title}</Text>
              <Text style={styles.featureDesc}>{f.desc}</Text>
            </View>
          ))}
        </View>

        {/* Supported devices */}
        <Text style={styles.sectionTitle}>Supported Devices</Text>
        {SUPPORTED_DEVICES.map(d => (
          <View key={d.name} style={styles.deviceCard}>
            <Ionicons name={d.icon} size={28} color={theme.text} />
            <View style={styles.deviceInfo}>
              <Text style={styles.deviceName}>{d.name}</Text>
              <Text style={styles.deviceModels}>{d.models}</Text>
            </View>
            <View style={styles.platformBadge}>
              <Text style={styles.platformText}>{d.platform}</Text>
            </View>
          </View>
        ))}

        {/* How to pair */}
        <View style={styles.pairCard}>
          <Text style={styles.pairTitle}>How to pair</Text>
          {[
            'Download the TravelGenius app on your phone',
            'Open Settings → Wearable → Connect Watch',
            'Follow the on-screen pairing instructions',
            'Open TravelGenius on your watch to finish setup',
          ].map((step, i) => (
            <View key={i} style={styles.pairRow}>
              <View style={styles.pairNum}><Text style={styles.pairNumText}>{i + 1}</Text></View>
              <Text style={styles.pairStep}>{step}</Text>
            </View>
          ))}
        </View>

        <TouchableOpacity style={styles.pairBtn} onPress={() => showToast('Launching wearable pairing…', 'info')}>
          <Ionicons name="bluetooth-outline" size={18} color="white" />
          <Text style={styles.pairBtnText}>Pair Your Watch</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(t: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: t.background },
    header: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: t.border,
    },
    backBtn: { width: 36, height: 36, justifyContent: 'center' },
    headerTitle: { fontSize: 17, fontWeight: '700', color: t.text },
    body: { padding: 16 },
    hero: { alignItems: 'center', paddingVertical: 24, marginBottom: 8 },
    heroIcon: {
      width: 100, height: 100, borderRadius: 50, backgroundColor: '#EFF6FF',
      justifyContent: 'center', alignItems: 'center', marginBottom: 16,
    },
    heroTitle: { fontSize: 22, fontWeight: '800', color: t.text, textAlign: 'center', marginBottom: 10 },
    heroSub: { fontSize: 14, color: t.textSub, textAlign: 'center', lineHeight: 22, paddingHorizontal: 16 },
    sectionTitle: { fontSize: 15, fontWeight: '700', color: t.text, marginBottom: 14, marginTop: 8 },
    featureGrid: { gap: 12, marginBottom: 24 },
    featureCard: {
      backgroundColor: t.card, borderRadius: 14, padding: 14,
      borderWidth: 1, borderColor: t.border,
    },
    featureIcon: {
      width: 46, height: 46, borderRadius: 23,
      justifyContent: 'center', alignItems: 'center', marginBottom: 10,
    },
    featureTitle: { fontSize: 14, fontWeight: '700', color: t.text, marginBottom: 4 },
    featureDesc: { fontSize: 13, color: t.textSub, lineHeight: 19 },
    deviceCard: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      backgroundColor: t.card, borderRadius: 14, padding: 14, marginBottom: 10,
      borderWidth: 1, borderColor: t.border,
    },
    deviceInfo: { flex: 1 },
    deviceName: { fontSize: 14, fontWeight: '700', color: t.text },
    deviceModels: { fontSize: 12, color: t.textSub, marginTop: 2 },
    platformBadge: { backgroundColor: '#EFF6FF', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
    platformText: { fontSize: 11, fontWeight: '600', color: '#0066CC' },
    pairCard: {
      backgroundColor: t.card, borderRadius: 14, padding: 16, marginVertical: 16,
      borderWidth: 1, borderColor: t.border,
    },
    pairTitle: { fontSize: 15, fontWeight: '700', color: t.text, marginBottom: 14 },
    pairRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 10 },
    pairNum: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#0066CC', justifyContent: 'center', alignItems: 'center' },
    pairNumText: { fontSize: 12, fontWeight: '700', color: 'white' },
    pairStep: { flex: 1, fontSize: 13, color: t.text, lineHeight: 20 },
    pairBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
      gap: 8, backgroundColor: '#0066CC', borderRadius: 14, padding: 16,
    },
    pairBtnText: { color: 'white', fontWeight: '700', fontSize: 16 },
  });
}
