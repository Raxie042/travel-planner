import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme, ThemeColors } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';

const MOCK_RESTAURANTS = [
  { id: '1', name: 'Nobu London', cuisine: 'Japanese', priceLevel: 4, rating: 4.8, reviews: 2340, address: 'Old Park Lane, London', times: ['18:00', '18:30', '19:00', '20:30', '21:00'], tags: ['Michelin Star', 'Celebrity favourite'], distance: '0.4 km' },
  { id: '2', name: 'Sketch', cuisine: 'European', priceLevel: 4, rating: 4.7, reviews: 1870, address: '9 Conduit St, London', times: ['12:30', '13:00', '19:30', '20:00', '20:30'], tags: ['Art deco', 'Instagram worthy'], distance: '0.7 km' },
  { id: '3', name: 'Dishoom', cuisine: 'Indian', priceLevel: 2, rating: 4.9, reviews: 5420, address: '12 Upper St Martin\'s Ln', times: ['12:00', '12:30', '13:00', '18:00', '19:00', '19:30'], tags: ['Iconic', 'Breakfast famous'], distance: '1.1 km' },
  { id: '4', name: 'Chiltern Firehouse', cuisine: 'American', priceLevel: 4, rating: 4.6, reviews: 1230, address: '1 Chiltern St, London', times: ['12:00', '19:00', '19:30', '20:00', '21:30'], tags: ['Celebrity hotspot', 'Historic building'], distance: '0.9 km' },
  { id: '5', name: "Gordon Ramsay's", cuisine: 'French', priceLevel: 4, rating: 4.7, reviews: 986, address: '68 Royal Hospital Rd', times: ['12:00', '12:30', '19:00', '19:30', '20:00'], tags: ['3 Michelin Stars', 'Legendary'], distance: '2.3 km' },
  { id: '6', name: 'Padella', cuisine: 'Italian', priceLevel: 2, rating: 4.8, reviews: 3210, address: '6 Southwark St, London', times: ['12:00', '12:30', '17:30', '18:00', '18:30'], tags: ['Fresh pasta', 'Great value'], distance: '1.8 km' },
];

const CUISINES = ['All', 'Japanese', 'European', 'Indian', 'American', 'French', 'Italian'];

