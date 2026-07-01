import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ScrollView, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme, ThemeColors } from '../contexts/ThemeContext';

interface FlightStatus {
  flightNumber: string;
  airline: string;
  origin: { code: string; city: string; terminal: string; gate: string };
  destination: { code: string; city: string; terminal: string; gate: string };
  scheduled: { departure: string; arrival: string };
  actual: { departure: string; arrival: string };
  status: 'on-time' | 'delayed' | 'boarding' | 'departed' | 'landed' | 'cancelled';
  delayMinutes: number;
  progress: number;
  aircraft: string;
  duration: string;
}

const STATUS_CONFIG = {
  'on-time':  { color: '#10B981', bg: '#ECFDF5', label: 'On Time' },
  'delayed':  { color: '#F59E0B', bg: '#FFFBEB', label: 'Delayed' },
  'boarding': { color: '#3B82F6', bg: '#EFF6FF', label: 'Boarding' },
  'departed': { color: '#6366F1', bg: '#EEF2FF', label: 'Departed' },
  'landed':   { color: '#10B981', bg: '#ECFDF5', label: 'Landed' },
  'cancelled':{ color: '#EF4444', bg: '#FEF2F2', label: 'Cancelled' },
};

const MOCK_FLIGHTS: Record<string, FlightStatus> = {
  'BA245': {
    flightNumber: 'BA245', airline: 'British Airways',
    origin: { code: 'LHR', city: 'London Heathrow', terminal: '5', gate: 'B32' },
    destination: { code: 'JFK', city: 'New York JFK', terminal: '7', gate: 'C14' },
    scheduled: { departure: '09:30', arrival: '12:45' },
    actual: { departure: '09:30', arrival: '12:45' },
    status: 'on-time', delayMinutes: 0, progress: 42,
    aircraft: 'Boeing 787-9', duration: '7h 15m',
  },
  'EK201': {
    flightNumber: 'EK201', airline: 'Emirates',
    origin: { code: 'DXB', city: 'Dubai International', terminal: '3', gate: 'A5' },
    destination: { code: 'LHR', city: 'London Heathrow', terminal: '3', gate: 'D22' },
    scheduled: { departure: '14:20', arrival: '18:55' },
    actual: { departure: '14:45', arrival: '19:20' },
    status: 'delayed', delayMinutes: 25, progress: 0,
    aircraft: 'Airbus A380', duration: '7h 35m',
  },
  'AA100': {
    flightNumber: 'AA100', airline: 'American Airlines',
    origin: { code: 'JFK', city: 'New York JFK', terminal: '8', gate: 'A12' },
    destination: { code: 'LHR', city: 'London Heathrow', terminal: '3', gate: 'B41' },
    scheduled: { departure: '22:00', arrival: '10:15+1' },
    actual: { departure: '22:00', arrival: '10:15+1' },
    status: 'boarding', delayMinutes: 0, progress: 0,
    aircraft: 'Boeing 777-300', duration: '7h 15m',
  },
};

