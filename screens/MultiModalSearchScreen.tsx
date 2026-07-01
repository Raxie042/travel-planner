import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme, ThemeColors } from '../contexts/ThemeContext';

type Mode = 'train' | 'bus' | 'ferry' | 'all';

const MOCK_RESULTS = [
  { id: '1', mode: 'train', operator: 'Eurostar', from: 'London St Pancras', to: 'Paris Gare du Nord', departure: '09:01', arrival: '12:20', duration: '2h 19m', price: 89, stops: 0, class: 'Standard' },
  { id: '2', mode: 'train', operator: 'Thalys', from: 'London St Pancras', to: 'Paris Gare du Nord', departure: '11:31', arrival: '14:47', duration: '2h 16m', price: 145, stops: 0, class: 'Comfort' },
  { id: '3', mode: 'bus', operator: 'FlixBus', from: 'London Victoria', to: 'Paris Bercy', departure: '07:00', arrival: '15:30', duration: '8h 30m', price: 19, stops: 2, class: 'Standard' },
  { id: '4', mode: 'bus', operator: 'National Express', from: 'London Victoria', to: 'Paris Bercy', departure: '10:30', arrival: '19:45', duration: '9h 15m', price: 24, stops: 3, class: 'Standard' },
  { id: '5', mode: 'ferry', operator: 'DFDS Seaways', from: 'Dover', to: 'Calais', departure: '08:15', arrival: '10:00', duration: '1h 45m', price: 42, stops: 0, class: 'Economy' },
  { id: '6', mode: 'ferry', operator: 'P&O Ferries', from: 'Dover', to: 'Calais', departure: '12:30', arrival: '14:15', duration: '1h 45m', price: 38, stops: 0, class: 'Economy' },
];

const MODE_CONFIG = {
  train: { icon: 'train-outline' as const, color: '#6366F1', bg: '#EEF2FF', label: 'Train' },
  bus:   { icon: 'bus-outline' as const,   color: '#10B981', bg: '#ECFDF5', label: 'Bus' },
  ferry: { icon: 'boat-outline' as const,  color: '#0891B2', bg: '#ECFEFF', label: 'Ferry' },
  all:   { icon: 'compass-outline' as const, color: '#0066CC', bg: '#EFF6FF', label: 'All' },
};

