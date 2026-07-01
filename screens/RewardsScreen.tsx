import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../lib/api';

const ACHIEVEMENTS = [
  { id: 'first_trip', icon: 'star-outline', color: '#F59E0B', title: 'First Adventure', desc: 'Create your first trip', points: 100, condition: (s: any) => s.total_trips >= 1 },
  { id: 'explorer', icon: 'globe-outline', color: '#10B981', title: 'Explorer', desc: 'Create 5 trips', points: 300, condition: (s: any) => s.total_trips >= 5 },
  { id: 'globetrotter', icon: 'airplane-outline', color: '#3B82F6', title: 'Globetrotter', desc: 'Create 10 trips', points: 750, condition: (s: any) => s.total_trips >= 10 },
  { id: 'planner', icon: 'clipboard-outline', color: '#8B5CF6', title: 'Master Planner', desc: 'Add 10 itinerary activities', points: 200, condition: (s: any) => s.itinerary_items >= 10 },
  { id: 'saver', icon: 'cash-outline', color: '#10B981', title: 'Smart Saver', desc: 'Set a price alert', points: 150, condition: (s: any) => s.price_alerts >= 1 },
  { id: 'group', icon: 'people-outline', color: '#0066CC', title: 'Team Player', desc: 'Create a group trip', points: 250, condition: (s: any) => s.group_trips >= 1 },
  { id: 'budget', icon: 'bar-chart-outline', color: '#EF4444', title: 'Budget Boss', desc: 'Log 5 expenses', points: 100, condition: (s: any) => s.expenses >= 5 },
  { id: 'document', icon: 'document-outline', color: '#64748B', title: 'Prepared Traveller', desc: 'Upload a travel document', points: 50, condition: (s: any) => s.documents >= 1 },
];

const LEVELS = [
  { name: 'Bronze', min: 0, max: 500, color: '#CD7F32', bg: '#FDF1E7' },
  { name: 'Silver', min: 500, max: 1500, color: '#9CA3AF', bg: '#F3F4F6' },
  { name: 'Gold', min: 1500, max: 3000, color: '#F59E0B', bg: '#FFFBEB' },
  { name: 'Platinum', min: 3000, max: 99999, color: '#8B5CF6', bg: '#F5F3FF' },
];

