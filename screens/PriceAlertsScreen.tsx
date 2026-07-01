import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../lib/api';
import SwipeableRow from '../components/SwipeableRow';
import { useToast } from '../contexts/ToastContext';

export default function PriceAlertsScreen({ navigation }: any) {
  const showToast = useToast();
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/api/price-alerts');
      setAlerts(res.data?.data?.alerts || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const deleteAlert = async (id: string, title: string) => {
    await api.delete(`/api/price-alerts/${id}`).catch(() => {});
    setAlerts(prev => prev.filter(a => a.id !== id));
    showToast(`Price alert for "${title}" removed`, 'success');
  };

  const savings = (alert: any) => {
    const curr = parseFloat(alert.current_price || alert.original_price);
    const orig = parseFloat(alert.original_price);
    return orig - curr;
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#0066CC" /></View>;
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color="#0066CC" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Price Alerts</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
      >
        {alerts.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="notifications-off-outline" size={56} color="#CBD5E1" />
            <Text style={styles.emptyTitle}>No price alerts</Text>
            <Text style={styles.emptySub}>Go to a property and tap "Track Price" to get notified when it drops</Text>
            <TouchableOpacity style={styles.exploreBtn} onPress={() => navigation.navigate('Explore')}>
              <Text style={styles.exploreBtnText}>Explore Properties</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.list}>
            <Text style={styles.subtitle}>{alerts.length} active alert{alerts.length !== 1 ? 's' : ''}</Text>
            {alerts.map((alert: any) => {
              const saved = savings(alert);
              const reached = parseFloat(alert.current_price || alert.original_price) <= parseFloat(alert.target_price);
              const title = alert.property_data?.title || 'Property';
              return (
                <SwipeableRow key={alert.id} onDelete={() => deleteAlert(alert.id, title)} deleteLabel="Remove">
                <View style={[styles.card, reached && styles.cardReached]}>
                  {reached && (
                    <View style={styles.reachedBanner}>
                      <Ionicons name="checkmark-circle" size={14} color="white" />
                      <Text style={styles.reachedText}>Target price reached!</Text>
                    </View>
                  )}
                  <View style={styles.cardTop}>
                    <View style={styles.propertyIcon}>
                      <Ionicons name="home-outline" size={22} color="#0066CC" />
                    </View>
                    <View style={styles.cardInfo}>
                      <Text style={styles.propertyName} numberOfLines={1}>{title}</Text>
                      <Text style={styles.location} numberOfLines={1}>
                        {alert.property_data?.location || '—'}
                      </Text>
                    </View>
                    <View style={styles.swipeHint}>
                      <Ionicons name="chevron-back" size={12} color="#CBD5E1" />
                      <Text style={styles.swipeHintText}>swipe</Text>
                    </View>
                  </View>

                  <View style={styles.priceRow}>
                    <View style={styles.priceBlock}>
                      <Text style={styles.priceLabel}>Original</Text>
                      <Text style={styles.originalPrice}>${parseFloat(alert.original_price).toFixed(0)}</Text>
                    </View>
                    <Ionicons name="arrow-forward" size={16} color="#94A3B8" />
                    <View style={styles.priceBlock}>
                      <Text style={styles.priceLabel}>Current</Text>
                      <Text style={[styles.currentPrice, saved > 0 && styles.priceDown]}>
                        ${parseFloat(alert.current_price || alert.original_price).toFixed(0)}
                      </Text>
                    </View>
                    <Ionicons name="arrow-forward" size={16} color="#94A3B8" />
                    <View style={styles.priceBlock}>
                      <Text style={styles.priceLabel}>Your Target</Text>
                      <Text style={styles.targetPrice}>${parseFloat(alert.target_price).toFixed(0)}</Text>
                    </View>
                  </View>

                  {saved > 0 && (
                    <View style={styles.savingsRow}>
                      <Ionicons name="trending-down" size={14} color="#10B981" />
                      <Text style={styles.savingsText}>Down ${saved.toFixed(0)} since you started tracking</Text>
                    </View>
                  )}

                  <Text style={styles.lastChecked}>
                    Last checked: {new Date(alert.last_checked).toLocaleDateString()}
                  </Text>
                </View>
                </SwipeableRow>
              );
            })}
          </View>
        )}
        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#1E293B' },
  empty: { alignItems: 'center', paddingHorizontal: 40, paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', color: '#94A3B8' },
  emptySub: { fontSize: 14, color: '#CBD5E1', textAlign: 'center', lineHeight: 20 },
  exploreBtn: { marginTop: 8, backgroundColor: '#0066CC', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  exploreBtnText: { color: 'white', fontWeight: 'bold', fontSize: 15 },
  list: { padding: 16 },
  subtitle: { fontSize: 13, color: '#94A3B8', marginBottom: 12 },
  card: { backgroundColor: 'white', borderRadius: 16, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  cardReached: { borderWidth: 2, borderColor: '#10B981' },
  reachedBanner: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#10B981', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, marginBottom: 12 },
  reachedText: { color: 'white', fontSize: 13, fontWeight: '600' },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  propertyIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#EFF6FF', justifyContent: 'center', alignItems: 'center' },
  cardInfo: { flex: 1 },
  propertyName: { fontSize: 15, fontWeight: '600', color: '#1E293B' },
  location: { fontSize: 12, color: '#64748B', marginTop: 2 },
  deleteBtn: { padding: 4 },
  swipeHint: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  swipeHintText: { fontSize: 10, color: '#CBD5E1' },
  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', backgroundColor: '#F8FAFC', borderRadius: 12, padding: 14, marginBottom: 10 },
  priceBlock: { alignItems: 'center', gap: 4 },
  priceLabel: { fontSize: 11, color: '#94A3B8' },
  originalPrice: { fontSize: 16, fontWeight: 'bold', color: '#64748B', textDecorationLine: 'line-through' },
  currentPrice: { fontSize: 16, fontWeight: 'bold', color: '#1E293B' },
  priceDown: { color: '#10B981' },
  targetPrice: { fontSize: 16, fontWeight: 'bold', color: '#0066CC' },
  savingsRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  savingsText: { fontSize: 12, color: '#10B981', fontWeight: '500' },
  lastChecked: { fontSize: 11, color: '#CBD5E1' },
});
