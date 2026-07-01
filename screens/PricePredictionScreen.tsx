import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../lib/api';

const { width } = Dimensions.get('window');
const CHART_W = width - 64;

export default function PricePredictionScreen({ route, navigation }: any) {
  const { destination, currentPrice, propertyTitle } = route.params || {};
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, []);

  const load = async () => {
    try {
      const res = await api.get(`/api/ai/price-prediction?destination=${encodeURIComponent(destination)}&current_price=${currentPrice || 200}`);
      setData(res.data?.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#0066CC" /></View>;
  if (!data) return null;

  const isBookNow = data.recommendation === 'book_now';
  const trendColor = data.trend === 'rising' ? '#EF4444' : data.trend === 'falling' ? '#10B981' : '#F59E0B';
  const trendIcon = data.trend === 'rising' ? 'trending-up' : data.trend === 'falling' ? 'trending-down' : 'remove';

  const maxPrice = Math.max(...(data.price_history || []).map((h: any) => h.price));
  const minPrice = Math.min(...(data.price_history || []).map((h: any) => h.price));
  const priceRange = maxPrice - minPrice || 1;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="chevron-back" size={22} color="#0066CC" /></TouchableOpacity>
        <Text style={styles.headerTitle}>Price Prediction</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Recommendation card */}
        <View style={[styles.recCard, { backgroundColor: isBookNow ? '#0066CC' : '#10B981' }]}>
          <View style={styles.recTop}>
            <Ionicons name={isBookNow ? 'rocket-outline' : 'hourglass-outline'} size={32} color="white" />
            <View style={{ flex: 1 }}>
              <Text style={styles.recTitle}>{isBookNow ? 'Book Now' : 'Wait for Better Price'}</Text>
              <Text style={styles.recSub}>{data.recommendation_reason}</Text>
            </View>
          </View>
          <View style={styles.recStats}>
            <View style={styles.recStat}>
              <Text style={styles.recStatValue}>${data.current_price}</Text>
              <Text style={styles.recStatLabel}>Current</Text>
            </View>
            <Ionicons name="arrow-forward" size={18} color="rgba(255,255,255,0.6)" />
            <View style={styles.recStat}>
              <Text style={styles.recStatValue}>${data.predicted_price}</Text>
              <Text style={styles.recStatLabel}>Predicted</Text>
            </View>
            <View style={styles.recStat}>
              <Text style={[styles.recStatValue, { color: data.price_change > 0 ? '#FCA5A5' : '#86EFAC' }]}>
                {data.price_change > 0 ? '+' : ''}{data.price_change_pct}%
              </Text>
              <Text style={styles.recStatLabel}>Change</Text>
            </View>
            <View style={styles.recStat}>
              <Text style={styles.recStatValue}>{data.confidence}%</Text>
              <Text style={styles.recStatLabel}>Confidence</Text>
            </View>
          </View>
        </View>

        {/* Price chart */}
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <Text style={styles.chartTitle}>Price Trend</Text>
            <View style={[styles.trendBadge, { backgroundColor: trendColor + '20' }]}>
              <Ionicons name={trendIcon as any} size={14} color={trendColor} />
              <Text style={[styles.trendText, { color: trendColor }]}>{data.trend}</Text>
            </View>
          </View>

          {/* Bar chart */}
          <View style={styles.chart}>
            {(data.price_history || []).map((h: any, i: number) => {
              const barH = Math.max(20, ((h.price - minPrice) / priceRange) * 80 + 20);
              const isNow = h.week === 'Now';
              return (
                <View key={i} style={styles.barWrap}>
                  <Text style={styles.barPrice}>${h.price}</Text>
                  <View style={[styles.bar, { height: barH, backgroundColor: isNow ? '#0066CC' : '#BFDBFE' }]} />
                  <Text style={[styles.barWeek, isNow && { color: '#0066CC', fontWeight: 'bold' }]}>{h.week}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Insights */}
        <View style={styles.insightsCard}>
          <Text style={styles.insightsTitle}>Market Insights</Text>
          {[
            { icon: 'time-outline', label: 'Best booking window', value: data.best_booking_window, color: '#3B82F6' },
            { icon: 'stats-chart-outline', label: 'Similar destinations avg', value: `$${data.similar_destinations_avg}/night`, color: '#8B5CF6' },
            { icon: 'location-outline', label: 'Destination', value: data.destination, color: '#10B981' },
          ].map(insight => (
            <View key={insight.label} style={styles.insightRow}>
              <View style={[styles.insightIcon, { backgroundColor: insight.color + '20' }]}>
                <Ionicons name={insight.icon as any} size={16} color={insight.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.insightLabel}>{insight.label}</Text>
                <Text style={styles.insightValue}>{insight.value}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.disclaimer}>
          <Ionicons name="information-circle-outline" size={14} color="#94A3B8" />
          <Text style={styles.disclaimerText}>Price predictions are AI-generated estimates based on historical patterns. Actual prices may vary.</Text>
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
  recCard: { margin: 16, borderRadius: 20, padding: 20 },
  recTop: { flexDirection: 'row', gap: 14, alignItems: 'flex-start', marginBottom: 20 },
  recTitle: { fontSize: 20, fontWeight: 'bold', color: 'white', marginBottom: 6 },
  recSub: { fontSize: 13, color: 'rgba(255,255,255,0.85)', lineHeight: 18 },
  recStats: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  recStat: { alignItems: 'center' },
  recStatValue: { fontSize: 18, fontWeight: 'bold', color: 'white' },
  recStatLabel: { fontSize: 11, color: 'rgba(255,255,255,0.7)', marginTop: 3 },
  chartCard: { backgroundColor: 'white', marginHorizontal: 16, borderRadius: 16, padding: 18, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  chartHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  chartTitle: { fontSize: 16, fontWeight: 'bold', color: '#1E293B' },
  trendBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  trendText: { fontSize: 12, fontWeight: '600', textTransform: 'capitalize' },
  chart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 140, paddingBottom: 24 },
  barWrap: { alignItems: 'center', flex: 1 },
  barPrice: { fontSize: 9, color: '#94A3B8', marginBottom: 4 },
  bar: { width: '60%', borderRadius: 4 },
  barWeek: { fontSize: 9, color: '#94A3B8', marginTop: 4 },
  insightsCard: { backgroundColor: 'white', marginHorizontal: 16, borderRadius: 16, padding: 18, marginBottom: 12 },
  insightsTitle: { fontSize: 16, fontWeight: 'bold', color: '#1E293B', marginBottom: 14 },
  insightRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F8FAFC' },
  insightIcon: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  insightLabel: { fontSize: 12, color: '#64748B', marginBottom: 2 },
  insightValue: { fontSize: 15, fontWeight: '600', color: '#1E293B' },
  disclaimer: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginHorizontal: 16, marginBottom: 12 },
  disclaimerText: { flex: 1, fontSize: 11, color: '#94A3B8', lineHeight: 16 },
});
