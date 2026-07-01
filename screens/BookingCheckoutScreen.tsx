import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../lib/api';
import DatePicker from '../components/DatePicker';

const STRIPE_PK = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || '';

export default function BookingCheckoutScreen({ route, navigation }: any) {
  const { property, flight, tripId, passengers: paramPassengers } = route.params || {};
  const isFlightBooking = !!flight;

  // Hotel state
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guests, setGuests] = useState('2');

  // Flight state
  const [passengerName, setPassengerName] = useState('');
  const [passengerCount] = useState(paramPassengers || 1);

  // Payment state
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [loading, setLoading] = useState(false);
  const [stripeReady, setStripeReady] = useState(false);
  const stripeRef = useRef<any>(null);
  const cardElementRef = useRef<any>(null);
  const cardMountRef = useRef<any>(null);
  const useStripeElements = !!(STRIPE_PK && Platform.OS === 'web');

  useEffect(() => {
    if (!useStripeElements) return;
    let mounted = true;
    import('@stripe/stripe-js').then(({ loadStripe }) => {
      loadStripe(STRIPE_PK).then((stripe) => {
        if (!stripe || !mounted) return;
        stripeRef.current = stripe;
        const elements = stripe.elements();
        const card = elements.create('card', {
          style: {
            base: { fontSize: '16px', color: '#1E293B', fontFamily: 'system-ui, sans-serif', '::placeholder': { color: '#9CA3AF' } },
            invalid: { color: '#EF4444' },
          },
        });
        cardElementRef.current = card;
        setStripeReady(true);
      });
    });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (stripeReady && cardElementRef.current && cardMountRef.current) {
      cardElementRef.current.mount(cardMountRef.current);
    }
  }, [stripeReady]);

  // ── Price calculations ────────────────────────────────────────────────────

  const nights = (() => {
    if (isFlightBooking || !checkIn || !checkOut) return 1;
    const diff = (new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 86400000;
    return diff > 0 ? Math.round(diff) : 1;
  })();

  const hotelSubtotal = isFlightBooking ? 0 : parseFloat(property?.price_per_night || property?.price || 200) * nights;
  const flightSubtotal = isFlightBooking ? parseFloat(flight?.total_price || 0) : 0;
  const subtotal = isFlightBooking ? flightSubtotal : hotelSubtotal;
  const serviceFee = isFlightBooking ? 10 * passengerCount : Math.round(subtotal * 0.12);
  const taxes = isFlightBooking ? 0 : Math.round(subtotal * 0.08);
  const total = subtotal + serviceFee + taxes;

  // ── Booking submission ────────────────────────────────────────────────────

  const handleBook = async () => {
    if (!isFlightBooking && (!checkIn || !checkOut)) {
      Alert.alert('Missing Dates', 'Please select check-in and check-out dates');
      return;
    }

    setLoading(true);
    try {
      let paymentIntentId: string | null = null;

      const intentRes = await api.post('/api/payments/intent', {
        amount: total,
        currency: 'usd',
        description: isFlightBooking
          ? `Flight: ${flight?.airline} ${flight?.from} → ${flight?.to}`
          : `Hotel: ${property?.title}`,
      });

      if (intentRes.data?.data?.client_secret) {
        const clientSecret = intentRes.data.data.client_secret;
        paymentIntentId = intentRes.data.data.payment_intent_id;

        if (stripeRef.current && cardElementRef.current) {
          const { error, paymentIntent } = await stripeRef.current.confirmCardPayment(clientSecret, {
            payment_method: { card: cardElementRef.current, billing_details: { name: cardName || passengerName || 'Guest' } },
          });
          if (error) { Alert.alert('Payment Failed', error.message || 'Your card was declined'); setLoading(false); return; }
          if (paymentIntent?.status !== 'succeeded') { Alert.alert('Payment Incomplete', 'Please try again'); setLoading(false); return; }
        }
      } else {
        // No Stripe configured — validate manual inputs
        if (!cardNumber || !cardName || !expiry || !cvv) { Alert.alert('Payment Required', 'Please fill in all payment details'); setLoading(false); return; }
        if (cardNumber.replace(/\s/g, '').length < 16) { Alert.alert('Invalid Card', 'Please enter a valid 16-digit card number'); setLoading(false); return; }
      }

      const bookingPayload = isFlightBooking
        ? {
            trip_id: tripId || null,
            booking_type: 'flight',
            name: `${flight?.airline} – ${flight?.from} to ${flight?.to}`,
            provider: flight?.airline,
            reference: paymentIntentId || flight?.flight_number || `FL${Date.now()}`,
            check_in_date: flight?.departure,
            check_out_date: flight?.arrival,
            guests: passengerCount,
            amount: total,
            status: 'confirmed',
            property_data: flight,
          }
        : {
            trip_id: tripId || null,
            booking_type: 'accommodation',
            name: property?.title || 'Property Booking',
            provider: property?.source || 'TravelGenius',
            reference: paymentIntentId || `TG${Date.now()}`,
            check_in_date: checkIn,
            check_out_date: checkOut,
            guests: parseInt(guests),
            amount: total,
            status: 'confirmed',
            property_data: property,
          };

      const res = await api.post('/api/bookings', bookingPayload);
      if (res.error) throw new Error(res.error.message);

      const ref = (paymentIntentId || `TG${Date.now()}`).slice(-8).toUpperCase();
      Alert.alert(
        'Booking Confirmed!',
        isFlightBooking
          ? `Your ${flight?.airline} flight from ${flight?.from} to ${flight?.to} is confirmed.\nRef: ${ref}`
          : `Your stay at ${property?.title} is confirmed.\nRef: ${ref}`,
        [{ text: 'Done', onPress: () => tripId ? navigation.navigate('TripDetail', { tripId }) : navigation.navigate('Trips') }]
      );
    } catch (e: any) {
      Alert.alert('Booking Failed', e.message || 'Please try again');
    } finally {
      setLoading(false);
    }
  };

  const formatCard = (v: string) => v.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
  const formatExpiry = (v: string) => { const d = v.replace(/\D/g, '').slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; };
  const formatTime = (dt: string) => dt ? new Date(dt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }) : '—';
  const formatDate = (dt: string) => dt ? new Date(dt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—';
  const formatDuration = (mins: number) => `${Math.floor(mins / 60)}h ${mins % 60}m`;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="chevron-back" size={22} color="#0066CC" /></TouchableOpacity>
        <Text style={styles.headerTitle}>{isFlightBooking ? 'Book Flight' : 'Checkout'}</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>

        {/* ── Summary card ──────────────────────────────────────── */}
        {isFlightBooking ? (
          <View style={styles.summaryCard}>
            <View style={styles.flightRow}>
              <View style={styles.airlineBubble}>
                <Text style={styles.airlineInitials}>{(flight?.airline || 'FL').slice(0, 2).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.airlineName}>{flight?.airline}</Text>
                <Text style={styles.flightNum}>{flight?.flight_number} · {flight?.cabin}</Text>
              </View>
              <View style={[styles.stopBadge, flight?.stops === 0 && styles.directBadge]}>
                <Text style={[styles.stopText, flight?.stops === 0 && styles.directText]}>
                  {flight?.stops === 0 ? 'Direct' : `${flight?.stops} stop`}
                </Text>
              </View>
            </View>
            <View style={styles.flightRoute}>
              <View style={styles.timeBlock}>
                <Text style={styles.routeTime}>{formatTime(flight?.departure)}</Text>
                <Text style={styles.routeCode}>{flight?.from}</Text>
                <Text style={styles.routeDate}>{formatDate(flight?.departure)}</Text>
              </View>
              <View style={styles.routeMid}>
                <View style={styles.routeLine} />
                <Ionicons name="airplane" size={16} color="#0066CC" style={{ backgroundColor: 'white', paddingHorizontal: 6 }} />
                <Text style={styles.routeDuration}>{formatDuration(flight?.duration_mins || 0)}</Text>
              </View>
              <View style={styles.timeBlock}>
                <Text style={styles.routeTime}>{formatTime(flight?.arrival)}</Text>
                <Text style={styles.routeCode}>{flight?.to}</Text>
                <Text style={styles.routeDate}>{formatDate(flight?.arrival)}</Text>
              </View>
            </View>
            <View style={styles.seatsRow}>
              <Ionicons name="person-outline" size={13} color="#64748B" />
              <Text style={styles.seatsText}>{passengerCount} passenger{passengerCount > 1 ? 's' : ''} · {flight?.seats_left} seats remaining</Text>
            </View>
          </View>
        ) : (
          <View style={styles.summaryCard}>
            <View style={styles.propertyRow}>
              <View style={styles.propertyIcon}><Ionicons name="home-outline" size={26} color="#0066CC" /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.propertyTitle} numberOfLines={2}>{property?.title}</Text>
                <View style={styles.infoRow}>
                  <Ionicons name="location-outline" size={12} color="#64748B" />
                  <Text style={styles.infoText}>{property?.location}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Ionicons name="star" size={12} color="#F4B400" />
                  <Text style={styles.infoText}>{property?.rating || '4.5'} · ${property?.price_per_night || property?.price}/night</Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* ── Trip / Passenger details ───────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{isFlightBooking ? 'Passenger Details' : 'Trip Details'}</Text>

          {isFlightBooking ? (
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Lead Passenger Name</Text>
              <TextInput
                style={styles.input}
                value={passengerName}
                onChangeText={setPassengerName}
                placeholder="Full name as on passport"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="words"
              />
            </View>
          ) : (
            <>
              <View style={styles.row}>
                <View style={[styles.field, { flex: 1 }]}>
                  <DatePicker label="Check-in" value={checkIn} onChange={setCheckIn} placeholder="Select date" minDate={new Date().toISOString().split('T')[0]} />
                </View>
                <View style={[styles.field, { flex: 1 }]}>
                  <DatePicker label="Check-out" value={checkOut} onChange={setCheckOut} placeholder="Select date" minDate={checkIn || new Date().toISOString().split('T')[0]} />
                </View>
              </View>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Guests</Text>
                <TextInput style={styles.input} value={guests} onChangeText={setGuests} keyboardType="number-pad" />
              </View>
            </>
          )}
        </View>

        {/* ── Price breakdown ───────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Price Breakdown</Text>
          {isFlightBooking ? (
            <>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>{passengerCount} × ${flight?.price_per_person} base fare</Text>
                <Text style={styles.priceValue}>${flightSubtotal.toFixed(0)}</Text>
              </View>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Booking fee (${10}/passenger)</Text>
                <Text style={styles.priceValue}>${serviceFee}</Text>
              </View>
            </>
          ) : (
            <>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>${property?.price_per_night || property?.price} × {nights} night{nights !== 1 ? 's' : ''}</Text>
                <Text style={styles.priceValue}>${hotelSubtotal}</Text>
              </View>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Service fee (12%)</Text>
                <Text style={styles.priceValue}>${serviceFee}</Text>
              </View>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Taxes & fees (8%)</Text>
                <Text style={styles.priceValue}>${taxes}</Text>
              </View>
            </>
          )}
          <View style={[styles.priceRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>${total.toFixed(0)}</Text>
          </View>
        </View>

        {/* ── Payment ──────────────────────────────────────────── */}
        <View style={styles.section}>
          <View style={styles.paymentHeader}>
            <Text style={styles.sectionTitle}>Payment</Text>
            {useStripeElements && (
              <View style={styles.stripeBadge}>
                <Ionicons name="lock-closed" size={11} color="#635BFF" />
                <Text style={styles.stripeText}>Powered by Stripe</Text>
              </View>
            )}
          </View>

          {useStripeElements ? (
            <>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Cardholder Name</Text>
                <TextInput style={styles.input} value={cardName} onChangeText={setCardName} placeholder="Name on card" placeholderTextColor="#9CA3AF" autoCapitalize="words" />
              </View>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Card Details</Text>
                <View style={styles.stripeCardBox}>
                  {/* @ts-ignore */}
                  <div ref={cardMountRef} style={{ width: '100%', padding: 2 }} />
                  {!stripeReady && <ActivityIndicator size="small" color="#0066CC" />}
                </View>
              </View>
            </>
          ) : (
            <>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Card Number</Text>
                <TextInput style={styles.input} value={cardNumber} onChangeText={v => setCardNumber(formatCard(v))} placeholder="1234 5678 9012 3456" placeholderTextColor="#9CA3AF" keyboardType="number-pad" maxLength={19} />
              </View>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Cardholder Name</Text>
                <TextInput style={styles.input} value={cardName} onChangeText={setCardName} placeholder="Name on card" placeholderTextColor="#9CA3AF" autoCapitalize="words" />
              </View>
              <View style={styles.row}>
                <View style={[styles.field, { flex: 1 }]}>
                  <Text style={styles.fieldLabel}>Expiry</Text>
                  <TextInput style={styles.input} value={expiry} onChangeText={v => setExpiry(formatExpiry(v))} placeholder="MM/YY" placeholderTextColor="#9CA3AF" keyboardType="number-pad" maxLength={5} />
                </View>
                <View style={[styles.field, { flex: 1 }]}>
                  <Text style={styles.fieldLabel}>CVV</Text>
                  <TextInput style={styles.input} value={cvv} onChangeText={v => setCvv(v.replace(/\D/g, '').slice(0, 4))} placeholder="123" placeholderTextColor="#9CA3AF" keyboardType="number-pad" secureTextEntry maxLength={4} />
                </View>
              </View>
              {!STRIPE_PK && (
                <View style={styles.demoNotice}>
                  <Ionicons name="information-circle-outline" size={14} color="#F59E0B" />
                  <Text style={styles.demoText}>Add EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY to .env to enable real payments</Text>
                </View>
              )}
            </>
          )}
          <View style={styles.secureRow}>
            <Ionicons name="lock-closed-outline" size={14} color="#10B981" />
            <Text style={styles.secureText}>Your payment is encrypted and secure</Text>
          </View>
        </View>

        <TouchableOpacity style={[styles.bookBtn, loading && styles.bookBtnDisabled]} onPress={handleBook} disabled={loading}>
          {loading ? <ActivityIndicator color="white" /> : (
            <>
              <Ionicons name={isFlightBooking ? 'airplane' : 'checkmark-circle-outline'} size={20} color="white" />
              <Text style={styles.bookBtnText}>
                {isFlightBooking ? `Book Flight – $${total.toFixed(0)}` : `Confirm & Pay $${total.toFixed(0)}`}
              </Text>
            </>
          )}
        </TouchableOpacity>

        <Text style={styles.disclaimer}>
          {isFlightBooking
            ? 'Ticket is non-refundable. Check airline policy for changes.'
            : 'Free cancellation within 24 hours of booking.'}
        </Text>
        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#1E293B' },

  summaryCard: { backgroundColor: 'white', margin: 16, borderRadius: 16, padding: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  flightRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  airlineBubble: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#0066CC', justifyContent: 'center', alignItems: 'center' },
  airlineInitials: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  airlineName: { fontSize: 15, fontWeight: 'bold', color: '#1E293B' },
  flightNum: { fontSize: 12, color: '#64748B', marginTop: 2 },
  stopBadge: { backgroundColor: '#FEF3C7', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  directBadge: { backgroundColor: '#D1FAE5' },
  stopText: { fontSize: 11, fontWeight: '600', color: '#92400E' },
  directText: { color: '#065F46' },
  flightRoute: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  timeBlock: { alignItems: 'center', width: 70 },
  routeTime: { fontSize: 20, fontWeight: 'bold', color: '#1E293B' },
  routeCode: { fontSize: 13, fontWeight: '700', color: '#0066CC', marginTop: 2 },
  routeDate: { fontSize: 11, color: '#94A3B8', marginTop: 1 },
  routeMid: { flex: 1, alignItems: 'center' },
  routeLine: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: '#E2E8F0', top: 12 },
  routeDuration: { fontSize: 11, color: '#94A3B8', marginTop: 4 },
  seatsRow: { flexDirection: 'row', alignItems: 'center', gap: 5, borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 10 },
  seatsText: { fontSize: 12, color: '#64748B' },

  propertyRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  propertyIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#EFF6FF', justifyContent: 'center', alignItems: 'center' },
  propertyTitle: { fontSize: 15, fontWeight: 'bold', color: '#1E293B', marginBottom: 4 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  infoText: { fontSize: 12, color: '#64748B' },

  section: { backgroundColor: 'white', marginHorizontal: 16, marginBottom: 12, borderRadius: 16, padding: 18, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#1E293B' },
  paymentHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  stripeBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F0EFFE', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  stripeText: { fontSize: 11, color: '#635BFF', fontWeight: '600' },
  stripeCardBox: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, padding: 14, backgroundColor: '#FAFAFA', minHeight: 48, justifyContent: 'center' },
  demoNotice: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, backgroundColor: '#FEF3C7', padding: 10, borderRadius: 8, marginTop: 4 },
  demoText: { flex: 1, fontSize: 12, color: '#92400E', lineHeight: 16 },
  row: { flexDirection: 'row', gap: 12 },
  field: { marginBottom: 14 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#475569', marginBottom: 8 },
  input: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, padding: 12, fontSize: 15, color: '#1E293B', backgroundColor: '#FAFAFA' },

  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  priceLabel: { fontSize: 14, color: '#475569' },
  priceValue: { fontSize: 14, color: '#1E293B', fontWeight: '500' },
  totalRow: { borderBottomWidth: 0, paddingTop: 12 },
  totalLabel: { fontSize: 17, fontWeight: 'bold', color: '#1E293B' },
  totalValue: { fontSize: 20, fontWeight: 'bold', color: '#0066CC' },

  secureRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  secureText: { fontSize: 12, color: '#10B981' },

  bookBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#0066CC', marginHorizontal: 16, marginTop: 8, paddingVertical: 18, borderRadius: 14 },
  bookBtnDisabled: { opacity: 0.6 },
  bookBtnText: { color: 'white', fontSize: 17, fontWeight: 'bold' },
  disclaimer: { fontSize: 12, color: '#94A3B8', textAlign: 'center', marginHorizontal: 24, marginTop: 12, lineHeight: 18 },
});