export default function RestaurantBookingScreen() {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const showToast = useToast();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [cuisine, setCuisine] = useState('All');
  const [date, setDate] = useState('2026-07-15');
  const [guests, setGuests] = useState(2);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(true);
  const [bookingModal, setBookingModal] = useState<{ restaurant: typeof MOCK_RESTAURANTS[0]; time: string } | null>(null);
  const [confirming, setConfirming] = useState(false);

  const filtered = MOCK_RESTAURANTS.filter(r =>
    (cuisine === 'All' || r.cuisine === cuisine) &&
    (!query || r.name.toLowerCase().includes(query.toLowerCase()))
  );

  const confirm = async () => {
    setConfirming(true);
    await new Promise(r => setTimeout(r, 1500));
    setConfirming(false);
    setBookingModal(null);
    showToast(`Booked at ${bookingModal?.restaurant.name} for ${bookingModal?.time}!`, 'success');
  };

  const priceLabel = (n: number) => '£'.repeat(n);
  const stars = (n: number) => '★'.repeat(Math.round(n));

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Restaurant Booking</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {/* Search bar */}
        <View style={styles.searchRow}>
          <View style={styles.searchInput}>
            <Ionicons name="search-outline" size={16} color={theme.textSub} />
            <TextInput
              style={styles.searchText} value={query} onChangeText={setQuery}
              placeholder="Search restaurants…" placeholderTextColor={theme.placeholder}
            />
          </View>
        </View>

        {/* Date & guests */}
        <View style={styles.filtersRow}>
          <View style={styles.dateField}>
            <Ionicons name="calendar-outline" size={14} color={theme.textSub} />
            <TextInput style={styles.dateInput} value={date} onChangeText={setDate} placeholder="Date" placeholderTextColor={theme.placeholder} />
          </View>
          <View style={styles.guestField}>
            <TouchableOpacity onPress={() => setGuests(Math.max(1, guests - 1))}>
              <Ionicons name="remove-circle-outline" size={20} color="#0066CC" />
            </TouchableOpacity>
            <Text style={styles.guestNum}>{guests} guest{guests > 1 ? 's' : ''}</Text>
            <TouchableOpacity onPress={() => setGuests(guests + 1)}>
              <Ionicons name="add-circle-outline" size={20} color="#0066CC" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Cuisine filter */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.cuisineScroll}>
          {CUISINES.map(c => (
            <TouchableOpacity key={c} style={[styles.cuisineChip, cuisine === c && styles.cuisineChipActive]} onPress={() => setCuisine(c)}>
              <Text style={[styles.cuisineText, cuisine === c && styles.cuisineTextActive]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.resultCount}>{filtered.length} restaurants near you</Text>

        {filtered.map(r => (
          <View key={r.id} style={styles.card}>
            <View style={styles.cardTop}>
              <View style={styles.cardLeft}>
                <Text style={styles.restName}>{r.name}</Text>
                <Text style={styles.restMeta}>{r.cuisine} · {priceLabel(r.priceLevel)} · {r.distance}</Text>
                <View style={styles.ratingRow}>
                  <Text style={styles.stars}>{stars(r.rating)}</Text>
                  <Text style={styles.rating}>{r.rating}</Text>
                  <Text style={styles.reviews}>({r.reviews.toLocaleString()} reviews)</Text>
                </View>
                <View style={styles.tagRow}>
                  {r.tags.map(tag => (
                    <View key={tag} style={styles.tag}><Text style={styles.tagText}>{tag}</Text></View>
                  ))}
                </View>
              </View>
            </View>
            <View style={styles.timesRow}>
              {r.times.map(time => (
                <TouchableOpacity
                  key={time} style={styles.timeBtn}
                  onPress={() => setBookingModal({ restaurant: r, time })}
                >
                  <Text style={styles.timeText}>{time}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Booking confirmation */}
      {bookingModal && (
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Confirm Reservation</Text>
            <View style={styles.modalDetail}>
              <Ionicons name="restaurant-outline" size={18} color="#0066CC" />
              <Text style={styles.modalText}>{bookingModal.restaurant.name}</Text>
            </View>
            <View style={styles.modalDetail}>
              <Ionicons name="time-outline" size={18} color="#0066CC" />
              <Text style={styles.modalText}>{date} at {bookingModal.time}</Text>
            </View>
            <View style={styles.modalDetail}>
              <Ionicons name="people-outline" size={18} color="#0066CC" />
              <Text style={styles.modalText}>{guests} guest{guests > 1 ? 's' : ''}</Text>
            </View>
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setBookingModal(null)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmBtn} onPress={confirm} disabled={confirming}>
                {confirming ? <ActivityIndicator color="white" size="small" /> : <Text style={styles.confirmText}>Confirm</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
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
    searchRow: { marginBottom: 10 },
    searchInput: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      backgroundColor: t.card, borderRadius: 12, borderWidth: 1, borderColor: t.border, paddingHorizontal: 12, paddingVertical: 10,
    },
    searchText: { flex: 1, fontSize: 14, color: t.text },
    filtersRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
    dateField: {
      flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8,
      backgroundColor: t.card, borderRadius: 10, borderWidth: 1, borderColor: t.border, paddingHorizontal: 10, paddingVertical: 8,
    },
    dateInput: { flex: 1, fontSize: 13, color: t.text },
    guestField: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: t.card, borderRadius: 10, borderWidth: 1, borderColor: t.border, paddingHorizontal: 10, paddingVertical: 8 },
    guestNum: { fontSize: 13, fontWeight: '600', color: t.text, minWidth: 60, textAlign: 'center' },
    cuisineScroll: { marginBottom: 12 },
    cuisineChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: t.card, borderWidth: 1, borderColor: t.border, marginRight: 8 },
    cuisineChipActive: { backgroundColor: '#0066CC', borderColor: '#0066CC' },
    cuisineText: { fontSize: 13, fontWeight: '600', color: t.textSub },
    cuisineTextActive: { color: 'white' },
    resultCount: { fontSize: 13, color: t.textSub, marginBottom: 12 },
    card: { backgroundColor: t.card, borderRadius: 14, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: t.border },
    cardTop: { marginBottom: 12 },
    cardLeft: {},
    restName: { fontSize: 16, fontWeight: '700', color: t.text, marginBottom: 2 },
    restMeta: { fontSize: 12, color: t.textSub, marginBottom: 4 },
    ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 6 },
    stars: { fontSize: 12, color: '#F59E0B' },
    rating: { fontSize: 12, fontWeight: '700', color: t.text },
    reviews: { fontSize: 11, color: t.textSub },
    tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    tag: { backgroundColor: '#EFF6FF', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
    tagText: { fontSize: 11, color: '#0066CC', fontWeight: '600' },
    timesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    timeBtn: { backgroundColor: '#0066CC', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
    timeText: { color: 'white', fontSize: 13, fontWeight: '700' },
    modalOverlay: {
      position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end',
    },
    modal: { backgroundColor: t.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24 },
    modalTitle: { fontSize: 18, fontWeight: '700', color: t.text, marginBottom: 20 },
    modalDetail: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
    modalText: { fontSize: 15, color: t.text },
    modalBtns: { flexDirection: 'row', gap: 12, marginTop: 20 },
    cancelBtn: { flex: 1, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: t.border, alignItems: 'center' },
    cancelText: { fontSize: 15, fontWeight: '600', color: t.textSub },
    confirmBtn: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: '#0066CC', alignItems: 'center' },
    confirmText: { fontSize: 15, fontWeight: '700', color: 'white' },
  });
}