export default function FlightTrackerScreen() {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [query, setQuery] = useState('');
  const [flight, setFlight] = useState<FlightStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const search = async () => {
    const q = query.trim().toUpperCase();
    if (!q) return;
    setLoading(true);
    setError('');
    setFlight(null);
    await new Promise(r => setTimeout(r, 1200));
    const found = MOCK_FLIGHTS[q];
    if (found) {
      setFlight(found);
    } else {
      setError(`No flight found for "${q}". Try BA245, EK201, or AA100.`);
    }
    setLoading(false);
  };

  const cfg = flight ? STATUS_CONFIG[flight.status] : null;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Live Flight Tracker</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.searchCard}>
          <Ionicons name="airplane-outline" size={20} color={theme.textSub} />
          <TextInput
            style={styles.searchInput}
            value={query}
            onChangeText={setQuery}
            placeholder="Flight number (e.g. BA245)"
            placeholderTextColor={theme.placeholder}
            autoCapitalize="characters"
            returnKeyType="search"
            onSubmitEditing={search}
          />
          <TouchableOpacity style={styles.searchBtn} onPress={search} disabled={loading}>
            {loading ? <ActivityIndicator size="small" color="white" /> : <Text style={styles.searchBtnText}>Track</Text>}
          </TouchableOpacity>
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <Ionicons name="information-circle-outline" size={20} color="#F59E0B" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {flight && cfg && (
          <>
            <View style={styles.flightCard}>
              <View style={styles.flightTop}>
                <View>
                  <Text style={styles.flightNum}>{flight.flightNumber}</Text>
                  <Text style={styles.airline}>{flight.airline}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: cfg.bg }]}>
                  <View style={[styles.statusDot, { backgroundColor: cfg.color }]} />
                  <Text style={[styles.statusText, { color: cfg.color }]}>{cfg.label}</Text>
                </View>
              </View>

              <View style={styles.routeRow}>
                <View style={styles.routeEnd}>
                  <Text style={styles.iata}>{flight.origin.code}</Text>
                  <Text style={styles.cityName}>{flight.origin.city}</Text>
                  <Text style={styles.time}>{flight.actual.departure}</Text>
                  {flight.delayMinutes > 0 && (
                    <Text style={styles.scheduledTime}>Sched: {flight.scheduled.departure}</Text>
                  )}
                </View>
                <View style={styles.routeMiddle}>
                  <Text style={styles.duration}>{flight.duration}</Text>
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: `${flight.progress}%` }]} />
                    <View style={[styles.planeIcon, { left: `${Math.max(0, flight.progress - 4)}%` as any }]}>
                      <Ionicons name="airplane" size={14} color="#0066CC" />
                    </View>
                  </View>
                  <Text style={styles.progressPct}>{flight.progress}% complete</Text>
                </View>
                <View style={[styles.routeEnd, { alignItems: 'flex-end' }]}>
                  <Text style={styles.iata}>{flight.destination.code}</Text>
                  <Text style={styles.cityName}>{flight.destination.city}</Text>
                  <Text style={styles.time}>{flight.actual.arrival}</Text>
                  {flight.delayMinutes > 0 && (
                    <Text style={styles.scheduledTime}>Sched: {flight.scheduled.arrival}</Text>
                  )}
                </View>
              </View>

              {flight.delayMinutes > 0 && (
                <View style={styles.delayBanner}>
                  <Ionicons name="time-outline" size={16} color="#F59E0B" />
                  <Text style={styles.delayText}>Delayed by {flight.delayMinutes} minutes</Text>
                </View>
              )}
            </View>

            <View style={styles.detailGrid}>
              {[
                { label: 'Aircraft', value: flight.aircraft, icon: 'airplane-outline' as const },
                { label: 'Dep Terminal', value: `T${flight.origin.terminal}`, icon: 'business-outline' as const },
                { label: 'Dep Gate', value: flight.origin.gate, icon: 'exit-outline' as const },
                { label: 'Arr Terminal', value: `T${flight.destination.terminal}`, icon: 'business-outline' as const },
                { label: 'Arr Gate', value: flight.destination.gate, icon: 'enter-outline' as const },
                { label: 'Duration', value: flight.duration, icon: 'time-outline' as const },
              ].map(d => (
                <View key={d.label} style={styles.detailCard}>
                  <Ionicons name={d.icon} size={18} color="#0066CC" />
                  <Text style={styles.detailLabel}>{d.label}</Text>
                  <Text style={styles.detailValue}>{d.value}</Text>
                </View>
              ))}
            </View>

            <TouchableOpacity style={styles.alertBtn}>
              <Ionicons name="notifications-outline" size={18} color="white" />
              <Text style={styles.alertBtnText}>Enable Status Alerts</Text>
            </TouchableOpacity>
          </>
        )}

        {!flight && !loading && !error && (
          <View style={styles.emptyState}>
            <Ionicons name="airplane-outline" size={56} color="#CBD5E1" />
            <Text style={styles.emptyTitle}>Track any flight</Text>
            <Text style={styles.emptySub}>Enter a flight number to see live status, gate info, and delay alerts</Text>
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
    searchCard: {
      flexDirection: 'row', alignItems: 'center', gap: 10,
      backgroundColor: t.card, borderRadius: 14, padding: 14,
      borderWidth: 1, borderColor: t.border, marginBottom: 16,
    },
    searchInput: { flex: 1, fontSize: 15, color: t.text },
    searchBtn: {
      backgroundColor: '#0066CC', borderRadius: 10,
      paddingHorizontal: 16, paddingVertical: 8,
    },
    searchBtnText: { color: 'white', fontWeight: '700', fontSize: 14 },
    errorBox: {
      flexDirection: 'row', gap: 8, backgroundColor: '#FFFBEB',
      borderRadius: 12, padding: 14, marginBottom: 16, alignItems: 'center',
    },
    errorText: { flex: 1, fontSize: 13, color: '#92400E' },
    flightCard: { backgroundColor: t.card, borderRadius: 16, padding: 18, marginBottom: 14, borderWidth: 1, borderColor: t.border },
    flightTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
    flightNum: { fontSize: 20, fontWeight: '800', color: t.text },
    airline: { fontSize: 13, color: t.textSub, marginTop: 2 },
    statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
    statusDot: { width: 6, height: 6, borderRadius: 3 },
    statusText: { fontSize: 13, fontWeight: '700' },
    routeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    routeEnd: { width: 90 },
    iata: { fontSize: 26, fontWeight: '800', color: t.text },
    cityName: { fontSize: 11, color: t.textSub, marginTop: 2, lineHeight: 15 },
    time: { fontSize: 15, fontWeight: '700', color: t.text, marginTop: 4 },
    scheduledTime: { fontSize: 11, color: '#F59E0B', textDecorationLine: 'line-through' },
    routeMiddle: { flex: 1, alignItems: 'center' },
    duration: { fontSize: 12, color: t.textSub, marginBottom: 8 },
    progressTrack: {
      width: '100%', height: 3, backgroundColor: t.border,
      borderRadius: 2, position: 'relative', marginBottom: 6,
    },
    progressFill: { height: 3, backgroundColor: '#0066CC', borderRadius: 2 },
    planeIcon: { position: 'absolute', top: -6 },
    progressPct: { fontSize: 11, color: t.textSub },
    delayBanner: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      backgroundColor: '#FFFBEB', borderRadius: 8, padding: 10, marginTop: 14,
    },
    delayText: { fontSize: 13, color: '#92400E', fontWeight: '600' },
    detailGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
    detailCard: {
      width: '30%', flex: 1, backgroundColor: t.card,
      borderRadius: 12, padding: 14, alignItems: 'center', gap: 4,
      borderWidth: 1, borderColor: t.border,
    },
    detailLabel: { fontSize: 11, color: t.textSub, textAlign: 'center' },
    detailValue: { fontSize: 13, fontWeight: '700', color: t.text, textAlign: 'center' },
    alertBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
      gap: 8, backgroundColor: '#0066CC', borderRadius: 14, padding: 16,
    },
    alertBtnText: { color: 'white', fontWeight: '700', fontSize: 15 },
    emptyState: { alignItems: 'center', paddingTop: 60 },
    emptyTitle: { fontSize: 18, fontWeight: '700', color: t.text, marginTop: 16, marginBottom: 8 },
    emptySub: { fontSize: 13, color: t.textSub, textAlign: 'center', maxWidth: 260, lineHeight: 20 },
  });
}
