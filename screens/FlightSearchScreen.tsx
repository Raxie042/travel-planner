import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, ActivityIndicator,
} from 'react-native';
import { useTheme, ThemeColors } from '../contexts/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { api } from '../lib/api';
import DatePicker from '../components/DatePicker';

const TRIP_TYPES = ['One Way', 'Round Trip'] as const;
const CABIN_CLASSES = ['Economy', 'Premium Eco', 'Business', 'First'] as const;
const CABIN_COLORS: Record<string, string> = {
  'Economy': '#64748B',
  'Premium Eco': '#7C3AED',
  'Business': '#0066CC',
  'First': '#D97706',
};
const CO2_PER_HOUR = 95;

export default function FlightSearchScreen({ navigation, route }: any) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [tripType, setTripType] = useState<typeof TRIP_TYPES[number]>('One Way');
  const [from, setFrom] = useState(route.params?.prefillFrom || '');
  const [to, setTo] = useState(route.params?.prefillTo || '');
  const [date, setDate] = useState('');
  const [returnDate, setReturnDate] = useState('');
  const [passengers, setPassengers] = useState('1');
  const [cabin, setCabin] = useState<typeof CABIN_CLASSES[number]>('Economy');
  const [showCabin, setShowCabin] = useState(false);
  const [flights, setFlights] = useState<any[]>([]);
  const [dataSource, setDataSource] = useState<'amadeus' | 'mock' | ''>('');
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [sortBy, setSortBy] = useState<'price' | 'duration' | 'stops'>('price');
  const [calendarDays, setCalendarDays] = useState<any[]>([]);
  const [recentSearches, setRecentSearches] = useState<any[]>([]);
  const [fromError, setFromError] = useState(false);
  const [toError, setToError] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('recentFlightSearches').then(stored => {
      if (stored) setRecentSearches(JSON.parse(stored));
    }).catch(() => {});

    if (route.params?.prefillFrom && route.params?.prefillTo) {
      setSearched(false);
    }
  }, []);

  const saveSearch = async (f: string, t: string, d: string) => {
    try {
      const entry = { from: f, to: t, date: d };
      const existing = recentSearches.filter(r => !(r.from === f && r.to === t));
      const updated = [entry, ...existing].slice(0, 5);
      setRecentSearches(updated);
      await AsyncStorage.setItem('recentFlightSearches', JSON.stringify(updated));
    } catch {}
  };

  const loadCalendar = async (f: string, t: string, d: string) => {
    try {
      const month = d ? d.slice(0, 7) : new Date().toISOString().slice(0, 7);
      const res = await api.get(`/api/utility/flights/calendar?from=${encodeURIComponent(f)}&to=${encodeURIComponent(t)}&month=${month}`);
      setCalendarDays((res.data?.data?.days || []).slice(0, 7));
    } catch {}
  };

  const search = async () => {
    const fErr = !from.trim();
    const tErr = !to.trim();
    setFromError(fErr);
    setToError(tErr);
    if (fErr || tErr) return;
    setLoading(true);
    setSearched(true);
    try {
      const res = await api.get(
        `/api/utility/flights?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&date=${date}&passengers=${passengers}`
      );
      const d = res.data?.data;
      setFlights(d?.flights || d || []);
      setDataSource(d?.source || '');
      await saveSearch(from, to, date);
      loadCalendar(from, to, date);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const swap = () => { const t = from; setFrom(to); setTo(t); };

  const formatDuration = (mins: number) => `${Math.floor(mins / 60)}h ${mins % 60}m`;
  const formatTime = (dt: string) => dt ? new Date(dt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }) : '--';
  const formatCO2 = (mins: number) => `~${Math.round((mins / 60) * CO2_PER_HOUR)}kg CO₂`;

  const sorted = [...flights].sort((a, b) => {
    if (sortBy === 'price') return a.price_per_person - b.price_per_person;
    if (sortBy === 'duration') return a.duration_mins - b.duration_mins;
    return a.stops - b.stops;
  });

  const cheapestPrice = sorted.length ? sorted[0].price_per_person : null;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={22} color="#0066CC" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Flight Search</Text>
        <TouchableOpacity onPress={() => navigation.navigate('FlyAnywhere')}>
          <Text style={styles.flyAnywhereLink}>Fly Anywhere</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* Trip type */}
        <View style={styles.tripTypeTabs}>
          {TRIP_TYPES.map(type => (
            <TouchableOpacity
              key={type}
              style={[styles.tripTypeTab, tripType === type && styles.tripTypeTabActive]}
              onPress={() => setTripType(type)}
            >
              <Text style={[styles.tripTypeLabel, tripType === type && styles.tripTypeLabelActive]}>{type}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Search card */}
        <View style={styles.searchCard}>
          <View style={styles.routeRow}>
            <View style={{ flex: 1 }}>
              <View style={[styles.airportInput, fromError && styles.inputError]}>
                <Text style={styles.airportLabel}>FROM</Text>
                <TextInput
                  style={styles.airportText}
                  value={from}
                  onChangeText={v => { setFrom(v); if (v.trim()) setFromError(false); }}
                  placeholder="City or airport"
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="characters"
                />
              </View>
              {fromError && <Text style={styles.fieldError}>Enter origin city</Text>}
            </View>
            <TouchableOpacity style={styles.swapBtn} onPress={swap}>
              <MaterialIcons name="swap-horiz" size={22} color="#0066CC" />
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <View style={[styles.airportInput, toError && styles.inputError]}>
                <Text style={styles.airportLabel}>TO</Text>
                <TextInput
                  style={styles.airportText}
                  value={to}
                  onChangeText={v => { setTo(v); if (v.trim()) setToError(false); }}
                  placeholder="City or airport"
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="characters"
                />
              </View>
              {toError && <Text style={styles.fieldError}>Enter destination</Text>}
            </View>
          </View>

          <View style={styles.detailRow}>
            <View style={{ flex: tripType === 'Round Trip' ? 1 : 2 }}>
              <DatePicker value={date} onChange={setDate} placeholder="Departure" minDate={new Date().toISOString().split('T')[0]} />
            </View>
            {tripType === 'Round Trip' && (
              <View style={{ flex: 1 }}>
                <DatePicker value={returnDate} onChange={setReturnDate} placeholder="Return" minDate={date || new Date().toISOString().split('T')[0]} />
              </View>
            )}
          </View>

          <View style={styles.optionsRow}>
            <View style={styles.passengersField}>
              <Ionicons name="person-outline" size={15} color="#64748B" />
              <TextInput
                style={styles.detailInput}
                value={passengers}
                onChangeText={setPassengers}
                placeholder="1"
                placeholderTextColor="#94A3B8"
                keyboardType="number-pad"
              />
              <Text style={styles.passLabel}>pax</Text>
            </View>
            <TouchableOpacity style={styles.cabinPicker} onPress={() => setShowCabin(!showCabin)}>
              <Ionicons name="briefcase-outline" size={15} color={CABIN_COLORS[cabin]} />
              <Text style={[styles.cabinLabel, { color: CABIN_COLORS[cabin] }]}>{cabin}</Text>
              <Ionicons name={showCabin ? 'chevron-up' : 'chevron-down'} size={14} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          {showCabin && (
            <View style={styles.cabinMenu}>
              {CABIN_CLASSES.map(c => (
                <TouchableOpacity
                  key={c}
                  style={[styles.cabinOption, cabin === c && styles.cabinOptionActive]}
                  onPress={() => { setCabin(c); setShowCabin(false); }}
                >
                  <Text style={[styles.cabinOptionText, cabin === c && { color: '#0066CC', fontWeight: '700' }]}>{c}</Text>
                  {cabin === c && <Ionicons name="checkmark" size={16} color="#0066CC" />}
                </TouchableOpacity>
              ))}
            </View>
          )}

          <TouchableOpacity style={styles.searchBtn} onPress={search} disabled={loading}>
            {loading ? <ActivityIndicator color="white" size="small" /> : (
              <>
                <Ionicons name="search" size={18} color="white" />
                <Text style={styles.searchBtnText}>Search Flights</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Pre-search: advantages + recent searches + fly anywhere */}
        {!searched && !loading && (
          <>
            <View style={styles.advantageRow}>
              {[
                { icon: 'shield-checkmark-outline', text: 'Direct booking — no redirect' },
                { icon: 'pricetag-outline', text: 'All fees shown upfront' },
                { icon: 'leaf-outline', text: 'Carbon footprint shown' },
              ].map((a, i) => (
                <View key={i} style={styles.advantageItem}>
                  <Ionicons name={a.icon as any} size={18} color="#10B981" />
                  <Text style={styles.advantageText}>{a.text}</Text>
                </View>
              ))}
            </View>

            {recentSearches.length > 0 && (
              <View style={styles.recentSection}>
                <Text style={styles.recentTitle}>Recent Searches</Text>
                {recentSearches.map((r, i) => (
                  <TouchableOpacity
                    key={i}
                    style={styles.recentItem}
                    onPress={() => { setFrom(r.from); setTo(r.to); if (r.date) setDate(r.date); }}
                  >
                    <Ionicons name="time-outline" size={16} color="#94A3B8" />
                    <Text style={styles.recentText}>{r.from} → {r.to}</Text>
                    {r.date && <Text style={styles.recentDate}>{r.date}</Text>}
                    <Ionicons name="chevron-forward" size={14} color="#CBD5E1" style={{ marginLeft: 'auto' }} />
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <TouchableOpacity style={styles.flyAnywhereCard} onPress={() => navigation.navigate('FlyAnywhere')}>
              <View>
                <Text style={styles.flyAnywhereTitle}>Where can I go?</Text>
                <Text style={styles.flyAnywhereSub}>Discover destinations within your budget</Text>
              </View>
              <Ionicons name="earth-outline" size={36} color="rgba(255,255,255,0.6)" />
            </TouchableOpacity>
          </>
        )}

        {/* Price Calendar */}
        {searched && calendarDays.length > 0 && (
          <View style={styles.calendarSection}>
            <Text style={styles.calendarTitle}>Cheapest dates</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.calendarRow}>
              {calendarDays.map((day: any) => {
                const isSelected = day.date === date;
                const isCheapest = calendarDays.length > 0 && calendarDays.every(d => d.price >= day.price);
                return (
                  <TouchableOpacity
                    key={day.date}
                    style={[styles.calDay, isSelected && styles.calDaySelected, isCheapest && !isSelected && styles.calDayCheapest]}
                    onPress={() => { setDate(day.date); search(); }}
                  >
                    <Text style={[styles.calDayName, isSelected && { color: 'white' }]}>
                      {new Date(day.date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short' })}
                    </Text>
                    <Text style={[styles.calDayNum, isSelected && { color: 'white' }]}>
                      {new Date(day.date + 'T12:00:00').getDate()}
                    </Text>
                    <Text style={[styles.calPrice, isSelected && { color: 'rgba(255,255,255,0.9)' }, isCheapest && !isSelected && { color: '#10B981', fontWeight: '700' }]}>
                      ${day.price}
                    </Text>
                    {isCheapest && !isSelected && (
                      <View style={styles.cheapestBadge}>
                        <Text style={styles.cheapestText}>Low</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {searched && (
          <>
            {/* Sort row */}
            <View style={styles.sortRow}>
              {(['price', 'duration', 'stops'] as const).map(s => (
                <TouchableOpacity
                  key={s}
                  style={[styles.sortChip, sortBy === s && styles.sortChipActive]}
                  onPress={() => setSortBy(s)}
                >
                  <Text style={[styles.sortText, sortBy === s && styles.sortTextActive]}>
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
              <Text style={styles.resultsCount}>
                {flights.length} flights{dataSource === 'amadeus' ? ' · Live' : ''}
              </Text>
            </View>

            {cheapestPrice && (
              <View style={styles.trendBanner}>
                <Ionicons name="shield-checkmark" size={14} color="#10B981" />
                <Text style={styles.trendText}>
                  From <Text style={{ fontWeight: 'bold', color: '#10B981' }}>${cheapestPrice}</Text>/person · You book directly, no markups
                </Text>
              </View>
            )}

            {sorted.map((flight: any) => (
              <View key={flight.id} style={styles.flightCard}>
                <View style={styles.flightTop}>
                  <View style={styles.airlineRow}>
                    <View style={styles.airlineBubble}>
                      <Text style={styles.airlineInitials}>{flight.airline.slice(0, 2)}</Text>
                    </View>
                    <View>
                      <Text style={styles.airlineName}>{flight.airline}</Text>
                      <Text style={styles.flightNum}>{flight.flight_number}</Text>
                    </View>
                  </View>
                  <View style={styles.badgesRow}>
                    <View style={[styles.stopsBadge, flight.stops === 0 && styles.directBadge]}>
                      <Text style={[styles.stopsText, flight.stops === 0 && styles.directText]}>
                        {flight.stops === 0 ? 'Direct' : `${flight.stops} stop`}
                      </Text>
                    </View>
                    {flight.price_per_person === cheapestPrice && (
                      <View style={styles.bestDealBadge}>
                        <Text style={styles.bestDealText}>Best deal</Text>
                      </View>
                    )}
                  </View>
                </View>

                <View style={styles.timeRow}>
                  <View style={styles.timeBlock}>
                    <Text style={styles.time}>{formatTime(flight.departure)}</Text>
                    <Text style={styles.airport}>{(from || '').slice(0, 3).toUpperCase()}</Text>
                  </View>
                  <View style={styles.durationBlock}>
                    <View style={styles.durationLine} />
                    <Ionicons name="airplane" size={14} color="#0066CC" style={styles.planeIcon} />
                    <Text style={styles.duration}>{formatDuration(flight.duration_mins)}</Text>
                    <Text style={styles.co2}>{formatCO2(flight.duration_mins)}</Text>
                  </View>
                  <View style={styles.timeBlock}>
                    <Text style={styles.time}>{formatTime(flight.arrival)}</Text>
                    <Text style={styles.airport}>{(to || '').slice(0, 3).toUpperCase()}</Text>
                  </View>
                </View>

                <View style={styles.flightFooter}>
                  <View>
                    <Text style={styles.priceTotal}>${flight.total_price}</Text>
                    <Text style={styles.pricePerPerson}>${flight.price_per_person}/person · {flight.seats_left} seats</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.selectBtn}
                    onPress={() => navigation.navigate('BookingCheckout', {
                      flight,
                      bookingType: 'flight',
                      passengers: parseInt(passengers) || 1,
                    })}
                  >
                    <Text style={styles.selectBtnText}>Book Now</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={styles.bundleHint}
                  onPress={() => navigation.navigate('Explore', { initialCategory: 'city' })}
                >
                  <Ionicons name="bed-outline" size={13} color="#7C3AED" />
                  <Text style={styles.bundleHintText}>Also find hotels in {to} — bundle & save</Text>
                  <Ionicons name="chevron-forward" size={13} color="#7C3AED" />
                </TouchableOpacity>
              </View>
            ))}
          </>
        )}

        {!searched && !loading && (
          <View style={styles.promoPlaceholder}>
            <Ionicons name="airplane-outline" size={52} color="#CBD5E1" />
            <Text style={styles.promoTitle}>Find the best flights</Text>
            <Text style={styles.promoSub}>Real prices · Direct booking · No redirects</Text>
          </View>
        )}

        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(t: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: t.background },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: t.surface, borderBottomWidth: 1, borderBottomColor: t.border },
    headerTitle: { fontSize: 18, fontWeight: 'bold', color: t.text },
    flyAnywhereLink: { fontSize: 13, color: t.primary, fontWeight: '700' },

    tripTypeTabs: { flexDirection: 'row', marginHorizontal: 16, marginTop: 14, backgroundColor: t.chip, borderRadius: 12, padding: 4, gap: 4 },
    tripTypeTab: { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center' },
    tripTypeTabActive: { backgroundColor: t.surface, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, elevation: 2 },
    tripTypeLabel: { fontSize: 13, fontWeight: '600', color: t.textMuted },
    tripTypeLabelActive: { color: t.primary },

    searchCard: { backgroundColor: t.card, margin: 16, borderRadius: 20, padding: 20, shadowColor: '#000', shadowOpacity: t.isDark ? 0.2 : 0.06, shadowRadius: 8, elevation: 3, gap: 14 },
    routeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    airportInput: { flex: 1, backgroundColor: t.input, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: t.inputBorder },
    airportLabel: { fontSize: 10, fontWeight: '700', color: t.textMuted, marginBottom: 4, letterSpacing: 0.5 },
    airportText: { fontSize: 16, fontWeight: '600', color: t.text },
    swapBtn: { backgroundColor: t.primaryLight, borderRadius: 20, padding: 8 },
    detailRow: { flexDirection: 'row', gap: 10 },
    optionsRow: { flexDirection: 'row', gap: 10 },
    passengersField: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: t.input, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 11, borderWidth: 1, borderColor: t.inputBorder },
    detailInput: { flex: 1, fontSize: 14, color: t.text },
    passLabel: { fontSize: 12, color: t.textMuted },
    cabinPicker: { flex: 2, flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: t.input, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 11, borderWidth: 1, borderColor: t.inputBorder },
    cabinLabel: { flex: 1, fontSize: 13, fontWeight: '600' },
    cabinMenu: { backgroundColor: t.input, borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: t.inputBorder },
    cabinOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: t.border },
    cabinOptionActive: { backgroundColor: t.primaryLight },
    cabinOptionText: { fontSize: 14, color: t.chipText, fontWeight: '500' },
    searchBtn: { backgroundColor: t.primary, borderRadius: 14, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    searchBtnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },

    advantageRow: { paddingHorizontal: 16, gap: 8, marginBottom: 16 },
    advantageItem: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
    advantageText: { fontSize: 13, color: t.textSub },

    recentSection: { backgroundColor: t.card, marginHorizontal: 16, borderRadius: 16, padding: 16, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, elevation: 2 },
    recentTitle: { fontSize: 13, fontWeight: '700', color: t.textMuted, marginBottom: 10, letterSpacing: 0.3 },
    recentItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: t.borderLight },
    recentText: { fontSize: 14, fontWeight: '600', color: t.text, flex: 1 },
    recentDate: { fontSize: 12, color: t.textMuted },

    flyAnywhereCard: { backgroundColor: '#7C3AED', marginHorizontal: 16, borderRadius: 16, padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
    flyAnywhereTitle: { fontSize: 17, fontWeight: 'bold', color: 'white', marginBottom: 4 },
    flyAnywhereSub: { fontSize: 12, color: 'rgba(255,255,255,0.75)' },

    calendarSection: { marginHorizontal: 16, marginBottom: 12 },
    calendarTitle: { fontSize: 13, fontWeight: '700', color: t.textSub, marginBottom: 10, letterSpacing: 0.3 },
    calendarRow: { gap: 8, paddingRight: 16 },
    calDay: { alignItems: 'center', backgroundColor: t.card, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 10, minWidth: 66, borderWidth: 1, borderColor: t.border },
    calDaySelected: { backgroundColor: t.primary, borderColor: t.primary },
    calDayCheapest: { borderColor: '#10B981', borderWidth: 2 },
    calDayName: { fontSize: 11, color: t.textMuted, marginBottom: 2 },
    calDayNum: { fontSize: 16, fontWeight: 'bold', color: t.text, marginBottom: 4 },
    calPrice: { fontSize: 12, color: t.textSub },
    cheapestBadge: { backgroundColor: '#D1FAE5', borderRadius: 6, paddingHorizontal: 5, paddingVertical: 2, marginTop: 3 },
    cheapestText: { fontSize: 10, color: '#065F46', fontWeight: '700' },

    sortRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 8, marginBottom: 8 },
    sortChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: t.chip },
    sortChipActive: { backgroundColor: t.primary },
    sortText: { fontSize: 13, fontWeight: '600', color: t.textSub },
    sortTextActive: { color: 'white' },
    resultsCount: { marginLeft: 'auto', fontSize: 12, color: t.textMuted },

    trendBanner: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: t.isDark ? 'rgba(16,185,129,0.15)' : '#D1FAE5', marginHorizontal: 16, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, marginBottom: 10 },
    trendText: { fontSize: 12, color: t.isDark ? '#34D399' : '#065F46', flex: 1 },

    flightCard: { backgroundColor: t.card, marginHorizontal: 16, marginBottom: 12, borderRadius: 16, padding: 16, shadowColor: '#000', shadowOpacity: t.isDark ? 0.2 : 0.05, shadowRadius: 6, elevation: 2 },
    flightTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
    airlineRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    airlineBubble: { width: 36, height: 36, borderRadius: 18, backgroundColor: t.primary, justifyContent: 'center', alignItems: 'center' },
    airlineInitials: { color: 'white', fontWeight: 'bold', fontSize: 14 },
    airlineName: { fontSize: 14, fontWeight: '600', color: t.text },
    flightNum: { fontSize: 12, color: t.textSub },
    badgesRow: { flexDirection: 'row', gap: 6, alignItems: 'center' },
    stopsBadge: { backgroundColor: '#FEF3C7', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
    directBadge: { backgroundColor: '#D1FAE5' },
    stopsText: { fontSize: 12, fontWeight: '600', color: '#92400E' },
    directText: { color: '#065F46' },
    bestDealBadge: { backgroundColor: '#DBEAFE', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
    bestDealText: { fontSize: 11, fontWeight: '700', color: '#1D4ED8' },

    timeRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
    timeBlock: { alignItems: 'center', width: 60 },
    time: { fontSize: 18, fontWeight: 'bold', color: t.text },
    airport: { fontSize: 11, color: t.textMuted, marginTop: 2 },
    durationBlock: { flex: 1, alignItems: 'center', position: 'relative' },
    durationLine: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: t.border, top: '35%' },
    planeIcon: { backgroundColor: t.card, paddingHorizontal: 4 },
    duration: { fontSize: 11, color: t.textMuted, marginTop: 4 },
    co2: { fontSize: 10, color: '#10B981', marginTop: 2 },

    flightFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: t.borderLight, paddingTop: 12 },
    priceTotal: { fontSize: 22, fontWeight: 'bold', color: t.primary },
    pricePerPerson: { fontSize: 11, color: t.textMuted },
    selectBtn: { backgroundColor: t.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
    selectBtnText: { color: 'white', fontWeight: '700', fontSize: 14 },

    bundleHint: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: t.borderLight },
    bundleHintText: { flex: 1, fontSize: 12, color: '#7C3AED', fontWeight: '500' },

    promoPlaceholder: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 40, gap: 12 },
    promoTitle: { fontSize: 20, fontWeight: 'bold', color: t.textMuted },
    promoSub: { fontSize: 14, color: t.textMuted, textAlign: 'center', lineHeight: 20 },

    inputError: { borderColor: '#EF4444', borderWidth: 1.5 },
    fieldError: { fontSize: 11, color: '#EF4444', marginTop: 4, paddingLeft: 2 },
  });
}