export default function RewardsScreen({ navigation }: any) {
  const [stats, setStats] = useState<any>({ total_trips: 0, itinerary_items: 0, price_alerts: 0, group_trips: 0, expenses: 0, documents: 0 });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [tripsRes, alertsRes, groupRes, docsRes] = await Promise.all([
        api.get('/api/trips?limit=100').catch(() => ({ data: null })),
        api.get('/api/price-alerts').catch(() => ({ data: null })),
        api.get('/api/group-trips').catch(() => ({ data: null })),
        api.get('/api/documents').catch(() => ({ data: null })),
      ]);
      setStats({
        total_trips: tripsRes.data?.data?.trips?.length || 0,
        itinerary_items: 0,
        price_alerts: alertsRes.data?.data?.alerts?.length || 0,
        group_trips: groupRes.data?.data?.group_trips?.length || 0,
        expenses: 0,
        documents: docsRes.data?.data?.documents?.length || 0,
      });
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const unlocked = ACHIEVEMENTS.filter(a => a.condition(stats));
  const totalPoints = unlocked.reduce((s, a) => s + a.points, 0);
  const level = LEVELS.find(l => totalPoints >= l.min && totalPoints < l.max) || LEVELS[0];
  const nextLevel = LEVELS[LEVELS.indexOf(level) + 1];
  const progress = nextLevel ? (totalPoints - level.min) / (nextLevel.min - level.min) : 1;

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#0066CC" /></View>;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="chevron-back" size={22} color="#0066CC" /></TouchableOpacity>
        <Text style={styles.headerTitle}>Rewards</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Level card */}
        <View style={[styles.levelCard, { backgroundColor: level.bg }]}>
          <View style={styles.levelTop}>
            <View>
              <Text style={styles.levelLabel}>Current Level</Text>
              <Text style={[styles.levelName, { color: level.color }]}>{level.name}</Text>
            </View>
            <View style={styles.pointsBubble}>
              <Text style={styles.pointsNum}>{totalPoints}</Text>
              <Text style={styles.pointsLabel}>points</Text>
            </View>
          </View>
          {nextLevel && (
            <>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: `${Math.round(progress * 100)}%` as any, backgroundColor: level.color }]} />
              </View>
              <Text style={styles.progressText}>{nextLevel.min - totalPoints} pts to {nextLevel.name}</Text>
            </>
          )}
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          {[
            { label: 'Trips', value: stats.total_trips, icon: 'airplane-outline' },
            { label: 'Unlocked', value: unlocked.length, icon: 'trophy-outline' },
            { label: 'Alerts', value: stats.price_alerts, icon: 'notifications-outline' },
          ].map(s => (
            <View key={s.label} style={styles.statCard}>
              <Ionicons name={s.icon as any} size={22} color="#0066CC" />
              <Text style={styles.statNum}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Achievements */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Achievements</Text>
          <Text style={styles.sectionSub}>{unlocked.length} of {ACHIEVEMENTS.length} unlocked</Text>
          {ACHIEVEMENTS.map(a => {
            const done = a.condition(stats);
            return (
              <View key={a.id} style={[styles.achievement, !done && styles.achievementLocked]}>
                <View style={[styles.achievementIconWrap, { backgroundColor: a.color + '15' }]}>
                  <Ionicons name={a.icon as any} size={22} color={done ? a.color : '#94A3B8'} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.achievementTitle, !done && styles.lockedText]}>{a.title}</Text>
                  <Text style={styles.achievementDesc}>{a.desc}</Text>
                </View>
                <View style={[styles.pointsBadge, !done && styles.pointsBadgeLocked]}>
                  <Text style={[styles.pointsBadgeText, !done && styles.pointsBadgeTextLocked]}>+{a.points}</Text>
                </View>
                {done && <Ionicons name="checkmark-circle" size={20} color="#10B981" style={{ marginLeft: 6 }} />}
              </View>
            );
          })}
        </View>
        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#1E293B' },
  levelCard: { margin: 16, borderRadius: 20, padding: 20 },
  levelTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  levelLabel: { fontSize: 13, color: '#64748B' },
  levelName: { fontSize: 28, fontWeight: 'bold' },
  pointsBubble: { alignItems: 'center', backgroundColor: 'white', borderRadius: 16, paddingHorizontal: 16, paddingVertical: 10, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, elevation: 2 },
  pointsNum: { fontSize: 24, fontWeight: 'bold', color: '#1E293B' },
  pointsLabel: { fontSize: 12, color: '#64748B' },
  progressBar: { height: 8, backgroundColor: 'rgba(0,0,0,0.1)', borderRadius: 4, overflow: 'hidden', marginBottom: 8 },
  progressFill: { height: '100%', borderRadius: 4 },
  progressText: { fontSize: 12, color: '#64748B' },
  statsRow: { flexDirection: 'row', gap: 12, marginHorizontal: 16, marginBottom: 16 },
  statCard: { flex: 1, backgroundColor: 'white', borderRadius: 14, padding: 14, alignItems: 'center', gap: 6, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  statNum: { fontSize: 22, fontWeight: 'bold', color: '#1E293B' },
  statLabel: { fontSize: 11, color: '#64748B' },
  section: { backgroundColor: 'white', marginHorizontal: 16, borderRadius: 16, padding: 18, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  sectionTitle: { fontSize: 17, fontWeight: 'bold', color: '#1E293B', marginBottom: 4 },
  sectionSub: { fontSize: 13, color: '#94A3B8', marginBottom: 16 },
  achievement: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  achievementLocked: { opacity: 0.45 },
  achievementIconWrap: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  achievementTitle: { fontSize: 15, fontWeight: '600', color: '#1E293B', marginBottom: 2 },
  lockedText: { color: '#94A3B8' },
  achievementDesc: { fontSize: 12, color: '#64748B' },
  pointsBadge: { backgroundColor: '#EFF6FF', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  pointsBadgeLocked: { backgroundColor: '#F1F5F9' },
  pointsBadgeText: { fontSize: 13, fontWeight: 'bold', color: '#0066CC' },
  pointsBadgeTextLocked: { color: '#94A3B8' },
});
