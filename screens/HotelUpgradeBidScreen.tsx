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

interface Booking {
  id: string;
  hotel: string;
  city: string;
  currentRoom: string;
  checkIn: string;
  checkOut: string;
  nights: number;
}

interface UpgradeTier {
  id: string;
  name: string;
  description: string;
  features: string[];
  minBid: number;
  suggestedBid: number;
  retailPrice: number;
  icon: string;
}

const MY_BOOKINGS: Booking[] = [
  { id: 'b1', hotel: 'Marriott Park Lane', city: 'London', currentRoom: 'Standard King', checkIn: '2026-08-10', checkOut: '2026-08-14', nights: 4 },
  { id: 'b2', hotel: 'Hyatt Regency Dubai', city: 'Dubai', currentRoom: 'Deluxe Room', checkIn: '2026-09-02', checkOut: '2026-09-07', nights: 5 },
];

const UPGRADES: Record<string, UpgradeTier[]> = {
  b1: [
    {
      id: 'u1', name: 'Superior Room', description: 'Extra 20 sqm with park-facing views',
      features: ['Park view', 'Higher floor', 'Extra 20 sqm', 'Pillow menu'],
      minBid: 30, suggestedBid: 55, retailPrice: 120, icon: 'bed-outline',
    },
    {
      id: 'u2', name: 'Club Room', description: 'Club lounge access + premium amenities',
      features: ['Club lounge access', 'Daily breakfast', 'Evening cocktails', 'Express checkout'],
      minBid: 60, suggestedBid: 95, retailPrice: 200, icon: 'wine-outline',
    },
    {
      id: 'u3', name: 'Junior Suite', description: 'Separate living area with Hyde Park panorama',
      features: ['Separate living room', 'Panoramic views', 'Nespresso machine', 'Twice-daily housekeeping'],
      minBid: 100, suggestedBid: 160, retailPrice: 380, icon: 'home-outline',
    },
  ],
  b2: [
    {
      id: 'u4', name: 'Deluxe Sea View', description: 'Same room, upgraded to Gulf-facing',
      features: ['Gulf sea view', 'Higher floor', 'Welcome amenity'],
      minBid: 25, suggestedBid: 45, retailPrice: 90, icon: 'water-outline',
    },
    {
      id: 'u5', name: 'Regency Suite', description: 'Suite with private terrace & butler',
      features: ['Private terrace', 'Butler service', 'Jacuzzi', 'VIP arrival'],
      minBid: 120, suggestedBid: 200, retailPrice: 500, icon: 'star-outline',
    },
  ],
};

type BidStatus = 'pending' | 'accepted' | 'outbid' | 'expired';

interface ActiveBid {
  bookingId: string;
  upgradeId: string;
  upgradeName: string;
  amount: number;
  status: BidStatus;
  placedAt: string;
}

const STATUS_CFG: Record<BidStatus, { color: string; bg: string; label: string; icon: string }> = {
  pending:  { color: '#F59E0B', bg: '#FFFBEB', label: 'Pending',  icon: 'time-outline' },
  accepted: { color: '#10B981', bg: '#F0FDF4', label: 'Accepted', icon: 'checkmark-circle' },
  outbid:   { color: '#EF4444', bg: '#FEF2F2', label: 'Outbid',   icon: 'arrow-up-circle-outline' },
  expired:  { color: '#64748B', bg: '#F1F5F9', label: 'Expired',  icon: 'close-circle-outline' },
};

