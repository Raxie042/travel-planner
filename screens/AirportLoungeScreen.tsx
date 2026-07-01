import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  TextInput, Modal, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme, ThemeColors } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';

interface Lounge {
  id: string;
  name: string;
  airport: string;
  airportCode: string;
  terminal: string;
  hours: string;
  rating: number;
  reviews: number;
  amenities: string[];
  access: AccessMethod[];
  walkInPrice: number | null;
  distanceFromGate: string;
  capacity: number;
  currentOccupancy: 'Low' | 'Moderate' | 'High';
}

interface AccessMethod {
  type: 'card' | 'membership' | 'walkin' | 'priority';
  name: string;
  detail: string;
}

const LOUNGES: Lounge[] = [
  {
    id: '1', name: 'British Airways Galleries Club', airport: 'London Heathrow', airportCode: 'LHR',
    terminal: 'T5', hours: '05:00 – 22:00', rating: 4.6, reviews: 3241,
    amenities: ['Full hot buffet', 'Open bar', 'Showers', 'Spa treatments', 'Fast Wi-Fi', 'Business centre'],
    access: [
      { type: 'membership', name: 'BA Executive Club', detail: 'Gold / Silver members' },
      { type: 'card', name: 'Amex Platinum', detail: 'Centurion & Platinum cardholders' },
      { type: 'walkin', name: 'Walk-in', detail: 'Pay at the door' },
    ],
    walkInPrice: 65, distanceFromGate: '3 min walk', capacity: 280, currentOccupancy: 'Moderate',
  },
  {
    id: '2', name: 'No. 1 Traveller Lounge', airport: 'London Heathrow', airportCode: 'LHR',
    terminal: 'T2', hours: '04:30 – 21:30', rating: 4.4, reviews: 1870,
    amenities: ['Barista coffee', 'Cocktail bar', 'Sleeping pods', 'Shower suites', 'Wi-Fi'],
    access: [
      { type: 'priority', name: 'Priority Pass', detail: 'All tiers' },
      { type: 'card', name: 'Amex Gold+', detail: 'Selected Amex cards' },
      { type: 'walkin', name: 'Walk-in', detail: 'Pay at the door' },
    ],
    walkInPrice: 45, distanceFromGate: '5 min walk', capacity: 150, currentOccupancy: 'Low',
  },
  {
    id: '3', name: 'Emirates Business Class Lounge', airport: 'Dubai International', airportCode: 'DXB',
    terminal: 'T3', hours: '24 hours', rating: 4.9, reviews: 8120,
    amenities: ['Fine dining restaurant', 'Spa & pool', 'Showers', 'Gaming zone', 'Cigar lounge', 'Chauffeur service'],
    access: [
      { type: 'membership', name: 'Business Class', detail: 'Emirates business class passengers' },
      { type: 'membership', name: 'Skywards Platinum', detail: 'Platinum tier members' },
    ],
    walkInPrice: null, distanceFromGate: '2 min walk', capacity: 500, currentOccupancy: 'Moderate',
  },
  {
    id: '4', name: 'Plaza Premium Lounge', airport: 'Dubai International', airportCode: 'DXB',
    terminal: 'T1', hours: '24 hours', rating: 4.3, reviews: 2340,
    amenities: ['Hot meals', 'Alcoholic beverages', 'Showers', 'Wi-Fi', 'Children\'s area'],
    access: [
      { type: 'priority', name: 'Priority Pass', detail: 'All tiers' },
      { type: 'card', name: 'Dragon Pass', detail: 'All tiers' },
      { type: 'walkin', name: 'Walk-in', detail: 'Pay at the door' },
    ],
    walkInPrice: 55, distanceFromGate: '8 min walk', capacity: 200, currentOccupancy: 'High',
  },
  {
    id: '5', name: 'Centurion Lounge', airport: 'JFK International', airportCode: 'JFK',
    terminal: 'T4', hours: '05:30 – 22:00', rating: 4.7, reviews: 5670,
    amenities: ['Chef-curated menu', 'Craft cocktail bar', 'Spa services', 'Showers', 'Family room', 'Fast Wi-Fi'],
    access: [
      { type: 'card', name: 'Amex Centurion', detail: 'Centurion cardholders + 2 guests' },
      { type: 'card', name: 'Amex Platinum', detail: 'Platinum cardholders + 2 guests' },
    ],
    walkInPrice: null, distanceFromGate: '6 min walk', capacity: 180, currentOccupancy: 'High',
  },
  {
    id: '6', name: 'Delta Sky Club', airport: 'JFK International', airportCode: 'JFK',
    terminal: 'T4', hours: '05:00 – 23:00', rating: 4.2, reviews: 3890,
    amenities: ['Buffet dining', 'Open bar', 'Showers', 'Sky Spa', 'Wi-Fi', 'Flight monitors'],
    access: [
      { type: 'membership', name: 'Delta Sky Club', detail: 'Members + guests' },
      { type: 'card', name: 'Amex Delta Reserve', detail: 'Cardholders' },
      { type: 'walkin', name: 'Walk-in', detail: 'Pay at the door' },
    ],
    walkInPrice: 50, distanceFromGate: '4 min walk', capacity: 320, currentOccupancy: 'Moderate',
  },
];

