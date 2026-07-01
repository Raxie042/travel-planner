import React, { useState, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../lib/api';
import { useTheme, ThemeColors } from '../contexts/ThemeContext';

const STATUS_CONFIG: Record<string, { color: string; bg: string; icon: string }> = {
  confirmed: { color: '#065F46', bg: '#D1FAE5', icon: 'checkmark-circle' },
  pending: { color: '#92400E', bg: '#FEF3C7', icon: 'time' },
  completed: { color: '#1D4ED8', bg: '#DBEAFE', icon: 'checkmark-done-circle' },
  cancelled: { color: '#991B1B', bg: '#FEE2E2', icon: 'close-circle' },
};

const FILTER_TABS = ['All', 'Flights', 'Hotels', 'Completed', 'Upcoming'];

export default function BookingHistoryScreen({ navigation }: any) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('All');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/api/bookings');
      setBookings(res.data?.data?.bookings || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const filtered = bookings.filter(b => {
    if (filter === 'All') return true;
    if (filter === 'Flights') return b.booking_type === 'flight';
    if (filter === 'Hotels') return b.booking_type === 'hotel';
    if (filter === 'Completed') return b.status === 'completed';
    if (filter === 'Upcoming') return b.status === 'confirmed';
    return true;
  });

  const formatDate = (d: string) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
  const formatAmount = (a: any) => `$${parseFloat(a || 0).toFixed(2)}`;

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#0066CC" /></View>;
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={22} color="#0066CC" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Bookings</Text>
        <View style={{ width: 32 }} />
      </View>

      {/* Filter tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterContent}
      >
        {FILTER_TABS.map(tab => (
          <TouchableOpacity
            key={tab}
            style={[styles.filterChip, filter === tab && styles.filterChipActive]}
            onPress={() => setFilter(tab)}
          >
            <Text style={[styles.filterText, filter === tab && styles.filterTextActive]}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Summary stats */}
      {bookings.length > 0 && (
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryNum}>{bookings.filter(b => b.booking_type === 'flight').length}</Text>
            <Text style={styles.summaryLabel}>Flights</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryNum}>{bookings.filter(b => b.booking_type === 'hotel').length}</Text>
            <Text style={styles.summaryLabel}>Hotels</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryNum}>
              ${bookings.reduce((s, b) => s + parseFloat(b.total_amount || 0), 0).toFixed(0)}
            </Text>
            <Text style={styles.summaryLabel}>Total Spent</Text>
          </View>
        </View>
      )}

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        style={styles.list}
      >
        {filtered.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="receipt-outline" size={56} color="#CBD5E1" />
            <Text style={styles.emptyTitle}>No bookings yet</Text>
            <Text style={styles.emptySub}>
              {filter === 'All'
                ? 'Book flights and hotels to see your history here'
                : `No ${filter.toLowerCase()} bookings found`}
            </Text>
            {filter === 'All' && (
              <View style={styles.emptyActions}>
                <TouchableOpacity
                  style={styles.emptyBtn}
                  onPress={() => navigation.navigate('FlightSearch')}
                >
                  <Ionicons name="airplane-outline" size={18} color="white" />
                  <Text style={styles.emptyBtnText}>Search Flights</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.emptyBtn, { backgroundColor: '#10B981' }]}
                  onPress={() => navigation.navigate('Explore')}
                >
                  <Ionicons name="bed-outline" size={18} color="white" />
                  <Text style={styles.emptyBtnText}>Find Hotels</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        ) : (
          filtered.map((booking: any, i: number) => {
            const isFlight = booking.booking_type === 'flight';
            const statusCfg = STATUS_CONFIG[booking.status] || STATUS_CONFIG.pending;
            const details = booking.booking_details || {};

            return (
              <View key={booking.id || i} style={styles.bookingCard}>
                {/* Type icon + status */}
                <View style={styles.cardTop}>
                  <View style={[styles.typeIcon, { backgroundColor: isFlight ? '#EFF6FF' : '#D1FAE5' }]}>
                    <Ionicons
                      name={isFlight ? 'airplane' : 'bed-outline'}
                      size={20}
                      color={isFlight ? '#0066CC' : '#10B981'}
                    />
                  </View>
                  <View style={styles.cardTopInfo}>
                    <Text style={styles.bookingType}>{isFlight ? 'Flight' : 'Hotel'}</Text>
                    <Text style={styles.bookingRef}>Ref: {booking.id?.slice(0, 8).toUpperCase()}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: statusCfg.bg }]}>
                    <Ionicons name={statusCfg.icon as any} size={12} color={statusCfg.color} />
                    <Text style={[styles.statusText, { color: statusCfg.color }]}>
                      {booking.status?.charAt(0).toUpperCase() + booking.status?.slice(1)}
                    </Text>
                  </View>
                </View>

                {/* Main details */}
                {isFlight ? (
                  <View style={styles.flightDetail}>
                    <View style={styles.routeBlock}>
                      <Text style={styles.cityCode}>{details.from || '---'}</Text>
                      <View style={styles.routeLine}>
                        <View style={styles.routeLineBar} />
                        <Ionicons name="airplane" size={14} color="#0066CC" />
                        <View style={styles.routeLineBar} />
                      </View>
                      <Text style={styles.cityCode}>{details.to || '---'}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Date</Text>
                      <Text style={styles.detailValue}>{formatDate(details.departure || booking.check_in_date)}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Passengers</Text>
                      <Text style={styles.detailValue}>{details.passengers || 1} pax</Text>
                    </View>
                  </View>
                ) : (
                  <View style={styles.hotelDetail}>
                    <Text style={styles.propertyName} numberOfLines={1}>{details.property_title || 'Hotel Booking'}</Text>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Check-in</Text>
                      <Text style={styles.detailValue}>{formatDate(booking.check_in_date)}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Check-out</Text>
                      <Text style={styles.detailValue}>{formatDate(booking.check_out_date)}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Guests</Text>
                      <Text style={styles.detailValue}>{booking.guests || 1} guest{(booking.guests || 1) > 1 ? 's' : ''}</Text>
                    </View>
                  </View>
                )}

                {/* Footer */}
                <View style={styles.cardFooter}>
                  <Text style={styles.amount}>{formatAmount(booking.total_amount)}</Text>
                  <Text style={styles.bookedOn}>Booked {formatDate(booking.created_at)}</Text>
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

function createStyles(t: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: t.background },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: t.surface, borderBottomWidth: 1, borderBottomColor: t.border },
    headerTitle: { fontSize: 18, fontWeight: 'bold', color: t.text },
    filterScroll: { maxHeight: 52, backgroundColor: t.surface, borderBottomWidth: 1, borderBottomColor: t.borderLight },
    filterContent: { paddingHorizontal: 16, gap: 8, alignItems: 'center' },
    filterChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: t.chip },
    filterChipActive: { backgroundColor: t.primary },
    filterText: { fontSize: 13, fontWeight: '600', color: t.chipText },
    filterTextActive: { color: 'white' },
    summaryRow: { flexDirection: 'row', backgroundColor: t.card, marginHorizontal: 16, marginTop: 12, borderRadius: 14, paddingVertical: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
    summaryItem: { flex: 1, alignItems: 'center' },
    summaryNum: { fontSize: 22, fontWeight: 'bold', color: t.primary },
    summaryLabel: { fontSize: 12, color: t.textSub, marginTop: 4 },
    summaryDivider: { width: 1, backgroundColor: t.border },
    list: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
    empty: { alignItems: 'center', paddingTop: 64, gap: 12, paddingHorizontal: 32 },
    emptyTitle: { fontSize: 20, fontWeight: 'bold', color: t.textMuted },
    emptySub: { fontSize: 14, color: t.textMuted, textAlign: 'center', lineHeight: 20 },
    emptyActions: { flexDirection: 'row', gap: 12, marginTop: 8 },
    emptyBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: t.primary, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 12 },
    emptyBtnText: { color: 'white', fontWeight: '700', fontSize: 14 },
    bookingCard: { backgroundColor: t.card, borderRadius: 16, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOpacity: t.isDark ? 0.2 : 0.05, shadowRadius: 6, elevation: 2 },
    cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 },
    typeIcon: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
    cardTopInfo: { flex: 1 },
    bookingType: { fontSize: 15, fontWeight: 'bold', color: t.text },
    bookingRef: { fontSize: 12, color: t.textMuted, marginTop: 2 },
    statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
    statusText: { fontSize: 12, fontWeight: '700' },
    flightDetail: { borderTopWidth: 1, borderTopColor: t.borderLight, paddingTop: 14, gap: 8 },
    routeBlock: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
    cityCode: { fontSize: 24, fontWeight: 'bold', color: t.text },
    routeLine: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4 },
    routeLineBar: { flex: 1, height: 1, backgroundColor: t.border },
    hotelDetail: { borderTopWidth: 1, borderTopColor: t.borderLight, paddingTop: 14, gap: 8 },
    propertyName: { fontSize: 16, fontWeight: '600', color: t.text, marginBottom: 4 },
    detailRow: { flexDirection: 'row', justifyContent: 'space-between' },
    detailLabel: { fontSize: 13, color: t.textMuted },
    detailValue: { fontSize: 13, fontWeight: '600', color: t.text },
    cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: t.borderLight },
    amount: { fontSize: 22, fontWeight: 'bold', color: t.primary },
    bookedOn: { fontSize: 12, color: t.textMuted },
  });
}