export default function HotelUpgradeBidScreen() {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const showToast = useToast();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [selectedUpgrade, setSelectedUpgrade] = useState<UpgradeTier | null>(null);
  const [bidAmount, setBidAmount] = useState('');
  const [bidModal, setBidModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeBids, setActiveBids] = useState<ActiveBid[]>([
    { bookingId: 'b2', upgradeId: 'u4', upgradeName: 'Deluxe Sea View', amount: 40, status: 'pending', placedAt: '2026-06-10' },
  ]);
  const [tab, setTab] = useState<'bookings' | 'bids'>('bookings');

  const openBid = (booking: Booking, upgrade: UpgradeTier) => {
    setSelectedBooking(booking);
    setSelectedUpgrade(upgrade);
    setBidAmount(String(upgrade.suggestedBid));
    setBidModal(true);
  };

  const submitBid = async () => {
    if (!selectedBooking || !selectedUpgrade) return;
    const amount = Number(bidAmount);
    if (!amount || amount < selectedUpgrade.minBid) {
      showToast(`Minimum bid is $${selectedUpgrade.minBid}/night`, 'error');
      return;
    }
    setSubmitting(true);
    await new Promise(r => setTimeout(r, 1800));
    const newBid: ActiveBid = {
      bookingId: selectedBooking.id,
      upgradeId: selectedUpgrade.id,
      upgradeName: selectedUpgrade.name,
      amount,
      status: 'pending',
      placedAt: new Date().toISOString().split('T')[0],
    };
    setActiveBids(prev => [newBid, ...prev.filter(b => b.upgradeId !== selectedUpgrade.id)]);
    setSubmitting(false);
    setBidModal(false);
    setTab('bids');
    showToast(`Bid of $${amount}/night placed for ${selectedUpgrade.name}!`, 'success');
  };

  const savingsPercent = (bid: number, retail: number) =>
    Math.round(((retail - bid) / retail) * 100);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Upgrade Bidding</Text>
        <View style={{ width: 36 }} />
      </View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        {(['bookings', 'bids'] as const).map(t => (
          <TouchableOpacity key={t} style={[styles.tabBtn, tab === t && styles.tabBtnActive]} onPress={() => setTab(t)}>
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t === 'bookings' ? 'My Bookings' : `My Bids (${activeBids.length})`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {tab === 'bookings' ? (
          <>
            <Text style={styles.intro}>
              Bid for a room upgrade on upcoming stays. You only pay if your bid is accepted — no risk.
            </Text>

            {MY_BOOKINGS.map(booking => (
              <View key={booking.id} style={styles.bookingCard}>
                <View style={styles.bookingHeader}>
                  <View>
                    <Text style={styles.hotelName}>{booking.hotel}</Text>
                    <Text style={styles.hotelCity}>{booking.city}</Text>
                  </View>
                  <View style={styles.nightsBadge}>
                    <Text style={styles.nightsText}>{booking.nights} nights</Text>
                  </View>
                </View>
                <View style={styles.bookingMeta}>
                  <View style={styles.metaItem}>
                    <Ionicons name="bed-outline" size={13} color={theme.textSub} />
                    <Text style={styles.metaText}>{booking.currentRoom}</Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Ionicons name="calendar-outline" size={13} color={theme.textSub} />
                    <Text style={styles.metaText}>{booking.checkIn} → {booking.checkOut}</Text>
                  </View>
                </View>

                <Text style={styles.upgTitle}>Available Upgrades</Text>
                {(UPGRADES[booking.id] || []).map(upgrade => (
                  <View key={upgrade.id} style={styles.upgradeCard}>
                    <View style={styles.upgradeTop}>
                      <View style={styles.upgradeLeft}>
                        <View style={styles.upgradeIconWrap}>
                          <Ionicons name={upgrade.icon as any} size={20} color="#0066CC" />
                        </View>
                        <View>
                          <Text style={styles.upgradeName}>{upgrade.name}</Text>
                          <Text style={styles.upgradeDesc}>{upgrade.description}</Text>
                        </View>
                      </View>
                      <View style={styles.savingsBadge}>
                        <Text style={styles.savingsText}>Save {savingsPercent(upgrade.suggestedBid, upgrade.retailPrice)}%</Text>
                      </View>
                    </View>
                    <View style={styles.featureRow}>
                      {upgrade.features.map(f => (
                        <View key={f} style={styles.featureChip}>
                          <Ionicons name="checkmark" size={10} color="#10B981" />
                          <Text style={styles.featureText}>{f}</Text>
                        </View>
                      ))}
                    </View>
                    <View style={styles.priceRow}>
                      <View>
                        <Text style={styles.retailLabel}>Retail ${upgrade.retailPrice}<Text style={styles.perNight}>/night</Text></Text>
                        <Text style={styles.minBidLabel}>Bids from <Text style={styles.minBidNum}>${upgrade.minBid}/night</Text></Text>
                      </View>
                      <TouchableOpacity style={styles.bidBtn} onPress={() => openBid(booking, upgrade)}>
                        <Text style={styles.bidBtnText}>Place Bid</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            ))}
          </>
        ) : (
          <>
            {activeBids.length === 0 ? (
              <View style={styles.empty}>
                <Ionicons name="pricetag-outline" size={52} color={theme.textMuted} />
                <Text style={styles.emptyTitle}>No bids yet</Text>
                <Text style={styles.emptySub}>Go to My Bookings to place your first upgrade bid.</Text>
              </View>
            ) : (
              activeBids.map((bid, i) => {
                const cfg = STATUS_CFG[bid.status];
                const booking = MY_BOOKINGS.find(b => b.id === bid.bookingId);
                return (
                  <View key={i} style={styles.bidCard}>
                    <View style={styles.bidTop}>
                      <View>
                        <Text style={styles.bidHotel}>{booking?.hotel}</Text>
                        <Text style={styles.bidUpgrade}>{bid.upgradeName}</Text>
                      </View>
                      <View style={[styles.statusBadge, { backgroundColor: cfg.bg }]}>
                        <Ionicons name={cfg.icon as any} size={13} color={cfg.color} />
                        <Text style={[styles.statusText, { color: cfg.color }]}>{cfg.label}</Text>
                      </View>
                    </View>
                    <View style={styles.bidDetails}>
                      <View style={styles.bidDetailItem}>
                        <Text style={styles.bidDetailLabel}>Your bid</Text>
                        <Text style={styles.bidDetailVal}>${bid.amount}/night</Text>
                      </View>
                      <View style={styles.bidDetailItem}>
                        <Text style={styles.bidDetailLabel}>Placed</Text>
                        <Text style={styles.bidDetailVal}>{bid.placedAt}</Text>
                      </View>
                    </View>
                    {bid.status === 'pending' && (
                      <Text style={styles.pendingNote}>
                        You'll be notified 48–24 hours before check-in if your bid is accepted.
                      </Text>
                    )}
                    {bid.status === 'accepted' && (
                      <View style={styles.acceptedBanner}>
                        <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                        <Text style={styles.acceptedText}>Your upgrade is confirmed! Enjoy your stay.</Text>
                      </View>
                    )}
                  </View>
                );
              })
            )}
          </>
        )}
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Bid Modal */}
      <Modal visible={bidModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setBidModal(false)}>
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setBidModal(false)}>
              <Ionicons name="close" size={24} color={theme.text} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Place Bid</Text>
            <View style={{ width: 24 }} />
          </View>
          <ScrollView contentContainerStyle={styles.modalBody}>
            {selectedUpgrade && selectedBooking && (
              <>
                <Text style={styles.modalHotel}>{selectedBooking.hotel}</Text>
                <Text style={styles.modalUpgrade}>{selectedUpgrade.name}</Text>

                <View style={styles.bidGuide}>
                  <View style={styles.bidGuideRow}>
                    <Text style={styles.bidGuideLabel}>Minimum bid</Text>
                    <Text style={styles.bidGuideVal}>${selectedUpgrade.minBid}/night</Text>
                  </View>
                  <View style={styles.bidGuideRow}>
                    <Text style={styles.bidGuideLabel}>Suggested bid</Text>
                    <Text style={[styles.bidGuideVal, { color: '#10B981' }]}>${selectedUpgrade.suggestedBid}/night ✓</Text>
                  </View>
                  <View style={styles.bidGuideRow}>
                    <Text style={styles.bidGuideLabel}>Retail price</Text>
                    <Text style={[styles.bidGuideVal, { textDecorationLine: 'line-through', color: theme.textSub }]}>${selectedUpgrade.retailPrice}/night</Text>
                  </View>
                </View>

                <Text style={styles.fieldLabel}>Your bid (per night)</Text>
                <View style={styles.bidInputRow}>
                  <Text style={styles.bidCurrency}>$</Text>
                  <TextInput
                    style={styles.bidInput}
                    value={bidAmount}
                    onChangeText={setBidAmount}
                    keyboardType="numeric"
                    placeholder={String(selectedUpgrade.suggestedBid)}
                    placeholderTextColor={theme.placeholder}
                  />
                  <Text style={styles.bidPerNight}>/night</Text>
                </View>

                {Number(bidAmount) > 0 && (
                  <View style={styles.totalEstimate}>
                    <Text style={styles.totalLabel}>Total if accepted</Text>
                    <Text style={styles.totalVal}>${Number(bidAmount) * selectedBooking.nights}</Text>
                    <Text style={styles.totalSub}>for {selectedBooking.nights} nights</Text>
                  </View>
                )}

                <View style={styles.modalNote}>
                  <Ionicons name="information-circle-outline" size={15} color="#0066CC" />
                  <Text style={styles.modalNoteText}>
                    You are only charged if your bid is accepted. Bids are final and cannot be withdrawn.
                  </Text>
                </View>

                <TouchableOpacity style={styles.submitBtn} onPress={submitBid} disabled={submitting}>
                  {submitting
                    ? <ActivityIndicator color="white" size="small" />
                    : <Text style={styles.submitBtnText}>Submit Bid · ${Number(bidAmount) * selectedBooking.nights} total</Text>
                  }
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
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
    tabRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: t.border },
    tabBtn: { flex: 1, paddingVertical: 12, alignItems: 'center' },
    tabBtnActive: { borderBottomWidth: 2, borderBottomColor: '#0066CC' },
    tabText: { fontSize: 14, fontWeight: '600', color: t.textSub },
    tabTextActive: { color: '#0066CC' },
    body: { padding: 16 },
    intro: { fontSize: 13, color: t.textSub, lineHeight: 20, marginBottom: 16 },
    bookingCard: { backgroundColor: t.card, borderRadius: 16, padding: 14, marginBottom: 16, borderWidth: 1, borderColor: t.border },
    bookingHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
    hotelName: { fontSize: 16, fontWeight: '700', color: t.text },
    hotelCity: { fontSize: 12, color: t.textSub, marginTop: 2 },
    nightsBadge: { backgroundColor: '#EFF6FF', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
    nightsText: { fontSize: 12, fontWeight: '600', color: '#0066CC' },
    bookingMeta: { flexDirection: 'row', gap: 16, marginBottom: 14 },
    metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    metaText: { fontSize: 12, color: t.textSub },
    upgTitle: { fontSize: 13, fontWeight: '700', color: t.text, marginBottom: 10 },
    upgradeCard: {
      borderRadius: 12, borderWidth: 1, borderColor: t.border,
      padding: 12, marginBottom: 10, backgroundColor: t.surface,
    },
    upgradeTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
    upgradeLeft: { flexDirection: 'row', gap: 10, flex: 1 },
    upgradeIconWrap: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#EFF6FF', justifyContent: 'center', alignItems: 'center' },
    upgradeName: { fontSize: 14, fontWeight: '700', color: t.text },
    upgradeDesc: { fontSize: 12, color: t.textSub, marginTop: 2 },
    savingsBadge: { backgroundColor: '#F0FDF4', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
    savingsText: { fontSize: 11, fontWeight: '700', color: '#10B981' },
    featureRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
    featureChip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F1F5F9', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 },
    featureText: { fontSize: 11, color: t.text },
    priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    retailLabel: { fontSize: 12, color: t.textSub, textDecorationLine: 'line-through' },
    perNight: { fontSize: 11, fontWeight: '400' },
    minBidLabel: { fontSize: 12, color: t.text, marginTop: 2 },
    minBidNum: { fontWeight: '700', color: '#0066CC' },
    bidBtn: { backgroundColor: '#0066CC', borderRadius: 10, paddingHorizontal: 18, paddingVertical: 9 },
    bidBtnText: { color: 'white', fontWeight: '700', fontSize: 13 },
    empty: { alignItems: 'center', paddingTop: 60 },
    emptyTitle: { fontSize: 18, fontWeight: '700', color: t.text, marginTop: 16, marginBottom: 8 },
    emptySub: { fontSize: 13, color: t.textSub, textAlign: 'center' },
    bidCard: { backgroundColor: t.card, borderRadius: 14, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: t.border },
    bidTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
    bidHotel: { fontSize: 15, fontWeight: '700', color: t.text },
    bidUpgrade: { fontSize: 13, color: t.textSub, marginTop: 2 },
    statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
    statusText: { fontSize: 12, fontWeight: '600' },
    bidDetails: { flexDirection: 'row', gap: 24 },
    bidDetailItem: {},
    bidDetailLabel: { fontSize: 11, color: t.textSub },
    bidDetailVal: { fontSize: 14, fontWeight: '700', color: t.text, marginTop: 2 },
    pendingNote: { fontSize: 12, color: t.textSub, marginTop: 10, lineHeight: 18 },
    acceptedBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, backgroundColor: '#F0FDF4', borderRadius: 8, padding: 10 },
    acceptedText: { fontSize: 13, color: '#10B981', fontWeight: '600' },
    modal: { flex: 1, backgroundColor: t.background },
    modalHeader: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      padding: 16, borderBottomWidth: 1, borderBottomColor: t.border,
    },
    modalTitle: { fontSize: 17, fontWeight: '700', color: t.text },
    modalBody: { padding: 20 },
    modalHotel: { fontSize: 18, fontWeight: '800', color: t.text, marginBottom: 4 },
    modalUpgrade: { fontSize: 14, color: '#0066CC', fontWeight: '600', marginBottom: 20 },
    bidGuide: { backgroundColor: t.card, borderRadius: 12, padding: 14, marginBottom: 20, borderWidth: 1, borderColor: t.border },
    bidGuideRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
    bidGuideLabel: { fontSize: 13, color: t.textSub },
    bidGuideVal: { fontSize: 13, fontWeight: '600', color: t.text },
    fieldLabel: { fontSize: 13, fontWeight: '600', color: t.textSub, marginBottom: 8 },
    bidInputRow: {
      flexDirection: 'row', alignItems: 'center', backgroundColor: t.card,
      borderRadius: 12, borderWidth: 2, borderColor: '#0066CC', paddingHorizontal: 14, paddingVertical: 12, marginBottom: 16,
    },
    bidCurrency: { fontSize: 20, fontWeight: '700', color: t.text, marginRight: 4 },
    bidInput: { flex: 1, fontSize: 28, fontWeight: '800', color: t.text },
    bidPerNight: { fontSize: 14, color: t.textSub },
    totalEstimate: { backgroundColor: '#EFF6FF', borderRadius: 12, padding: 14, marginBottom: 16, alignItems: 'center' },
    totalLabel: { fontSize: 12, color: '#0066CC', fontWeight: '600' },
    totalVal: { fontSize: 32, fontWeight: '800', color: '#0066CC' },
    totalSub: { fontSize: 12, color: '#0066CC', opacity: 0.7 },
    modalNote: { flexDirection: 'row', gap: 8, backgroundColor: '#EFF6FF', borderRadius: 10, padding: 12, marginBottom: 20, alignItems: 'flex-start' },
    modalNoteText: { flex: 1, fontSize: 12, color: '#1E3A5F', lineHeight: 18 },
    submitBtn: { backgroundColor: '#0066CC', borderRadius: 14, padding: 16, alignItems: 'center' },
    submitBtnText: { color: 'white', fontWeight: '700', fontSize: 15 },
  });
}
