import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme, ThemeColors } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';

const ACTIVITIES = [
  { id: '1', title: 'Skip-the-Line Colosseum Tour', city: 'Rome', category: 'Culture', duration: '3h', price: 49, rating: 4.9, reviews: 8421, maxGroup: 15, tags: ['Guided', 'Small group', 'Skip-the-line'], included: ['Expert guide', 'Entry tickets', 'Underground access'] },
  { id: '2', title: 'Eiffel Tower Summit & Seine Cruise', city: 'Paris', category: 'Sightseeing', duration: '4h', price: 79, rating: 4.8, reviews: 5230, maxGroup: 20, tags: ['Combo', 'Skip-the-line'], included: ['Summit access', '1hr Seine cruise', 'Guide'] },
  { id: '3', title: 'Bali Ubud Cycling & Cooking Class', city: 'Bali', category: 'Food & Culture', duration: '8h', price: 65, rating: 4.9, reviews: 3120, maxGroup: 10, tags: ['Small group', 'Lunch included', 'Cultural'], included: ['Bike rental', 'Cooking class', 'Lunch', 'Hotel pickup'] },
  { id: '4', title: 'Tokyo Street Food Night Walk', city: 'Tokyo', category: 'Food', duration: '3h', price: 55, rating: 4.8, reviews: 2870, maxGroup: 12, tags: ['Evening', 'Foodie', 'Small group'], included: ['8 food tastings', 'Drinks', 'Local guide'] },
  { id: '5', title: 'Santorini Sunset Catamaran Cruise', city: 'Santorini', category: 'Adventure', duration: '5h', price: 89, rating: 4.9, reviews: 4560, maxGroup: 20, tags: ['BBQ included', 'Snorkelling', 'Sunset'], included: ['BBQ dinner', 'Open bar', 'Snorkel gear', 'Hotel transfer'] },
  { id: '6', title: 'London Harry Potter Studio Tour', city: 'London', category: 'Entertainment', duration: '6h', price: 59, rating: 4.7, reviews: 9120, maxGroup: 40, tags: ['Family friendly', 'Transportation included'], included: ['Return transport', 'Entry ticket', 'Guide'] },
  { id: '7', title: 'Dubai Desert Safari & Dune Bashing', city: 'Dubai', category: 'Adventure', duration: '6h', price: 75, rating: 4.8, reviews: 6780, maxGroup: 30, tags: ['Thrilling', 'BBQ dinner', 'Camel ride'], included: ['4x4 dune bashing', 'Camel ride', 'BBQ dinner', 'Entertainment'] },
];

const CATEGORIES = ['All', 'Culture', 'Sightseeing', 'Food', 'Food & Culture', 'Adventure', 'Entertainment'];

