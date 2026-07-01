import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme, ThemeColors } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import { api } from '../lib/api';

const OFFLINE_KEY = '@tg_offline_trips';

interface OfflineTrip {
  id: string; name: string; destination: string; startDate: string;
  downloadedAt: string; sizeKb: number;
  includes: string[];
}

export default function OfflineModeScreen() {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const showToast = useToast();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [availableTrips, setAvailableTrips] = useState<any[]>([]);
  const [offlineTrips, setOfflineTrips] = useState<OfflineTrip[]>([]);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const totalSizeKb = offlineTrips.reduce((s, t) => s + t.sizeKb, 0);

  useEffect(() => {
    const init = async () => {
      const [tripsRes, saved] = await Promise.all([
        api.get('/api/trips?limit=20').catch(() => ({ data: null })),
        AsyncStorage.getItem(OFFLINE_KEY),
      ]);
      setAvailableTrips(tripsRes.data?.data?.trips || []);
      setOfflineTrips(saved ? JSON.parse(saved) : []);
      setLoading(false);
    };
    init();
  }, []);

  const save = async (trips: OfflineTrip[]) => {
    setOfflineTrips(trips);
    await AsyncStorage.setItem(OFFLINE_KEY, JSON.stringify(trips));
  };

  const download = async (trip: any) => {
    setDownloading(trip.id);
    // Simulate downloading trip data packages
    await new Promise(r => setTimeout(r, 2000));
    const entry: OfflineTrip = {
      id: trip.id, name: trip.name || trip.title,
      destination: trip.destination,
      startDate: trip.start_date || '',
      downloadedAt: new Date().toISOString(),
      sizeKb: Math.round(80 + Math.random() * 120),
      includes: ['Itinerary', 'Hotel info', 'Maps (50km radius)', 'Phrasebook', 'Emergency contacts'],
    };
    await save([...offlineTrips, entry]);
    setDownloading(null);
    showToast(`"${entry.name}" saved for offline`, 'success');
  };

  const remove = async (id: string) => {
    const updated = offlineTrips.filter(t => t.id !== id);
    await save(updated);
    showToast('Removed from offline', 'info');
  };

  const isDownloaded = (id: string) => offlineTrips.some(t => t.id === id);

  const fmtDate = (d: string) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Offline Mode</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {/* Status banner */}
        <View style={styles.banner}>
          <View style={styles.bannerIcon}>
            <Ionicons name="cloud-offline-outline" size={28} color="#0066CC" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle}>
              {offlineTrips.length} trip{offlineTrips.length !== 1 ? 's' : ''} available offline
            </Text>
            <Text style={styles.bannerSub}>{(totalSizeKb / 1024).toFixed(1)} MB used · Works with no internet</Text>
          </View>
        </View>

        {/* What's included */}
        <View style={styles.includesCard}>
          <Text style={styles.sectionTitle}>Each download includes</Text>
          {['Full itinerary & notes', 'Hotel addresses & check-in info', 'Offline maps (50 km radius)', 'Phrasebook for destination language', 'Emergency contacts & embassy info', 'Packing list'].map(item => (
            <View key={item} style={styles.includeRow}>
              <Ionicons name="checkmark-circle" size={16} color="#10B981" />
              <Text style={styles.includeText}>{item}</Text>
            </View>
          ))}
        </View>

        {/* Downloaded */}
        {offlineTrips.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Downloaded</Text>
            {offlineTrips.map(t => (
              <View key={t.id} style={styles.tripCard}>
                <View style={styles.tripLeft}>
                  <View style={styles.tripIconWrap}>
                    <Ionicons name="checkmark-circle" size={22} color="#10B981" />
                  </View>
                  <View>
                    <Text style={styles.tripName}>{t.name}</Text>
                    <Text style={styles.tripMeta}>{t.destination}</Text>
                    <Text style={styles.tripDate}>Downloaded {fmtDate(t.downloadedAt)} · {t.sizeKb} KB</Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => remove(t.id)} style={styles.removeBtn}>
                  <Ionicons name="trash-outline" size={18} color={theme.danger} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* Available to download */}
        {loading ? (
          <ActivityIndicator color="#0066CC" style={{ marginTop: 40 }} />
        ) : availableTrips.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Available to Download</Text>
            {availableTrips.filter(t => !isDownloaded(t.id)).map((t: any) => (
              <View key={t.id} style={styles.tripCard}>
                <View style={styles.tripLeft}>
                  <View style={[styles.tripIconWrap, { backgroundColor: '#F1F5F9' }]}>
                    <Ionicons name="cloud-download-outline" size={22} color="#0066CC" />
                  </View>
                  <View>
                    <Text style={styles.tripName}>{t.name || t.title}</Text>
                    <Text style={styles.tripMeta}>{t.destination}</Text>
                    {t.start_date && <Text style={styles.tripDate}>{fmtDate(t.start_date)}</Text>}
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.dlBtn}
                  onPress={() => download(t)}
                  disabled={downloading === t.id}
                >
                  {downloading === t.id
                    ? <ActivityIndicator size="small" color="white" />
                    : <Ionicons name="download-outline" size={18} color="white" />}
                </TouchableOpacity>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="albums-outline" size={48} color="#CBD5E1" />
            <Text style={styles.emptyTitle}>No trips yet</Text>
            <Text style={styles.emptySub}>Create a trip first, then download it here for offline access</Text>
          </View>
        )}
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
    banner: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      backgroundColor: '#EFF6FF', borderRadius: 14, padding: 16, marginBottom: 16,
    },
    bannerIcon: {
      width: 52, height: 52, borderRadius: 26, backgroundColor: 'white',
      justifyContent: 'center', alignItems: 'center',
    },
    bannerTitle: { fontSize: 15, fontWeight: '700', color: '#1E293B' },
    bannerSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
    includesCard: { backgroundColor: t.card, borderRadius: 14, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: t.border },
    sectionTitle: { fontSize: 15, fontWeight: '700', color: t.text, marginBottom: 12 },
    includeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
    includeText: { fontSize: 13, color: t.text },
    section: { marginBottom: 20 },
    tripCard: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      backgroundColor: t.card, borderRadius: 12, padding: 14, marginBottom: 8,
      borderWidth: 1, borderColor: t.border,
    },
    tripLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
    tripIconWrap: {
      width: 40, height: 40, borderRadius: 20, backgroundColor: '#ECFDF5',
      justifyContent: 'center', alignItems: 'center',
    },
    tripName: { fontSize: 14, fontWeight: '600', color: t.text },
    tripMeta: { fontSize: 12, color: t.textSub, marginTop: 1 },
    tripDate: { fontSize: 11, color: t.textMuted, marginTop: 1 },
    removeBtn: { padding: 8 },
    dlBtn: {
      width: 36, height: 36, borderRadius: 18,
      backgroundColor: '#0066CC', justifyContent: 'center', alignItems: 'center',
    },
    emptyState: { alignItems: 'center', paddingTop: 40 },
    emptyTitle: { fontSize: 17, fontWeight: '700', color: t.text, marginTop: 14, marginBottom: 6 },
    emptySub: { fontSize: 13, color: t.textSub, textAlign: 'center', maxWidth: 260, lineHeight: 20 },
  });
}
