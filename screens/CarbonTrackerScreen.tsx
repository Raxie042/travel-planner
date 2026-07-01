import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme, ThemeColors } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';

const AIRPORTS: Record<string, { city: string; lat: number; lon: number }> = {
  LHR: { city: 'London', lat: 51.47, lon: -0.45 },
  JFK: { city: 'New York', lat: 40.64, lon: -73.78 },
  DXB: { city: 'Dubai', lat: 25.25, lon: 55.36 },
  LAX: { city: 'Los Angeles', lat: 33.94, lon: -118.41 },
  CDG: { city: 'Paris', lat: 49.01, lon: 2.55 },
  SIN: { city: 'Singapore', lat: 1.36, lon: 103.99 },
  NRT: { city: 'Tokyo', lat: 35.76, lon: 140.39 },
  SYD: { city: 'Sydney', lat: -33.95, lon: 151.18 },
  AMS: { city: 'Amsterdam', lat: 52.31, lon: 4.76 },
  FRA: { city: 'Frankfurt', lat: 50.03, lon: 8.57 },
};

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function calcCO2(km: number, cabin: string, passengers: number): number {
  // kg CO2 per passenger per km (ICAO methodology)
  const factors: Record<string, number> = { economy: 0.115, business: 0.298, first: 0.434 };
  const factor = factors[cabin] || 0.115;
  const rfFactor = 1.9; // radiative forcing multiplier
  return Math.round(km * factor * rfFactor * passengers);
}

interface Flight {
  id: string; from: string; to: string; cabin: string; passengers: number; kg: number; km: number;
}

const OFFSET_OPTIONS = [
  { label: 'Plant trees (50 trees offset ~1 tonne)', price: 12, unit: 'tonne' },
  { label: 'Wind energy credits', price: 8, unit: 'tonne' },
  { label: 'Rainforest protection', price: 15, unit: 'tonne' },
];

