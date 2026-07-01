import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../lib/api';

const SECTIONS = [
  { key: 'highlights', label: 'Highlights', icon: 'star-outline', color: '#F59E0B' },
  { key: 'cuisine', label: 'Food & Drink', icon: 'restaurant-outline', color: '#EF4444' },
  { key: 'culture_tips', label: 'Culture & Customs', icon: 'people-outline', color: '#8B5CF6' },
  { key: 'safety_tips', label: 'Safety Tips', icon: 'shield-checkmark-outline', color: '#10B981' },
  { key: 'transport_info', label: 'Getting Around', icon: 'car-outline', color: '#3B82F6' },
  { key: 'top_neighborhoods', label: 'Best Neighborhoods', icon: 'location-outline', color: '#EC4899' },
];

export default function DestinationGuideScreen({ route, navigation }: any) {
  const prefill = route.params?.destination || '';
  const [destination, setDestination] = useState(prefill);
  const [guide, setGuide] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [activeSection, setActiveSection] = useState('highlights');

  useEffect(() => { if (prefill) fetchGuide(prefill); }, [prefill]);

  const fetchGuide = async (dest?: string) => {
    const d = dest || destination;
    if (!d.trim()) return;
    setLoading(true);
    try {
      const res = await api.get(`/api/ai/destination-guide?destination=${encodeURIComponent(d)}`);
      setGuide(res.data?.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const current = SECTIONS.find(s => s.key === activeSection);
  const items: string[] = guide?.[activeSection] || [];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="chevron-back" size={22} color="#0066CC" /></TouchableOpacity>
        <Text style={styles.headerTitle}>Destination Guide</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Search bar */}
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color="#94A3B8" />
          <TextInput style={styles.searchInput} value={destination} onChangeText={setDestination}
            placeholder="Search any destination..." placeholderTextColor="#94A3B8" returnKeyType="search"
            onSubmitEditing={() => fetchGuide()} />
          {destination.length > 0 && (
            <TouchableOpacity onPress={() => fetchGuide()} style={styles.goBtn}>
              <Text style={styles.goBtnText}>Go</Text>
            </TouchableOpacity>
          )}
        </View>

        {loading && <View style={styles.loader}><ActivityIndicator size="large" color="#0066CC" /></View>}

        {guide && !loading && (
          <>
            {/* Hero */}
            <View style={styles.heroCard}>
              <Text style={styles.heroDestination}>{destination}</Text>
              <Text style={styles.heroOverview}>{guide.overview}</Text>

              {/* Quick facts */}
              <View style={styles.factsRow}>
                {[
                  { icon: 'language-outline', label: guide.language?.split(';')[0] },
                  { icon: 'cash-outline', label: guide.currency },
                  { icon: 'time-outline', label: guide.timezone },
                  { icon: 'call-outline', label: guide.emergency_number },
                ].filter(f => f.label).map(f => (
                  <View key={f.icon} style={styles.factChip}>
                    <Ionicons name={f.icon as any} size={13} color="#0066CC" />
                    <Text style={styles.factText} numberOfLines={1}>{f.label}</Text>
                  </View>
                ))}
              </View>

              {/* Budget */}
              {guide.budget_range && (
                <View style={styles.budgetRow}>
                  {[
                    { label: 'Budget', value: guide.budget_range.budget, color: '#10B981' },
                    { label: 'Mid-range', value: guide.budget_range.mid, color: '#3B82F6' },
                    { label: 'Luxury', value: guide.budget_range.luxury, color: '#F59E0B' },
                  ].map(b => (
                    <View key={b.label} style={styles.budgetCard}>
                      <Text style={[styles.budgetValue, { color: b.color }]}>{b.value}</Text>
                      <Text style={styles.budgetLabel}>{b.label}</Text>
                    </View>
                  ))}
                </View>
              )}

              {/* Best time */}
              <View style={styles.bestTimeRow}>
                <Ionicons name="calendar-outline" size={14} color="#0066CC" />
                <Text style={styles.bestTimeText}><Text style={styles.bestTimeLabel}>Best time: </Text>{guide.best_time_to_visit}</Text>
              </View>
              <View style={styles.weatherRow}>
                <Ionicons name="partly-sunny-outline" size={14} color="#F59E0B" />
                <Text style={styles.bestTimeText}>{guide.weather_summary}</Text>
              </View>
            </View>

            {/* Section tabs */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.sectionTabs} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
              {SECTIONS.map(s => (
                <TouchableOpacity key={s.key} style={[styles.sectionTab, activeSection === s.key && { backgroundColor: s.color }]}
                  onPress={() => setActiveSection(s.key)}>
                  <Ionicons name={s.icon as any} size={14} color={activeSection === s.key ? 'white' : s.color} />
                  <Text style={[styles.sectionTabText, activeSection === s.key && { color: 'white' }]}>{s.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Section content */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <View style={[styles.sectionIconBg, { backgroundColor: (current?.color || '#0066CC') + '20' }]}>
                  <Ionicons name={current?.icon as any} size={20} color={current?.color || '#0066CC'} />
                </View>
                <Text style={styles.sectionTitle}>{current?.label}</Text>
              </View>
              {items.map((item, i) => (
                <View key={i} style={styles.listItem}>
                  <View style={[styles.bullet, { backgroundColor: current?.color || '#0066CC' }]} />
                  <Text style={styles.listText}>{item}</Text>
                </View>
              ))}
            </View>

            {/* Explore experiences */}
            <TouchableOpacity style={styles.exploreBtn} onPress={() => navigation.navigate('Experiences', { destination })}>
              <Ionicons name="compass-outline" size={18} color="white" />
              <Text style={styles.exploreBtnText}>Explore Local Experiences</Text>
              <Ionicons name="arrow-forward" size={16} color="white" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.phraseBtn} onPress={() => navigation.navigate('Phrasebook', { destination })}>
              <Ionicons name="chatbubble-outline" size={18} color="#0066CC" />
              <Text style={styles.phraseBtnText}>Language Phrasebook</Text>
              <Ionicons name="arrow-forward" size={16} color="#0066CC" />
            </TouchableOpacity>
          </>
        )}

        {!guide && !loading && (
          <View style={styles.empty}>
            <Ionicons name="earth-outline" size={64} color="#CBD5E1" />
            <Text style={styles.emptyTitle}>Discover Any Destination</Text>
            <Text style={styles.emptySub}>Get AI-powered guides with local insights, culture tips, safety info and more</Text>
          </View>
        )}
        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#1E293B' },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', marginHorizontal: 16, marginTop: 16, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, gap: 10, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  searchInput: { flex: 1, fontSize: 16, color: '#1E293B' },
  goBtn: { backgroundColor: '#0066CC', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 10 },
  goBtnText: { color: 'white', fontWeight: 'bold', fontSize: 13 },
  loader: { paddingTop: 60, alignItems: 'center' },
  heroCard: { backgroundColor: '#0066CC', margin: 16, borderRadius: 20, padding: 20 },
  heroDestination: { fontSize: 26, fontWeight: 'bold', color: 'white', marginBottom: 10 },
  heroOverview: { fontSize: 14, color: 'rgba(255,255,255,0.85)', lineHeight: 20, marginBottom: 16 },
  factsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  factChip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  factText: { fontSize: 11, color: 'white', maxWidth: 100 },
  budgetRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  budgetCard: { flex: 1, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 10, padding: 10, alignItems: 'center' },
  budgetValue: { fontSize: 12, fontWeight: 'bold' },
  budgetLabel: { fontSize: 10, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  bestTimeRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginBottom: 6 },
  weatherRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  bestTimeLabel: { fontWeight: 'bold' },
  bestTimeText: { flex: 1, fontSize: 12, color: 'rgba(255,255,255,0.85)', lineHeight: 18 },
  sectionTabs: { marginBottom: 12 },
  sectionTab: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: 'white', borderWidth: 1, borderColor: '#E2E8F0' },
  sectionTabText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  sectionCard: { backgroundColor: 'white', marginHorizontal: 16, borderRadius: 16, padding: 18, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  sectionIconBg: { width: 38, height: 38, borderRadius: 19, justifyContent: 'center', alignItems: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#1E293B' },
  listItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 10 },
  bullet: { width: 6, height: 6, borderRadius: 3, marginTop: 7 },
  listText: { flex: 1, fontSize: 14, color: '#475569', lineHeight: 20 },
  exploreBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#0066CC', marginHorizontal: 16, borderRadius: 14, paddingVertical: 16, paddingHorizontal: 20, marginBottom: 10 },
  exploreBtnText: { flex: 1, color: 'white', fontWeight: 'bold', fontSize: 15 },
  phraseBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'white', marginHorizontal: 16, borderRadius: 14, paddingVertical: 16, paddingHorizontal: 20, marginBottom: 16, borderWidth: 1, borderColor: '#E2E8F0' },
  phraseBtnText: { flex: 1, color: '#0066CC', fontWeight: 'bold', fontSize: 15 },
  empty: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 40, gap: 12 },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', color: '#94A3B8' },
  emptySub: { fontSize: 14, color: '#CBD5E1', textAlign: 'center', lineHeight: 20 },
});