export default function MultiModalSearchScreen() {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [from, setFrom] = useState('London');
  const [to, setTo] = useState('Paris');
  const [date, setDate] = useState('2026-07-15');
  const [mode, setMode] = useState<Mode>('all');
  const [results, setResults] = useState<typeof MOCK_RESULTS>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [sortBy, setSortBy] = useState<'price' | 'duration'>('price');

  const search = async () => {
    if (!from.trim() || !to.trim()) return;
    setLoading(true);
    await new Promise(r => setTimeout(r, 1400));
    setResults(MOCK_RESULTS);
    setLoading(false);
    setSearched(true);
  };

  const swap = () => { const t = from; setFrom(to); setTo(t); };

  const filtered = results
    .filter(r => mode === 'all' || r.mode === mode)
    .sort((a, b) => sortBy === 'price' ? a.price - b.price : a.duration.localeCompare(b.duration));

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Trains, Buses & Ferries</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {/* Search form */}
        <View style={styles.searchCard}>
          <View style={styles.searchRow}>
            <View style={styles.searchField}>
              <Text style={styles.searchLabel}>From</Text>
              <TextInput style={styles.searchInput} value={from} onChangeText={setFrom} placeholder="City or station" placeholderTextColor={theme.placeholder} />
            </View>
            <TouchableOpacity style={styles.swapBtn} onPress={swap}>
              <Ionicons name="swap-horizontal" size={20} color="#0066CC" />
            </TouchableOpacity>
            <View style={styles.searchField}>
              <Text style={styles.searchLabel}>To</Text>
              <TextInput style={styles.searchInput} value={to} onChangeText={setTo} placeholder="City or station" placeholderTextColor={theme.placeholder} />
            </View>
          </View>
          <View style={styles.searchRow}>
            <View style={[styles.searchField, { flex: 1 }]}>
              <Text style={styles.searchLabel}>Date</Text>
              <TextInput style={styles.searchInput} value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" placeholderTextColor={theme.placeholder} />
            </View>
          </View>
          <TouchableOpacity style={styles.searchBtn} onPress={search} disabled={loading}>
            {loading ? <ActivityIndicator color="white" /> : (
              <>
                <Ionicons name="search" size={18} color="white" />
                <Text style={styles.searchBtnText}>Search Routes</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Mode filter */}
        {searched && (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.modeScroll}>
              {(['all', 'train', 'bus', 'ferry'] as Mode[]).map(m => {
                const cfg = MODE_CONFIG[m];
                const count = m === 'all' ? results.length : results.filter(r => r.mode === m).length;
                return (
                  <TouchableOpacity key={m} style={[styles.modeChip, mode === m && { backgroundColor: cfg.color }]} onPress={() => setMode(m)}>
                    <Ionicons name={cfg.icon} size={16} color={mode === m ? 'white' : cfg.color} />
                    <Text style={[styles.modeText, mode === m && { color: 'white' }]}>{cfg.label} ({count})</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={styles.sortRow}>
              <Text style={styles.resultCount}>{filtered.length} results</Text>
              <View style={styles.sortBtns}>
                <Text style={styles.sortLabel}>Sort:</Text>
                {(['price', 'duration'] as const).map(s => (
                  <TouchableOpacity key={s} onPress={() => setSortBy(s)} style={[styles.sortBtn, sortBy === s && styles.sortBtnActive]}>
                    <Text style={[styles.sortBtnText, sortBy === s && styles.sortBtnTextActive]}>
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {filtered.map(r => {
              const cfg = MODE_CONFIG[r.mode as Mode];
              return (
                <TouchableOpacity key={r.id} style={styles.resultCard} activeOpacity={0.8}>
                  <View style={styles.resultTop}>
                    <View style={[styles.modeTag, { backgroundColor: cfg.bg }]}>
                      <Ionicons name={cfg.icon} size={14} color={cfg.color} />
                      <Text style={[styles.modeTagText, { color: cfg.color }]}>{r.operator}</Text>
                    </View>
                    {r.stops === 0 && <View style={styles.directBadge}><Text style={styles.directText}>Direct</Text></View>}
                  </View>
                  <View style={styles.routeRow}>
                    <View style={styles.routeEnd}>
                      <Text style={styles.routeTime}>{r.departure}</Text>
                      <Text style={styles.routeStation} numberOfLines={1}>{r.from}</Text>
                    </View>
                    <View style={styles.routeMid}>
                      <Text style={styles.routeDuration}>{r.duration}</Text>
                      <View style={styles.routeLine}>
                        <View style={styles.routeDot} />
                        <View style={styles.routeLineInner} />
                        <View style={styles.routeDot} />
                      </View>
                      {r.stops > 0 && <Text style={styles.routeStops}>{r.stops} change{r.stops > 1 ? 's' : ''}</Text>}
                    </View>
                    <View style={[styles.routeEnd, { alignItems: 'flex-end' }]}>
                      <Text style={styles.routeTime}>{r.arrival}</Text>
                      <Text style={[styles.routeStation, { textAlign: 'right' }]} numberOfLines={1}>{r.to}</Text>
                    </View>
                  </View>
                  <View style={styles.resultBottom}>
                    <Text style={styles.classText}>{r.class}</Text>
                    <View style={styles.priceRow}>
                      <Text style={styles.price}>£{r.price}</Text>
                      <TouchableOpacity style={styles.bookBtn}>
                        <Text style={styles.bookBtnText}>Book</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </>
        )}

        {!searched && !loading && (
          <View style={styles.emptyState}>
            <Ionicons name="train-outline" size={56} color="#CBD5E1" />
            <Text style={styles.emptyTitle}>Go beyond flights</Text>
            <Text style={styles.emptySub}>Search trains, buses and ferries across Europe and beyond</Text>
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
    searchCard: { backgroundColor: t.card, borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: t.border },
    searchRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 12 },
    searchField: { flex: 1 },
    searchLabel: { fontSize: 11, fontWeight: '600', color: t.textSub, marginBottom: 6 },
    searchInput: { backgroundColor: t.background, borderWidth: 1, borderColor: t.border, borderRadius: 10, padding: 10, fontSize: 14, color: t.text },
    swapBtn: { width: 36, height: 38, justifyContent: 'center', alignItems: 'center' },
    searchBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
      gap: 8, backgroundColor: '#0066CC', borderRadius: 12, padding: 14,
    },
    searchBtnText: { color: 'white', fontWeight: '700', fontSize: 15 },
    modeScroll: { marginBottom: 12 },
    modeChip: {
      flexDirection: 'row', alignItems: 'center', gap: 6,
      paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
      backgroundColor: t.card, borderWidth: 1, borderColor: t.border, marginRight: 8,
    },
    modeText: { fontSize: 13, fontWeight: '600', color: t.textSub },
    sortRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    resultCount: { fontSize: 13, color: t.textSub },
    sortBtns: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    sortLabel: { fontSize: 13, color: t.textSub },
    sortBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: t.card, borderWidth: 1, borderColor: t.border },
    sortBtnActive: { backgroundColor: '#0066CC', borderColor: '#0066CC' },
    sortBtnText: { fontSize: 12, fontWeight: '600', color: t.textSub },
    sortBtnTextActive: { color: 'white' },
    resultCard: { backgroundColor: t.card, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: t.border },
    resultTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
    modeTag: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
    modeTagText: { fontSize: 12, fontWeight: '700' },
    directBadge: { backgroundColor: '#ECFDF5', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
    directText: { fontSize: 11, color: '#10B981', fontWeight: '700' },
    routeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
    routeEnd: { width: 90 },
    routeTime: { fontSize: 18, fontWeight: '800', color: t.text },
    routeStation: { fontSize: 11, color: t.textSub, marginTop: 2 },
    routeMid: { flex: 1, alignItems: 'center' },
    routeDuration: { fontSize: 12, color: t.textSub, marginBottom: 4 },
    routeLine: { flexDirection: 'row', alignItems: 'center', width: '100%' },
    routeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: t.border },
    routeLineInner: { flex: 1, height: 1, backgroundColor: t.border },
    routeStops: { fontSize: 11, color: '#F59E0B', marginTop: 3 },
    resultBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    classText: { fontSize: 12, color: t.textSub },
    priceRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    price: { fontSize: 20, fontWeight: '800', color: t.text },
    bookBtn: { backgroundColor: '#0066CC', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 8 },
    bookBtnText: { color: 'white', fontWeight: '700', fontSize: 14 },
    emptyState: { alignItems: 'center', paddingTop: 60 },
    emptyTitle: { fontSize: 18, fontWeight: '700', color: t.text, marginTop: 16, marginBottom: 8 },
    emptySub: { fontSize: 13, color: t.textSub, textAlign: 'center', maxWidth: 260, lineHeight: 20 },
  });
}