const ACCESS_ICONS: Record<string, string> = {
  card: 'card-outline', membership: 'ribbon-outline', walkin: 'cash-outline', priority: 'star-outline',
};
const ACCESS_COLORS: Record<string, string> = {
  card: '#8B5CF6', membership: '#0066CC', walkin: '#10B981', priority: '#F59E0B',
};

const OCCUPANCY_CONFIG = {
  Low:      { color: '#10B981', bg: '#F0FDF4', label: 'Quiet' },
  Moderate: { color: '#F59E0B', bg: '#FFFBEB', label: 'Moderate' },
  High:     { color: '#EF4444', bg: '#FEF2F2', label: 'Busy' },
};

const AIRPORTS = ['All', 'LHR', 'DXB', 'JFK'];

export default function AirportLoungeScreen() {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const showToast = useToast();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [search, setSearch] = useState('');
  const [airportFilter, setAirportFilter] = useState('All');
  const [selectedLounge, setSelectedLounge] = useState<Lounge | null>(null);
  const [booking, setBooking] = useState(false);
  const [guests, setGuests] = useState(1);

  const filtered = LOUNGES.filter(l =>
    (airportFilter === 'All' || l.airportCode === airportFilter) &&
    (!search || l.name.toLowerCase().includes(search.toLowerCase()) ||
      l.airport.toLowerCase().includes(search.toLowerCase()))
  );

  const bookEntry = async () => {
    if (!selectedLounge) return;
    setBooking(true);
    await new Promise(r => setTimeout(r, 1800));
    setBooking(false);
    setSelectedLounge(null);
    const total = (selectedLounge.walkInPrice || 0) * guests;
    showToast(`Lounge entry booked! $${total} charged. Show QR at reception.`, 'success');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Airport Lounges</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {/* Search */}
        <View style={styles.searchRow}>
          <Ionicons name="search-outline" size={15} color={theme.textSub} />
          <TextInput
            style={styles.searchInput} value={search} onChangeText={setSearch}
            placeholder="Search lounge or airport…" placeholderTextColor={theme.placeholder}
          />
        </View>

        {/* Airport filter */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.airportScroll}>
          {AIRPORTS.map(a => (
            <TouchableOpacity
              key={a}
              style={[styles.airportChip, airportFilter === a && styles.airportChipActive]}
              onPress={() => setAirportFilter(a)}
            >
              <Text style={[styles.airportText, airportFilter === a && styles.airportTextActive]}>{a}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Access key */}
        <View style={styles.keyCard}>
          <Text style={styles.keyTitle}>Access Types</Text>
          <View style={styles.keyRow}>
            {Object.entries(ACCESS_COLORS).map(([type, color]) => (
              <View key={type} style={styles.keyItem}>
                <Ionicons name={ACCESS_ICONS[type] as any} size={13} color={color} />
                <Text style={[styles.keyText, { color }]}>
                  {type === 'walkin' ? 'Walk-in' : type === 'priority' ? 'Priority Pass' : type.charAt(0).toUpperCase() + type.slice(1)}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <Text style={styles.count}>{filtered.length} lounges found</Text>

        {filtered.map(lounge => {
          const occ = OCCUPANCY_CONFIG[lounge.currentOccupancy];
          const myAccess = lounge.access.find(a => a.type === 'priority') || lounge.access.find(a => a.type === 'card');
          return (
            <TouchableOpacity key={lounge.id} style={styles.loungeCard} onPress={() => setSelectedLounge(lounge)} activeOpacity={0.85}>
              {/* Header */}
              <View style={styles.loungeHeader}>
                <View style={styles.loungeLeft}>
                  <Text style={styles.loungeName}>{lounge.name}</Text>
                  <Text style={styles.loungeAirport}>{lounge.airport} · {lounge.terminal}</Text>
                </View>
                <View style={[styles.occBadge, { backgroundColor: occ.bg }]}>
                  <View style={[styles.occDot, { backgroundColor: occ.color }]} />
                  <Text style={[styles.occText, { color: occ.color }]}>{occ.label}</Text>
                </View>
              </View>

              {/* Rating & hours */}
              <View style={styles.metaRow}>
                <Ionicons name="star" size={13} color="#F59E0B" />
                <Text style={styles.metaText}>{lounge.rating} ({lounge.reviews.toLocaleString()})</Text>
                <Ionicons name="time-outline" size={13} color={theme.textSub} />
                <Text style={styles.metaText}>{lounge.hours}</Text>
                <Ionicons name="walk-outline" size={13} color={theme.textSub} />
                <Text style={styles.metaText}>{lounge.distanceFromGate}</Text>
              </View>

              {/* Top amenities */}
              <View style={styles.amenityRow}>
                {lounge.amenities.slice(0, 4).map(a => (
                  <View key={a} style={styles.amenityChip}>
                    <Text style={styles.amenityText}>{a}</Text>
                  </View>
                ))}
                {lounge.amenities.length > 4 && (
                  <Text style={styles.amenityMore}>+{lounge.amenities.length - 4}</Text>
                )}
              </View>

              {/* Access methods */}
              <View style={styles.accessRow}>
                {lounge.access.map((acc, i) => (
                  <View key={i} style={[styles.accessChip, { backgroundColor: ACCESS_COLORS[acc.type] + '15' }]}>
                    <Ionicons name={ACCESS_ICONS[acc.type] as any} size={11} color={ACCESS_COLORS[acc.type]} />
                    <Text style={[styles.accessText, { color: ACCESS_COLORS[acc.type] }]}>{acc.name}</Text>
                  </View>
                ))}
              </View>

              {/* Price */}
              <View style={styles.priceRow}>
                {lounge.walkInPrice ? (
                  <Text style={styles.walkInPrice}>Walk-in: <Text style={styles.walkInNum}>${lounge.walkInPrice}/person</Text></Text>
                ) : (
                  <Text style={styles.membersOnly}>Members only</Text>
                )}
                <View style={styles.enterBtn}>
                  <Text style={styles.enterBtnText}>Details</Text>
                  <Ionicons name="chevron-forward" size={14} color="#0066CC" />
                </View>
              </View>
            </TouchableOpacity>
          );
        })}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Lounge Detail Modal */}
      {selectedLounge && (
        <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setSelectedLounge(null)}>
          <SafeAreaView style={styles.modal}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setSelectedLounge(null)}>
                <Ionicons name="close" size={24} color={theme.text} />
              </TouchableOpacity>
              <Text style={styles.modalTitle} numberOfLines={1}>{selectedLounge.name}</Text>
              <View style={{ width: 24 }} />
            </View>
            <ScrollView contentContainerStyle={styles.modalBody}>
              <Text style={styles.modalAirport}>{selectedLounge.airport} · {selectedLounge.terminal}</Text>
              <View style={styles.modalMetaRow}>
                <Ionicons name="star" size={14} color="#F59E0B" />
                <Text style={styles.modalMeta}>{selectedLounge.rating} ({selectedLounge.reviews.toLocaleString()} reviews)</Text>
                <Text style={styles.modalMetaDot}>·</Text>
                <Ionicons name="time-outline" size={14} color={theme.textSub} />
                <Text style={styles.modalMeta}>{selectedLounge.hours}</Text>
              </View>

              <Text style={styles.modalSectionLabel}>Amenities</Text>
              <View style={styles.modalAmenities}>
                {selectedLounge.amenities.map(a => (
                  <View key={a} style={styles.modalAmenityItem}>
                    <Ionicons name="checkmark-circle" size={14} color="#10B981" />
                    <Text style={styles.modalAmenityText}>{a}</Text>
                  </View>
                ))}
              </View>

              <Text style={styles.modalSectionLabel}>How to Access</Text>
              {selectedLounge.access.map((acc, i) => (
                <View key={i} style={[styles.accessMethodCard, { borderLeftColor: ACCESS_COLORS[acc.type] }]}>
                  <View style={styles.accessMethodTop}>
                    <Ionicons name={ACCESS_ICONS[acc.type] as any} size={16} color={ACCESS_COLORS[acc.type]} />
                    <Text style={[styles.accessMethodName, { color: ACCESS_COLORS[acc.type] }]}>{acc.name}</Text>
                  </View>
                  <Text style={styles.accessMethodDetail}>{acc.detail}</Text>
                </View>
              ))}

              {selectedLounge.walkInPrice && (
                <>
                  <Text style={styles.modalSectionLabel}>Buy Walk-in Entry</Text>
                  <View style={styles.guestRow}>
                    <Text style={styles.guestLabel}>Guests</Text>
                    <View style={styles.guestControls}>
                      <TouchableOpacity onPress={() => setGuests(Math.max(1, guests - 1))}>
                        <Ionicons name="remove-circle-outline" size={24} color="#0066CC" />
                      </TouchableOpacity>
                      <Text style={styles.guestCount}>{guests}</Text>
                      <TouchableOpacity onPress={() => setGuests(Math.min(4, guests + 1))}>
                        <Ionicons name="add-circle-outline" size={24} color="#0066CC" />
                      </TouchableOpacity>
                    </View>
                  </View>
                  <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>${selectedLounge.walkInPrice} × {guests} guest{guests > 1 ? 's' : ''}</Text>
                    <Text style={styles.totalVal}>${selectedLounge.walkInPrice * guests}</Text>
                  </View>
                  <TouchableOpacity style={styles.bookBtn} onPress={bookEntry} disabled={booking}>
                    {booking
                      ? <ActivityIndicator color="white" size="small" />
                      : <Text style={styles.bookBtnText}>Book Entry · ${selectedLounge.walkInPrice * guests}</Text>
                    }
                  </TouchableOpacity>
                </>
              )}
            </ScrollView>
          </SafeAreaView>
        </Modal>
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
      backgroundColor: t.card, borderRadius: 10, borderWidth: 1, borderColor: t.border,
      paddingHorizontal: 12, paddingVertical: 8, marginBottom: 12,
    },
    searchInput: { flex: 1, fontSize: 14, color: t.text },
    airportScroll: { marginBottom: 14 },
    airportChip: {
      paddingHorizontal: 16, paddingVertical: 7, borderRadius: 20,
      backgroundColor: t.card, borderWidth: 1, borderColor: t.border, marginRight: 8,
    },
    airportChipActive: { backgroundColor: '#0066CC', borderColor: '#0066CC' },
    airportText: { fontSize: 13, fontWeight: '700', color: t.textSub },
    airportTextActive: { color: 'white' },
    keyCard: { backgroundColor: t.card, borderRadius: 12, padding: 12, marginBottom: 14, borderWidth: 1, borderColor: t.border },
    keyTitle: { fontSize: 12, fontWeight: '700', color: t.textSub, marginBottom: 8 },
    keyRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    keyItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    keyText: { fontSize: 12, fontWeight: '600' },
    count: { fontSize: 12, color: t.textSub, marginBottom: 10 },
    loungeCard: {
      backgroundColor: t.card, borderRadius: 16, padding: 14, marginBottom: 12,
      borderWidth: 1, borderColor: t.border,
    },
    loungeHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
    loungeLeft: { flex: 1, paddingRight: 10 },
    loungeName: { fontSize: 15, fontWeight: '700', color: t.text, marginBottom: 2 },
    loungeAirport: { fontSize: 12, color: t.textSub },
    occBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
    occDot: { width: 6, height: 6, borderRadius: 3 },
    occText: { fontSize: 11, fontWeight: '700' },
    metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 10, flexWrap: 'wrap' },
    metaText: { fontSize: 12, color: t.textSub, marginRight: 4 },
    amenityRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
    amenityChip: { backgroundColor: '#EFF6FF', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
    amenityText: { fontSize: 11, color: '#0066CC', fontWeight: '600' },
    amenityMore: { fontSize: 11, color: t.textSub, alignSelf: 'center' },
    accessRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
    accessChip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 },
    accessText: { fontSize: 11, fontWeight: '600' },
    priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTopWidth: 1, borderTopColor: t.border },
    walkInPrice: { fontSize: 13, color: t.textSub },
    walkInNum: { fontWeight: '700', color: t.text },
    membersOnly: { fontSize: 13, color: t.textSub, fontStyle: 'italic' },
    enterBtn: { flexDirection: 'row', alignItems: 'center', gap: 2 },
    enterBtnText: { fontSize: 13, fontWeight: '700', color: '#0066CC' },
    modal: { flex: 1, backgroundColor: t.background },
    modalHeader: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      padding: 16, borderBottomWidth: 1, borderBottomColor: t.border,
    },
    modalTitle: { fontSize: 16, fontWeight: '700', color: t.text, flex: 1, textAlign: 'center' },
    modalBody: { padding: 20 },
    modalAirport: { fontSize: 14, color: t.textSub, marginBottom: 6 },
    modalMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 20 },
    modalMeta: { fontSize: 13, color: t.text },
    modalMetaDot: { color: t.textSub },
    modalSectionLabel: { fontSize: 13, fontWeight: '700', color: t.textSub, marginBottom: 10, marginTop: 16, textTransform: 'uppercase', letterSpacing: 0.5 },
    modalAmenities: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
    modalAmenityItem: { flexDirection: 'row', alignItems: 'center', gap: 6, width: '48%' },
    modalAmenityText: { fontSize: 13, color: t.text },
    accessMethodCard: {
      borderLeftWidth: 3, paddingLeft: 12, marginBottom: 10,
      backgroundColor: t.card, borderRadius: 8, padding: 12, borderWidth: 1, borderColor: t.border,
    },
    accessMethodTop: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
    accessMethodName: { fontSize: 14, fontWeight: '700' },
    accessMethodDetail: { fontSize: 12, color: t.textSub },
    guestRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    guestLabel: { fontSize: 15, fontWeight: '600', color: t.text },
    guestControls: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    guestCount: { fontSize: 18, fontWeight: '800', color: t.text, minWidth: 24, textAlign: 'center' },
    totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: t.card, borderRadius: 10, padding: 14, marginBottom: 16 },
    totalLabel: { fontSize: 14, color: t.textSub },
    totalVal: { fontSize: 22, fontWeight: '800', color: '#0066CC' },
    bookBtn: { backgroundColor: '#0066CC', borderRadius: 14, padding: 16, alignItems: 'center' },
    bookBtnText: { color: 'white', fontWeight: '700', fontSize: 15 },
  });
}
