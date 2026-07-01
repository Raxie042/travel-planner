import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../lib/api';

const CATEGORY_FILTERS = [
  { key: 'all', label: 'All', icon: 'globe-outline' },
  { key: 'beach', label: 'Beach', icon: 'sunny-outline' },
  { key: 'city', label: 'City', icon: 'business-outline' },
  { key: 'mountain', label: 'Mountain', icon: 'triangle-outline' },
  { key: 'luxury', label: 'Luxury', icon: 'diamond-outline' },
];

const CAT_COLORS: Record<string, { bg: string; text: string }> = {
  beach: { bg: '#FFF7ED', text: '#EA580C' },
  city: { bg: '#EFF6FF', text: '#2563EB' },
  mountain: { bg: '#F0FDF4', text: '#16A34A' },
  luxury: { bg: '#FEF3C7', text: '#D97706' },
};

export default function FlyAnywhereScreen({ navigation }: any) {
  const [from, setFrom] = useState('');
  const [budget, setBudget] = useState('1000');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [destinations, setDestinations] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const search = async () => {
    if (!from.trim()) return;
    setLoading(true);
    setSearched(true);
    try {
      const date = new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0];
      const res = await api.get(
        `/api/utility/flights/anywhere?from=${encodeURIComponent(from)}&budget=${budget}&date=${date}`
      );
      setDestinations(res.data?.data || []);
    } catch {
      setDestinations([]);
    } finally {
      setLoading(false);
    }
  };

  const filtered = categoryFilter === 'all'
    ? destinations
    : destinations.filter(d => d.category === categoryFilter);

  const bookFlight = (dest: any) => {
    navigation.navigate('FlightSearch', { prefillFrom: from, prefillTo: dest.city });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={22} color="#0066CC" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Fly Anywhere</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* Hero */}
        <View style={styles.hero}>
          <Text style={styles.heroTitle}>Where can you go?</Text>
          <Text style={styles.heroSub}>Enter your city and budget — we'll find your next adventure</Text>
        </View>

        {/* Search inputs */}
        <View style={styles.searchCard}>
          <View style={styles.inputGroup}>
            <Ionicons name="location-outline" size={18} color="#0066CC" />
            <TextInput
              style={styles.input}
              placeholder="Departure city (e.g. London)"
              placeholderTextColor="#94A3B8"
              value={from}
              onChangeText={setFrom}
            />
          </View>
          <View style={styles.inputGroup}>
            <Ionicons name="cash-outline" size={18} color="#10B981" />
            <Text style={styles.currencyLabel}>$</Text>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Max budget per person"
              placeholderTextColor="#94A3B8"
              value={budget}
              onChangeText={setBudget}
              keyboardType="number-pad"
            />
          </View>
          <View style={styles.budgetChips}>
            {['300', '500', '800', '1500'].map(b => (
              <TouchableOpacity key={b} style={[styles.budgetChip, budget === b && styles.budgetChipActive]} onPress={() => setBudget(b)}>
                <Text style={[styles.budgetChipText, budget === b && { color: 'white' }]}>${b}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity style={styles.searchBtn} onPress={search} disabled={loading}>
            {loading ? <ActivityIndicator color="white" size="small" /> : (
              <>
                <Ionicons name="earth-outline" size={18} color="white" />
                <Text style={styles.searchBtnText}>Discover Destinations</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {searched && !loading && (
          <>
            {/* Category filter */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={styles.filterContent}>
              {CATEGORY_FILTERS.map(f => (
                <TouchableOpacity
                  key={f.key}
                  style={[styles.filterChip, categoryFilter === f.key && styles.filterChipActive]}
                  onPress={() => setCategoryFilter(f.key)}
                >
                  <Ionicons name={f.icon as any} size={14} color={categoryFilter === f.key ? 'white' : '#475569'} />
                  <Text style={[styles.filterLabel, categoryFilter === f.key && { color: 'white' }]}>{f.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.resultsLabel}>{filtered.length} destinations within ${budget}</Text>

            {filtered.map((dest, i) => {
              const colors = CAT_COLORS[dest.category] || { bg: '#F1F5F9', text: '#475569' };
              return (
                <View key={dest.code || i} style={styles.destCard}>
                  <View style={styles.destLeft}>
                    <View style={[styles.catDot, { backgroundColor: colors.bg }]}>
                      <Ionicons
                        name={dest.category === 'beach' ? 'sunny-outline' : dest.category === 'mountain' ? 'triangle-outline' : dest.category === 'luxury' ? 'diamond-outline' : 'business-outline'}
                        size={22}
                        color={colors.text}
                      />
                    </View>
                    <View style={styles.destInfo}>
                      <Text style={styles.destCity}>{dest.city}</Text>
                      <Text style={styles.destCountry}>{dest.country}</Text>
                      <View style={[styles.catBadge, { backgroundColor: colors.bg }]}>
                        <Text style={[styles.catBadgeText, { color: colors.text }]}>{dest.category}</Text>
                      </View>
                    </View>
                  </View>
                  <View style={styles.destRight}>
                    <Text style={styles.destPrice}>${dest.price}</Text>
                    <Text style={styles.destPriceSub}>per person</Text>
                    <TouchableOpacity style={styles.bookBtn} onPress={() => bookFlight(dest)}>
                      <Text style={styles.bookBtnText}>View Flights</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}

            {filtered.length === 0 && (
              <View style={styles.empty}>
                <Ionicons name="sad-outline" size={48} color="#CBD5E1" />
                <Text style={styles.emptyText}>No destinations found for ${budget}</Text>
                <Text style={styles.emptySubText}>Try increasing your budget</Text>
              </View>
            )}
          </>
        )}

        {!searched && (
          <View style={styles.emptyHero}>
            <Ionicons name="airplane-outline" size={64} color="#CBD5E1" />
            <Text style={styles.emptyHeroText}>Enter your city above to see where your budget can take you</Text>
            <View style={styles.perksRow}>
              {['Real-time prices', 'No hidden fees', 'Instant booking'].map(p => (
                <View key={p} style={styles.perkItem}>
                  <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                  <Text style={styles.perkText}>{p}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#1E293B' },
  hero: { backgroundColor: '#0066CC', padding: 24, paddingBottom: 32 },
  heroTitle: { fontSize: 26, fontWeight: 'bold', color: 'white', marginBottom: 6 },
  heroSub: { fontSize: 14, color: 'rgba(255,255,255,0.8)', lineHeight: 20 },
  searchCard: { backgroundColor: 'white', margin: 16, marginTop: -16, borderRadius: 18, padding: 20, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 12, elevation: 6, gap: 12 },
  inputGroup: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, gap: 10, borderWidth: 1, borderColor: '#E2E8F0' },
  input: { flex: 1, fontSize: 15, color: '#1E293B' },
  currencyLabel: { fontSize: 16, fontWeight: '600', color: '#10B981' },
  budgetChips: { flexDirection: 'row', gap: 8 },
  budgetChip: { paddingHorizontal: 16, paddingVertical: 7, borderRadius: 20, backgroundColor: '#F1F5F9' },
  budgetChipActive: { backgroundColor: '#0066CC' },
  budgetChipText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  searchBtn: { backgroundColor: '#0066CC', borderRadius: 14, paddingVertical: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  searchBtnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  filterScroll: { maxHeight: 48 },
  filterContent: { paddingHorizontal: 16, gap: 8, alignItems: 'center' },
  filterChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: 'white', borderWidth: 1, borderColor: '#E2E8F0' },
  filterChipActive: { backgroundColor: '#0066CC', borderColor: '#0066CC' },
  filterLabel: { fontSize: 12, fontWeight: '600', color: '#475569' },
  resultsLabel: { paddingHorizontal: 16, paddingVertical: 8, fontSize: 12, color: '#94A3B8' },
  destCard: { backgroundColor: 'white', marginHorizontal: 16, marginBottom: 10, borderRadius: 16, padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  destLeft: { flexDirection: 'row', alignItems: 'center', gap: 14, flex: 1 },
  catDot: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  destInfo: { flex: 1 },
  destCity: { fontSize: 17, fontWeight: 'bold', color: '#1E293B' },
  destCountry: { fontSize: 13, color: '#64748B', marginTop: 2 },
  catBadge: { marginTop: 5, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  catBadgeText: { fontSize: 11, fontWeight: '600', textTransform: 'capitalize' },
  destRight: { alignItems: 'flex-end', gap: 4 },
  destPrice: { fontSize: 22, fontWeight: 'bold', color: '#0066CC' },
  destPriceSub: { fontSize: 11, color: '#94A3B8' },
  bookBtn: { backgroundColor: '#EFF6FF', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 10, marginTop: 4 },
  bookBtnText: { color: '#0066CC', fontWeight: '700', fontSize: 13 },
  empty: { alignItems: 'center', paddingTop: 48, gap: 10 },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#94A3B8' },
  emptySubText: { fontSize: 13, color: '#CBD5E1' },
  emptyHero: { alignItems: 'center', paddingTop: 48, paddingHorizontal: 32, gap: 16 },
  emptyHeroText: { fontSize: 15, color: '#94A3B8', textAlign: 'center', lineHeight: 22 },
  perksRow: { gap: 10, alignSelf: 'stretch' },
  perkItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  perkText: { fontSize: 14, color: '#475569' },
});
