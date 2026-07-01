import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, RefreshControl, ActivityIndicator, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../lib/api';
import AnimatedPressable from '../components/AnimatedPressable';
import { getDestinationImage } from '../lib/imageUtils';
import { SkeletonTripList } from '../components/SkeletonLoader';
import SwipeableRow from '../components/SwipeableRow';
import { useToast } from '../contexts/ToastContext';

const FILTERS = ['All', 'Planning', 'Confirmed', 'Ongoing', 'Completed'] as const;

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  planning:  { bg: '#FEF3C7', text: '#92400E' },
  confirmed: { bg: '#D1FAE5', text: '#065F46' },
  ongoing:   { bg: '#DBEAFE', text: '#1E40AF' },
  completed: { bg: '#F1F5F9', text: '#475569' },
};

export default function TripsScreen({ navigation }: any) {
  const showToast = useToast();
  const [trips, setTrips] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('All');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/api/trips?limit=100');
      const data = res.data?.data?.trips || [];
      setTrips(data);
    } catch (e) {
      console.error('Trips load error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    setLoading(true);
    load();
  }, [load]));

  const deleteTrip = async (id: string, name: string) => {
    await api.delete(`/api/trips/${id}`).catch(() => {});
    setTrips(prev => prev.filter(t => t.id !== id));
    showToast(`"${name}" deleted`, 'success');
  };

  const filtered = trips.filter(t => {
    const matchFilter = activeFilter === 'All' || t.status === activeFilter.toLowerCase();
    const matchSearch = !search.trim() ||
      t.name?.toLowerCase().includes(search.toLowerCase()) ||
      t.destination?.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  const formatDate = (d: string) =>
    d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : null;

  const daysUntil = (startDate: string) => {
    if (!startDate) return null;
    const diff = Math.round((new Date(startDate).getTime() - Date.now()) / 86400000);
    if (diff > 0) return `in ${diff}d`;
    if (diff === 0) return 'Today';
    return null;
  };

  const renderTrip = ({ item }: { item: any }) => {
    const colors = STATUS_COLORS[item.status] || { bg: '#F1F5F9', text: '#475569' };
    const countdown = daysUntil(item.start_date);

    return (
      <SwipeableRow onDelete={() => deleteTrip(item.id, item.name || item.title || 'Trip')} deleteLabel="Delete">
      <AnimatedPressable
        style={styles.card}
        onPress={() => navigation.getParent()?.navigate('TripDetail', { tripId: item.id })}
      >
        <View style={styles.cardLeft}>
          <View style={styles.cardIcon}>
            <Image
              source={{ uri: getDestinationImage(item.destination, 80, 80) }}
              style={{ width: 46, height: 46, borderRadius: 23 }}
              resizeMode="cover"
            />
          </View>
          <View style={styles.cardInfo}>
            <Text style={styles.cardName} numberOfLines={1}>{item.name || item.title}</Text>
            <View style={styles.destRow}>
              <Ionicons name="location-outline" size={12} color="#64748B" />
              <Text style={styles.cardDest} numberOfLines={1}>{item.destination}</Text>
            </View>
            {item.start_date && (
              <Text style={styles.cardDate}>
                {formatDate(item.start_date)}
                {item.end_date && ` → ${formatDate(item.end_date)}`}
              </Text>
            )}
            <View style={styles.metaRow}>
              <View style={styles.metaTag}>
                <Ionicons name="people-outline" size={11} color="#64748B" />
                <Text style={styles.metaText}>{item.travelers || 1}</Text>
              </View>
              {item.budget > 0 && (
                <View style={styles.metaTag}>
                  <Ionicons name="wallet-outline" size={11} color="#64748B" />
                  <Text style={styles.metaText}>${Number(item.budget).toLocaleString()}</Text>
                </View>
              )}
            </View>
          </View>
        </View>
        <View style={styles.cardRight}>
          <View style={[styles.statusBadge, { backgroundColor: colors.bg }]}>
            <Text style={[styles.statusText, { color: colors.text }]}>{item.status}</Text>
          </View>
          {countdown && (
            <Text style={styles.countdown}>{countdown}</Text>
          )}
          <Ionicons name="chevron-forward" size={16} color="#CBD5E1" style={{ marginTop: 8 }} />
        </View>
      </AnimatedPressable>
      </SwipeableRow>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>My Trips</Text>
        <TouchableOpacity
          style={styles.newBtn}
          onPress={() => navigation.navigate('Plan')}
        >
          <Ionicons name="add" size={20} color="white" />
          <Text style={styles.newBtnText}>New Trip</Text>
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={16} color="#94A3B8" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search trips or destinations..."
          placeholderTextColor="#94A3B8"
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={16} color="#94A3B8" />
          </TouchableOpacity>
        )}
      </View>

      {/* Status filters */}
      <View style={styles.filterRow}>
        {FILTERS.map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filterChip, activeFilter === f && styles.filterChipActive]}
            onPress={() => setActiveFilter(f)}
          >
            <Text style={[styles.filterText, activeFilter === f && styles.filterTextActive]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Count */}
      {!loading && (
        <Text style={styles.countText}>
          {filtered.length} trip{filtered.length !== 1 ? 's' : ''}
          {activeFilter !== 'All' ? ` · ${activeFilter}` : ''}
        </Text>
      )}

      {loading ? (
        <SkeletonTripList />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          renderItem={renderTrip}
          contentContainerStyle={filtered.length === 0 ? styles.emptyContainer : styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="earth-outline" size={56} color="#CBD5E1" />
              <Text style={styles.emptyTitle}>
                {search ? 'No trips match your search' : activeFilter !== 'All' ? `No ${activeFilter.toLowerCase()} trips` : 'No trips yet'}
              </Text>
              <Text style={styles.emptyText}>
                {search ? 'Try a different search' : 'Tap "New Trip" to start planning your adventure'}
              </Text>
              {!search && (
                <TouchableOpacity style={styles.emptyBtn} onPress={() => navigation.navigate('Plan')}>
                  <Text style={styles.emptyBtnText}>Plan a Trip</Text>
                </TouchableOpacity>
              )}
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16 },
  title: { fontSize: 26, fontWeight: 'bold', color: '#1E293B' },
  newBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#0066CC', paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20 },
  newBtnText: { color: 'white', fontWeight: '600', fontSize: 14 },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', marginHorizontal: 20, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 12, borderWidth: 1, borderColor: '#E2E8F0', gap: 8 },
  searchIcon: { },
  searchInput: { flex: 1, fontSize: 14, color: '#1E293B' },
  filterRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 8, marginBottom: 12, flexWrap: 'wrap' },
  filterChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: 'white', borderWidth: 1, borderColor: '#E2E8F0' },
  filterChipActive: { backgroundColor: '#0066CC', borderColor: '#0066CC' },
  filterText: { fontSize: 13, fontWeight: '500', color: '#64748B' },
  filterTextActive: { color: 'white' },
  countText: { fontSize: 12, color: '#94A3B8', paddingHorizontal: 20, marginBottom: 8 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContent: { paddingHorizontal: 16, paddingBottom: 24 },
  emptyContainer: { flexGrow: 1 },
  card: { backgroundColor: 'white', borderRadius: 14, padding: 16, marginBottom: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  cardLeft: { flex: 1, flexDirection: 'row', gap: 12 },
  cardIcon: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#EFF6FF', justifyContent: 'center', alignItems: 'center' },
  cardInfo: { flex: 1 },
  cardName: { fontSize: 16, fontWeight: '700', color: '#1E293B', marginBottom: 4 },
  destRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginBottom: 4 },
  cardDest: { fontSize: 13, color: '#64748B' },
  cardDate: { fontSize: 11, color: '#94A3B8', marginBottom: 6 },
  metaRow: { flexDirection: 'row', gap: 10 },
  metaTag: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  metaText: { fontSize: 11, color: '#64748B' },
  cardRight: { alignItems: 'flex-end', paddingLeft: 8 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusText: { fontSize: 11, fontWeight: '600', textTransform: 'capitalize' },
  countdown: { fontSize: 11, color: '#0066CC', fontWeight: '600', marginTop: 4 },
  empty: { alignItems: 'center', padding: 40, marginTop: 40 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: '#94A3B8', marginTop: 16, marginBottom: 8 },
  emptyText: { fontSize: 14, color: '#CBD5E1', textAlign: 'center', marginBottom: 20 },
  emptyBtn: { backgroundColor: '#0066CC', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 20 },
  emptyBtnText: { color: 'white', fontWeight: '600', fontSize: 14 },
});