export default function CarbonTrackerScreen() {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const showToast = useToast();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [flights, setFlights] = useState<Flight[]>([]);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [cabin, setCabin] = useState('economy');
  const [pax, setPax] = useState('1');
  const [fromErr, setFromErr] = useState(false);
  const [toErr, setToErr] = useState(false);

  const totalKg = flights.reduce((s, f) => s + f.kg, 0);
  const totalKm = flights.reduce((s, f) => s + f.km, 0);
  const tonnesCO2 = (totalKg / 1000).toFixed(2);
  const avgCarYearKg = 4600;
  const carsEquiv = (totalKg / avgCarYearKg).toFixed(1);

  const addFlight = () => {
    const f = from.trim().toUpperCase();
    const t = to.trim().toUpperCase();
    const fromAp = AIRPORTS[f];
    const toAp = AIRPORTS[t];
    setFromErr(!fromAp);
    setToErr(!toAp);
    if (!fromAp || !toAp) return;
    const km = Math.round(haversineKm(fromAp.lat, fromAp.lon, toAp.lat, toAp.lon));
    const passengers = parseInt(pax) || 1;
    const kg = calcCO2(km, cabin, passengers);
    setFlights(prev => [...prev, {
      id: Date.now().toString(), from: f, to: t, cabin, passengers, kg, km,
    }]);
    setFrom(''); setTo(''); setPax('1'); setCabin('economy');
    showToast(`Added ${f}→${t}: ${kg} kg CO₂`, 'success');
  };

  const remove = (id: string) => setFlights(prev => prev.filter(f => f.id !== id));

  const footprintLevel = totalKg < 500 ? 'Low' : totalKg < 2000 ? 'Moderate' : 'High';
  const footprintColor = totalKg < 500 ? '#10B981' : totalKg < 2000 ? '#F59E0B' : '#EF4444';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Carbon Footprint</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {/* Dashboard */}
        {flights.length > 0 && (
          <View style={[styles.dashCard, { borderColor: footprintColor + '44' }]}>
            <View style={[styles.dashCircle, { borderColor: footprintColor }]}>
              <Text style={[styles.dashKg, { color: footprintColor }]}>{totalKg}</Text>
              <Text style={styles.dashUnit}>kg CO₂</Text>
            </View>
            <View style={styles.dashRight}>
              <View style={[styles.levelBadge, { backgroundColor: footprintColor + '20' }]}>
                <Text style={[styles.levelText, { color: footprintColor }]}>{footprintLevel} Impact</Text>
              </View>
              <Text style={styles.dashStat}>{(totalKm / 1000).toFixed(1)}k km flown</Text>
              <Text style={styles.dashStat}>{tonnesCO2} tonnes CO₂</Text>
              <Text style={styles.dashStat}>= {carsEquiv} car years</Text>
            </View>
          </View>
        )}

        {/* Add flight */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Add Flight</Text>
          <View style={styles.airportRow}>
            <View style={styles.airportField}>
              <Text style={styles.fieldLabel}>From (IATA)</Text>
              <TextInput
                style={[styles.fieldInput, fromErr && styles.fieldError]}
                value={from} onChangeText={v => { setFrom(v); setFromErr(false); }}
                placeholder="LHR" placeholderTextColor={theme.placeholder}
                autoCapitalize="characters" maxLength={3}
              />
              {fromErr && <Text style={styles.errText}>Unknown airport</Text>}
            </View>
            <Ionicons name="arrow-forward" size={20} color={theme.textMuted} style={{ marginTop: 30 }} />
            <View style={styles.airportField}>
              <Text style={styles.fieldLabel}>To (IATA)</Text>
              <TextInput
                style={[styles.fieldInput, toErr && styles.fieldError]}
                value={to} onChangeText={v => { setTo(v); setToErr(false); }}
                placeholder="JFK" placeholderTextColor={theme.placeholder}
                autoCapitalize="characters" maxLength={3}
              />
              {toErr && <Text style={styles.errText}>Unknown airport</Text>}
            </View>
          </View>
          <View style={styles.airportRow}>
            <View style={[styles.airportField, { flex: 2 }]}>
              <Text style={styles.fieldLabel}>Cabin Class</Text>
              <View style={styles.cabinRow}>
                {['economy', 'business', 'first'].map(c => (
                  <TouchableOpacity
                    key={c} onPress={() => setCabin(c)}
                    style={[styles.cabinChip, cabin === c && styles.cabinChipActive]}
                  >
                    <Text style={[styles.cabinText, cabin === c && styles.cabinTextActive]}>
                      {c.charAt(0).toUpperCase() + c.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            <View style={styles.airportField}>
              <Text style={styles.fieldLabel}>Passengers</Text>
              <TextInput
                style={styles.fieldInput}
                value={pax} onChangeText={setPax}
                keyboardType="number-pad" maxLength={2}
              />
            </View>
          </View>
          <TouchableOpacity style={styles.addBtn} onPress={addFlight}>
            <Ionicons name="add" size={18} color="white" />
            <Text style={styles.addBtnText}>Calculate & Add</Text>
          </TouchableOpacity>
          <Text style={styles.hint}>Supported: LHR, JFK, DXB, LAX, CDG, SIN, NRT, SYD, AMS, FRA</Text>
        </View>

        {/* Flights list */}
        {flights.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>My Flights</Text>
            {flights.map(f => (
              <View key={f.id} style={styles.flightRow}>
                <View style={styles.flightLeft}>
                  <Text style={styles.flightRoute}>{f.from} → {f.to}</Text>
                  <Text style={styles.flightMeta}>{f.cabin} · {f.passengers} pax · {(f.km / 1000).toFixed(1)}k km</Text>
                </View>
                <Text style={styles.flightCO2}>{f.kg} kg</Text>
                <TouchableOpacity onPress={() => remove(f.id)} style={styles.removeBtn}>
                  <Ionicons name="close-circle" size={20} color={theme.textMuted} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* Offset */}
        {flights.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Offset Your Footprint</Text>
            <Text style={styles.offsetSub}>Neutralise {tonnesCO2} tonnes CO₂ through verified carbon removal projects</Text>
            {OFFSET_OPTIONS.map(o => (
              <TouchableOpacity key={o.label} style={styles.offsetCard} onPress={() => showToast('Redirecting to payment…', 'info')}>
                <View style={styles.offsetLeft}>
                  <Ionicons name="leaf-outline" size={20} color="#10B981" />
                  <View>
                    <Text style={styles.offsetLabel}>{o.label}</Text>
                    <Text style={styles.offsetPrice}>${(o.price * parseFloat(tonnesCO2)).toFixed(0)} total</Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        )}

        {flights.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="leaf-outline" size={56} color="#10B981" />
            <Text style={styles.emptyTitle}>Track your travel carbon</Text>
            <Text style={styles.emptySub}>Add your flights above to calculate your CO₂ footprint and explore offset options</Text>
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
    dashCard: {
      flexDirection: 'row', alignItems: 'center', gap: 20,
      backgroundColor: t.card, borderRadius: 16, padding: 20,
      borderWidth: 2, marginBottom: 20,
    },
    dashCircle: {
      width: 100, height: 100, borderRadius: 50, borderWidth: 3,
      justifyContent: 'center', alignItems: 'center',
    },
    dashKg: { fontSize: 22, fontWeight: '800' },
    dashUnit: { fontSize: 11, color: t.textSub, marginTop: 2 },
    dashRight: { flex: 1, gap: 6 },
    levelBadge: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' },
    levelText: { fontSize: 12, fontWeight: '700' },
    dashStat: { fontSize: 13, color: t.textSub },
    section: { marginBottom: 20 },
    sectionTitle: { fontSize: 15, fontWeight: '700', color: t.text, marginBottom: 12 },
    airportRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', marginBottom: 12 },
    airportField: { flex: 1 },
    fieldLabel: { fontSize: 12, fontWeight: '600', color: t.textSub, marginBottom: 6 },
    fieldInput: {
      backgroundColor: t.card, borderWidth: 1, borderColor: t.border,
      borderRadius: 10, padding: 12, fontSize: 15, color: t.text, fontWeight: '600',
    },
    fieldError: { borderColor: '#EF4444' },
    errText: { fontSize: 11, color: '#EF4444', marginTop: 4 },
    cabinRow: { flexDirection: 'row', gap: 6 },
    cabinChip: {
      flex: 1, paddingVertical: 10, borderRadius: 8,
      backgroundColor: t.card, borderWidth: 1, borderColor: t.border, alignItems: 'center',
    },
    cabinChipActive: { backgroundColor: '#0066CC', borderColor: '#0066CC' },
    cabinText: { fontSize: 12, fontWeight: '600', color: t.textSub },
    cabinTextActive: { color: 'white' },
    addBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
      gap: 8, backgroundColor: '#10B981', borderRadius: 12, padding: 14, marginTop: 4,
    },
    addBtnText: { color: 'white', fontWeight: '700', fontSize: 15 },
    hint: { fontSize: 11, color: t.textMuted, textAlign: 'center', marginTop: 8 },
    flightRow: {
      flexDirection: 'row', alignItems: 'center', gap: 10,
      backgroundColor: t.card, borderRadius: 12, padding: 14, marginBottom: 8,
      borderWidth: 1, borderColor: t.border,
    },
    flightLeft: { flex: 1 },
    flightRoute: { fontSize: 15, fontWeight: '700', color: t.text },
    flightMeta: { fontSize: 12, color: t.textSub, marginTop: 2 },
    flightCO2: { fontSize: 14, fontWeight: '700', color: '#10B981' },
    removeBtn: { padding: 4 },
    offsetSub: { fontSize: 13, color: t.textSub, marginBottom: 12, lineHeight: 19 },
    offsetCard: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      backgroundColor: t.card, borderRadius: 12, padding: 14, marginBottom: 8,
      borderWidth: 1, borderColor: t.border,
    },
    offsetLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
    offsetLabel: { fontSize: 13, fontWeight: '600', color: t.text, flexShrink: 1 },
    offsetPrice: { fontSize: 12, color: '#10B981', marginTop: 2 },
    emptyState: { alignItems: 'center', paddingTop: 40 },
    emptyTitle: { fontSize: 18, fontWeight: '700', color: t.text, marginTop: 16, marginBottom: 8 },
    emptySub: { fontSize: 13, color: t.textSub, textAlign: 'center', maxWidth: 260, lineHeight: 20 },
  });
}
