import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../lib/api';

const CATEGORIES = [
  { key: 'all', label: 'All', icon: 'apps-outline', color: '#0066CC' },
  { key: 'culture', label: 'Culture', icon: 'museum-outline' as any, color: '#8B5CF6' },
  { key: 'food', label: 'Food', icon: 'restaurant-outline', color: '#EF4444' },
  { key: 'adventure', label: 'Adventure', icon: 'bicycle-outline', color: '#10B981' },
  { key: 'nature', label: 'Nature', icon: 'leaf-outline', color: '#059669' },
  { key: 'history', label: 'History', icon: 'business-outline', color: '#92400E' },
  { key: 'nightlife', label: 'Nightlife', icon: 'wine-outline', color: '#7C3AED' },
  { key: 'wellness', label: 'Wellness', icon: 'fitness-outline', color: '#0891B2' },
  { key: 'shopping', label: 'Shopping', icon: 'bag-outline', color: '#EC4899' },
];

const DIFF_COLORS: Record<string, string> = { easy: '#10B981', moderate: '#F59E0B', hard: '#EF4444' };

export default function ExperiencesScreen({ route, navigation }: any) {
  const { destination: prefill } = route.params || {};
  const [destination] = useState(prefill || 'Paris');
  const [category, setCategory] = useState('all');
  const [experiences, setExperiences] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<'rating' | 'price' | 'duration'>('rating');

  useEffect(() => { load(); }, [category]);

  const load = async () => {
    setLoading(true);
    try {
      const cat = category === 'all' ? '' : category;
      const res = await api.get(`/api/ai/experiences?destination=${encodeURIComponent(destination)}&category=${cat}`);
      setExperiences(res.data?.data?.experiences || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const sorted = [...experiences].sort((a, b) => {
    if (sortBy === 'rating') return b.rating - a.rating;
    if (sortBy === 'price') return a.price_usd - b.price_usd;
    return a.duration_hours - b.duration_hours;
  });

  const filtered = category === 'all' ? sorted : sorted.filter(e => e.category === category);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="chevron-back" size={22} color="#0066CC" /></TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Experiences</Text>
          <Text style={styles.headerSub}>{destination}</Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      {/* Category filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catRow} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 10 }}>
        {CATEGORIES.map(cat => (
          <TouchableOpacity key={cat.key} style={[styles.catChip, category === cat.key && { backgroundColor: cat.color }]}
            onPress={() => setCategory(cat.key)}>
            <Ionicons name={cat.icon as any} size={14} color={category === cat.key ? 'white' : cat.color} />
            <Text style={[styles.catText, category === cat.key && { color: 'white' }]}>{cat.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Sort */}
      <View style={styles.sortRow}>
        <Text style={styles.sortLabel}>{filtered.length} experiences</Text>
        <View style={styles.sortChips}>
          {(['rating', 'price', 'duration'] as const).map(s => (
            <TouchableOpacity key={s} style={[styles.sortChip, sortBy === s && styles.sortChipActive]} onPress={() => setSortBy(s)}>
              <Text style={[styles.sortText, sortBy === s && styles.sortTextActive]}>{s.charAt(0).toUpperCase() + s.slice(1)}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.loader}><ActivityIndicator size="large" color="#0066CC" /></View>
        ) : (
          filtered.map((exp: any) => {
            const cat = CATEGORIES.find(c => c.key === exp.category) || CATEGORIES[0];
            return (
              <View key={exp.id} style={styles.expCard}>
                <View style={styles.expHeader}>
                  <View style={[styles.catBadge, { backgroundColor: cat.color + '20' }]}>
                    <Ionicons name={cat.icon as any} size={12} color={cat.color} />
                    <Text style={[styles.catBadgeText, { color: cat.color }]}>{cat.label}</Text>
                  </View>
                  <View style={styles.ratingBadge}>
                    <Ionicons name="star" size={11} color="#F59E0B" />
                    <Text style={styles.ratingText}>{exp.rating?.toFixed(1)}</Text>
                  </View>
                </View>

                <Text style={styles.expTitle}>{exp.title}</Text>
                <Text style={styles.expDesc}>{exp.description}</Text>

                {exp.highlights && (
                  <View style={styles.highlightRow}>
                    {exp.highlights.map((h: string, i: number) => (
                      <View key={i} style={styles.highlightChip}>
                        <Text style={styles.highlightText}>{h}</Text>
                      </View>
                    ))}
                  </View>
                )}

                <View style={styles.expFooter}>
                  <View style={styles.expMeta}>
                    <Ionicons name="time-outline" size={13} color="#64748B" />
                    <Text style={styles.metaText}>{exp.duration_hours}h</Text>
                    <View style={[styles.diffChip, { backgroundColor: DIFF_COLORS[exp.difficulty] + '20' }]}>
                      <Text style={[styles.diffText, { color: DIFF_COLORS[exp.difficulty] }]}>{exp.difficulty}</Text>
                    </View>
                    {exp.booking_required && (
                      <View style={styles.bookingChip}>
                        <Ionicons name="calendar-outline" size={11} color="#3B82F6" />
                        <Text style={styles.bookingText}>Booking required</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.expPrice}>{exp.price_usd === 0 ? 'Free' : `$${exp.price_usd}`}</Text>
                </View>
              </View>
            );
          })
        )}
        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#1E293B', textAlign: 'center' },
  headerSub: { fontSize: 12, color: '#64748B', textAlign: 'center' },
  catRow: { backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  catChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' },
  catText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  sortRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  sortLabel: { fontSize: 13, color: '#64748B' },
  sortChips: { flexDirection: 'row', gap: 6 },
  sortChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, backgroundColor: '#F1F5F9' },
  sortChipActive: { backgroundColor: '#0066CC' },
  sortText: { fontSize: 11, fontWeight: '600', color: '#64748B' },
  sortTextActive: { color: 'white' },
  loader: { paddingTop: 60, alignItems: 'center' },
  expCard: { backgroundColor: 'white', marginHorizontal: 16, marginBottom: 12, borderRadius: 16, padding: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  expHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  catBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
  catBadgeText: { fontSize: 11, fontWeight: '600' },
  ratingBadge: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  ratingText: { fontSize: 13, fontWeight: 'bold', color: '#1E293B' },
  expTitle: { fontSize: 16, fontWeight: 'bold', color: '#1E293B', marginBottom: 6 },
  expDesc: { fontSize: 13, color: '#475569', lineHeight: 18, marginBottom: 12 },
  highlightRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  highlightChip: { backgroundColor: '#F1F5F9', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  highlightText: { fontSize: 11, color: '#475569' },
  expFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#F8FAFC', paddingTop: 12 },
  expMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, flexWrap: 'wrap' },
  metaText: { fontSize: 12, color: '#64748B' },
  diffChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  diffText: { fontSize: 11, fontWeight: '600' },
  bookingChip: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  bookingText: { fontSize: 11, color: '#3B82F6' },
  expPrice: { fontSize: 18, fontWeight: 'bold', color: '#0066CC' },
});