export default function ActivityBookingScreen() {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const showToast = useToast();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [guests, setGuests] = useState(2);
  const [selected, setSelected] = useState<typeof ACTIVITIES[0] | null>(null);
  const [confirming, setConfirming] = useState(false);

  const filtered = ACTIVITIES.filter(a =>
    (category === 'All' || a.category === category) &&
    (!query || a.title.toLowerCase().includes(query.toLowerCase()) || a.city.toLowerCase().includes(query.toLowerCase()))
  );

  const book = async () => {
    if (!selected) return;
    setConfirming(true);
    await new Promise(r => setTimeout(r, 1500));
    setConfirming(false);
    setSelected(null);
    showToast(`Booked "${selected.title}"! Confirmation emailed.`, 'success');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Activities & Tours</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.searchRow}>
          <Ionicons name="search-outline" size={16} color={theme.textSub} />
          <TextInput
            style={styles.searchInput} value={query} onChangeText={setQuery}
            placeholder="Search activities or city…" placeholderTextColor={theme.placeholder}
          />
        </View>

        <View style={styles.guestRow}>
          <Ionicons name="people-outline" size={16} color={theme.textSub} />
          <Text style={styles.guestLabel}>Guests:</Text>
          <TouchableOpacity onPress={() => setGuests(Math.max(1, guests - 1))}>
            <Ionicons name="remove-circle-outline" size={22} color="#0066CC" />
          </TouchableOpacity>
          <Text style={styles.guestNum}>{guests}</Text>
          <TouchableOpacity onPress={() => setGuests(guests + 1)}>
            <Ionicons name="add-circle-outline" size={22} color="#0066CC" />
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
          {CATEGORIES.map(c => (
            <TouchableOpacity key={c} style={[styles.catChip, category === c && styles.catChipActive]} onPress={() => setCategory(c)}>
              <Text style={[styles.catText, category === c && styles.catTextActive]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.count}>{filtered.length} activities found</Text>

        {filtered.map(a => (
          <View key={a.id} style={styles.card}>
            <View style={styles.cardBadgeRow}>
              <View style={styles.catBadge}><Text style={styles.catBadgeText}>{a.category}</Text></View>
              <Text style={styles.city}>{a.city}</Text>
            </View>
            <Text style={styles.actTitle}>{a.title}</Text>
            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <Ionicons name="time-outline" size={13} color={theme.textSub} />
                <Text style={styles.metaText}>{a.duration}</Text>
              </View>
              <View style={styles.metaItem}>
                <Ionicons name="star" size={13} color="#F59E0B" />
                <Text style={styles.metaText}>{a.rating} ({a.reviews.toLocaleString()})</Text>
              </View>
              <View style={styles.metaItem}>
                <Ionicons name="people-outline" size={13} color={theme.textSub} />
                <Text style={styles.metaText}>Max {a.maxGroup}</Text>
              </View>
            </View>
            <View style={styles.tagRow}>
              {a.tags.map(t => <View key={t} style={styles.tag}><Text style={styles.tagText}>{t}</Text></View>)}
            </View>
            <View style={styles.includedRow}>
              {a.included.map(i => (
                <View key={i} style={styles.includedItem}>
                  <Ionicons name="checkmark-circle" size={12} color="#10B981" />
                  <Text style={styles.includedText}>{i}</Text>
                </View>
              ))}
            </View>
            <View style={styles.cardBottom}>
              <View>
                <Text style={styles.price}>${a.price}<Text style={styles.pricePer}> /person</Text></Text>
                <Text style={styles.priceTotal}>Total: ${a.price * guests}</Text>
              </View>
              <TouchableOpacity style={styles.bookBtn} onPress={() => setSelected(a)}>
                <Text style={styles.bookBtnText}>Book Now</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
        <View style={{ height: 40 }} />
      </ScrollView>

      {selected && (
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Confirm Booking</Text>
            <Text style={styles.modalActivity}>{selected.title}</Text>
            <View style={styles.modalRow}>
              <Text style={styles.modalLabel}>Guests</Text>
              <Text style={styles.modalVal}>{guests} person{guests > 1 ? 's' : ''}</Text>
            </View>
            <View style={styles.modalRow}>
              <Text style={styles.modalLabel}>Duration</Text>
              <Text style={styles.modalVal}>{selected.duration}</Text>
            </View>
            <View style={[styles.modalRow, styles.modalTotal]}>
              <Text style={styles.modalTotalLabel}>Total</Text>
              <Text style={styles.modalTotalVal}>${selected.price * guests}</Text>
            </View>
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setSelected(null)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmBtn} onPress={book} disabled={confirming}>
                {confirming ? <ActivityIndicator color="white" size="small" /> : <Text style={styles.confirmText}>Pay & Book</Text>}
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
    searchRow: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      backgroundColor: t.card, borderRadius: 12, borderWidth: 1, borderColor: t.border,
      paddingHorizontal: 12, paddingVertical: 10, marginBottom: 10,
    },
    searchInput: { flex: 1, fontSize: 14, color: t.text },
    guestRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
    guestLabel: { fontSize: 13, color: t.textSub, flex: 1 },
    guestNum: { fontSize: 16, fontWeight: '700', color: t.text, minWidth: 24, textAlign: 'center' },
    catScroll: { marginBottom: 12 },
    catChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: t.card, borderWidth: 1, borderColor: t.border, marginRight: 8 },
    catChipActive: { backgroundColor: '#0066CC', borderColor: '#0066CC' },
    catText: { fontSize: 13, fontWeight: '600', color: t.textSub },
    catTextActive: { color: 'white' },
    count: { fontSize: 13, color: t.textSub, marginBottom: 12 },
    card: { backgroundColor: t.card, borderRadius: 14, padding: 14, marginBottom: 14, borderWidth: 1, borderColor: t.border },
    cardBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
    catBadge: { backgroundColor: '#EFF6FF', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
    catBadgeText: { fontSize: 11, color: '#0066CC', fontWeight: '700' },
    city: { fontSize: 12, color: t.textSub },
    actTitle: { fontSize: 15, fontWeight: '700', color: t.text, marginBottom: 8 },
    metaRow: { flexDirection: 'row', gap: 16, marginBottom: 8 },
    metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    metaText: { fontSize: 12, color: t.textSub },
    tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
    tag: { backgroundColor: t.chip, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
    tagText: { fontSize: 11, color: t.chipText, fontWeight: '600' },
    includedRow: { gap: 4, marginBottom: 12 },
    includedItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    includedText: { fontSize: 12, color: t.text },
    cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTopWidth: 1, borderTopColor: t.border },
    price: { fontSize: 20, fontWeight: '800', color: t.text },
    pricePer: { fontSize: 13, fontWeight: '400', color: t.textSub },
    priceTotal: { fontSize: 12, color: t.textSub },
    bookBtn: { backgroundColor: '#0066CC', borderRadius: 10, paddingHorizontal: 20, paddingVertical: 10 },
    bookBtnText: { color: 'white', fontWeight: '700', fontSize: 14 },
    overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modal: { backgroundColor: t.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24 },
    modalTitle: { fontSize: 18, fontWeight: '700', color: t.text, marginBottom: 8 },
    modalActivity: { fontSize: 14, color: t.textSub, marginBottom: 16, lineHeight: 20 },
    modalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: t.border },
    modalLabel: { fontSize: 14, color: t.textSub },
    modalVal: { fontSize: 14, fontWeight: '600', color: t.text },
    modalTotal: { borderBottomWidth: 0, paddingTop: 14 },
    modalTotalLabel: { fontSize: 16, fontWeight: '700', color: t.text },
    modalTotalVal: { fontSize: 22, fontWeight: '800', color: '#0066CC' },
    modalBtns: { flexDirection: 'row', gap: 12, marginTop: 20 },
    cancelBtn: { flex: 1, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: t.border, alignItems: 'center' },
    cancelText: { fontSize: 15, fontWeight: '600', color: t.textSub },
    confirmBtn: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: '#0066CC', alignItems: 'center' },
    confirmText: { fontSize: 15, fontWeight: '700', color: 'white' },
  });
}
