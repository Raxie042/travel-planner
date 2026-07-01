import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Alert, ActivityIndicator, Animated,
} from 'react-native';
import { Ionicons, MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { analyzeTripRequest, generatePropertyRecommendations, TripAnalysis } from '../services/aiService';
import { AuthService } from '../services/authService';
import { api } from '../lib/api';
import DatePicker from '../components/DatePicker';

type TripType = 'solo' | 'couple' | 'family' | 'group';
type TravelVibe = 'beach' | 'city' | 'adventure' | 'culture' | 'luxury' | 'nature';

const TRIP_TYPES: { key: TripType; label: string; icon: string; count: string }[] = [
  { key: 'solo',   label: 'Solo',   icon: 'person-outline',       count: '1' },
  { key: 'couple', label: 'Couple', icon: 'heart-outline',        count: '2' },
  { key: 'family', label: 'Family', icon: 'people-outline',       count: '4' },
  { key: 'group',  label: 'Group',  icon: 'people-circle-outline', count: '6+' },
];

const VIBES: { key: TravelVibe; label: string; emoji: string }[] = [
  { key: 'beach',     label: 'Beach',     emoji: '🏖' },
  { key: 'city',      label: 'City',      emoji: '🏙' },
  { key: 'adventure', label: 'Adventure', emoji: '🏔' },
  { key: 'culture',   label: 'Culture',   emoji: '🎭' },
  { key: 'luxury',    label: 'Luxury',    emoji: '✨' },
  { key: 'nature',    label: 'Nature',    emoji: '🌿' },
];

const INSPIRATIONS = [
  { label: '🗼 Paris Romance', prompt: 'Romantic long weekend in Paris, luxury hotel near Eiffel Tower, fine dining, wine tasting and art galleries' },
  { label: '🌸 Tokyo Explorer', prompt: 'Cultural adventure in Tokyo for 10 days, mix of traditional temples and modern districts, great food scene' },
  { label: '🌴 Bali Retreat', prompt: 'Relaxing wellness retreat in Bali, private villa with pool, yoga, spa and rice terrace views' },
  { label: '🏔 Alpine Escape', prompt: 'Mountain adventure in the Swiss Alps, ski resort, cozy chalet, hiking and scenic train rides' },
  { label: '🌊 Maldives Bliss', prompt: 'Luxury overwater bungalow in the Maldives, snorkeling, diving, sunset cruises and pristine beaches' },
  { label: '🏛 Rome & Amalfi', prompt: 'Classic Italian journey — Rome history, Amalfi Coast scenery, authentic Italian cuisine and wine' },
];

const STEPS = [
  { icon: 'smart-toy',    label: 'AI Analysis',   desc: 'Understanding your perfect trip' },
  { icon: 'hotel',        label: 'Saving Trip',   desc: 'Creating your trip profile'      },
  { icon: 'auto-awesome', label: 'Curating Stays', desc: 'Finding your ideal accommodations' },
];

function calcDuration(start: string, end: string): string | null {
  if (!start || !end) return null;
  const s = new Date(start);
  const e = new Date(end);
  const diff = Math.round((e.getTime() - s.getTime()) / 86400000);
  if (diff <= 0) return null;
  return `${diff} night${diff > 1 ? 's' : ''}`;
}

export default function TripPlanningScreen({ navigation, route }: any) {
  const prefillHint = route?.params?.prefillHint || '';
  const [description, setDescription] = useState(prefillHint);
  const [destination, setDestination]   = useState('');
  const [travelers, setTravelers]       = useState('2');
  const [budget, setBudget]             = useState('');
  const [startDate, setStartDate]       = useState('');
  const [endDate, setEndDate]           = useState('');
  const [tripType, setTripType]         = useState<TripType>('couple');
  const [vibe, setVibe]                 = useState<TravelVibe | null>(null);
  const [loading, setLoading]           = useState(false);
  const [stepIdx, setStepIdx]           = useState(-1);

  const shimmer = useRef(new Animated.Value(0)).current;
  const btnScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!loading) return;
    Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, { toValue: 1, duration: 1200, useNativeDriver: true }),
        Animated.timing(shimmer, { toValue: 0, duration: 1200, useNativeDriver: true }),
      ])
    ).start();
    return () => shimmer.stopAnimation();
  }, [loading]);

  const pressBtnIn  = () => Animated.spring(btnScale, { toValue: 0.97, useNativeDriver: true }).start();
  const pressBtnOut = () => Animated.spring(btnScale, { toValue: 1,    useNativeDriver: true }).start();

  const duration = calcDuration(startDate, endDate);

  const handlePlanTrip = async () => {
    if (!description.trim() && !destination.trim()) {
      Alert.alert('Missing Info', 'Please describe your trip or enter a destination');
      return;
    }
    setLoading(true);
    setStepIdx(0);
    try {
      const user = await AuthService.getUser();
      if (!user) throw new Error('Please sign in first');

      let analysis: TripAnalysis;
      try {
        analysis = await analyzeTripRequest(description || `${vibe ? vibe + ' trip to ' : 'Trip to '}${destination}`);
        if (destination.trim()) analysis = { ...analysis, destination: destination.trim() };
      } catch {
        analysis = {
          destination: destination.trim() || 'Unknown',
          tripType: tripType === 'couple' ? 'romance' : tripType,
          duration: 5,
          travelers: parseInt(travelers) || 2,
          budget: { min: 100, max: parseInt(budget) || 500, currency: 'USD' },
          mustHave: [],
          preferred: vibe ? [vibe] : [],
          style: vibe === 'luxury' ? 'luxury' : 'moderate',
        } as TripAnalysis;
      }

      setStepIdx(1);
      const tripRes = await api.post('/api/trips', {
        name: `${vibe ? VIBES.find(v => v.key === vibe)?.emoji + ' ' : ''}Trip to ${analysis.destination}`,
        destination: analysis.destination,
        description: description.trim() || null,
        start_date: startDate.trim() || null,
        end_date: endDate.trim() || null,
        travelers: parseInt(travelers) || analysis.travelers || 1,
        budget: parseInt(budget) || analysis.budget?.max || 0,
        status: 'planning',
        preferences: { ...analysis, vibe, tripType },
      });
      const savedTrip = tripRes.data?.data?.trip;

      setStepIdx(2);
      let recommendations: any[] = [];
      try {
        recommendations = await generatePropertyRecommendations(analysis, 8);
      } catch {
        recommendations = [{
          id: '1',
          title: `Hotel in ${analysis.destination}`,
          location: analysis.destination,
          price_per_night: parseInt(budget) || 200,
          rating: 4.5,
          description: `Beautiful accommodation in ${analysis.destination}`,
          amenities: ['WiFi', 'Pool', 'Restaurant'],
          match_score: 85,
        }];
      }

      navigation.navigate('Recommendations', { tripId: savedTrip?.id, analysis, recommendations });
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Something went wrong');
    } finally {
      setLoading(false);
      setStepIdx(-1);
    }
  };

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>

        {/* ── Hero ───────────────────────────────────────────── */}
        <LinearGradient colors={['#0A0D14', '#111827', '#0F1A2E']} style={s.hero}>
          <View style={s.poweredRow}>
            <MaterialIcons name="smart-toy" size={13} color="#4B7BE5" />
            <Text style={s.poweredTxt}>Powered by AI</Text>
          </View>

          <Text style={s.heroTitle}>AI Trip Planner</Text>
          <Text style={s.heroSub}>
            Describe your ideal escape — our AI designs every detail, from curated stays to hand-picked experiences.
          </Text>

          {/* Inspiration chips */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.chipScroll} contentContainerStyle={s.chipRow}>
            {INSPIRATIONS.map(ins => (
              <TouchableOpacity
                key={ins.label}
                style={s.inspChip}
                onPress={() => setDescription(ins.prompt)}
              >
                <Text style={s.inspChipTxt}>{ins.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </LinearGradient>

        {/* ── Trip description ────────────────────────────────── */}
        <View style={s.card}>
          <View style={s.cardLabelRow}>
            <MaterialIcons name="auto-awesome" size={16} color="#C9A96A" />
            <Text style={s.cardLabel}>Describe your dream trip</Text>
          </View>
          <Text style={s.cardHint}>The more detail you give, the better AI can match you</Text>
          <TextInput
            style={s.textArea}
            placeholder="e.g. Romantic 7-night escape in Santorini — clifftop hotel with caldera view, sunset dinners, local wine tours and a private boat day…"
            placeholderTextColor="#6B7280"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={5}
            textAlignVertical="top"
          />
        </View>

        {/* ── Who's traveling ─────────────────────────────────── */}
        <View style={s.card}>
          <View style={s.cardLabelRow}>
            <Ionicons name="people-outline" size={16} color="#C9A96A" />
            <Text style={s.cardLabel}>Who's traveling?</Text>
          </View>
          <View style={s.tripTypeRow}>
            {TRIP_TYPES.map(t => {
              const active = tripType === t.key;
              return (
                <TouchableOpacity
                  key={t.key}
                  style={[s.typeBtn, active && s.typeBtnActive]}
                  onPress={() => { setTripType(t.key); setTravelers(t.count); }}
                >
                  <Ionicons name={t.icon as any} size={20} color={active ? '#C9A96A' : '#6B7280'} />
                  <Text style={[s.typeBtnTxt, active && s.typeBtnTxtActive]}>{t.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {tripType === 'group' && (
            <View style={s.groupCountRow}>
              <Text style={s.groupCountLabel}>Group size</Text>
              <TextInput
                style={s.groupCountInput}
                value={travelers}
                onChangeText={setTravelers}
                keyboardType="number-pad"
                placeholder="8"
                placeholderTextColor="#6B7280"
              />
            </View>
          )}
        </View>

        {/* ── Travel Vibe ─────────────────────────────────────── */}
        <View style={s.card}>
          <View style={s.cardLabelRow}>
            <Ionicons name="compass-outline" size={16} color="#C9A96A" />
            <Text style={s.cardLabel}>Travel Vibe</Text>
            <Text style={s.optionalTag}>optional</Text>
          </View>
          <View style={s.vibeGrid}>
            {VIBES.map(v => {
              const active = vibe === v.key;
              return (
                <TouchableOpacity
                  key={v.key}
                  style={[s.vibeBtn, active && s.vibeBtnActive]}
                  onPress={() => setVibe(active ? null : v.key)}
                >
                  <Text style={s.vibeEmoji}>{v.emoji}</Text>
                  <Text style={[s.vibeTxt, active && s.vibeTxtActive]}>{v.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* ── Destination + Budget ────────────────────────────── */}
        <View style={s.row}>
          <View style={[s.card, s.flex1, { marginRight: 6, marginHorizontal: 0 }]}>
            <View style={s.cardLabelRow}>
              <Ionicons name="location-outline" size={14} color="#C9A96A" />
              <Text style={s.cardLabel}>Destination</Text>
            </View>
            <TextInput
              style={s.input}
              placeholder="Paris, Tokyo…"
              placeholderTextColor="#6B7280"
              value={destination}
              onChangeText={setDestination}
            />
          </View>
          <View style={[s.card, s.flex1, { marginLeft: 6, marginHorizontal: 0 }]}>
            <View style={s.cardLabelRow}>
              <Ionicons name="wallet-outline" size={14} color="#C9A96A" />
              <Text style={s.cardLabel}>Budget (USD)</Text>
            </View>
            <TextInput
              style={s.input}
              placeholder="e.g. 3000"
              placeholderTextColor="#6B7280"
              value={budget}
              onChangeText={setBudget}
              keyboardType="number-pad"
            />
          </View>
        </View>

        {/* ── Dates ───────────────────────────────────────────── */}
        <View style={s.card}>
          <View style={s.cardLabelRow}>
            <Ionicons name="calendar-outline" size={16} color="#C9A96A" />
            <Text style={s.cardLabel}>Travel Dates</Text>
            {duration && (
              <View style={s.durationBadge}>
                <Text style={s.durationTxt}>{duration}</Text>
              </View>
            )}
          </View>
          <View style={s.datesRow}>
            <View style={s.flex1}>
              <DatePicker
                label="Departure"
                value={startDate}
                onChange={setStartDate}
                placeholder="Start date"
              />
            </View>
            <View style={s.dateSep}>
              <Ionicons name="arrow-forward" size={16} color="#4B5563" />
            </View>
            <View style={s.flex1}>
              <DatePicker
                label="Return"
                value={endDate}
                onChange={setEndDate}
                placeholder="End date"
                minDate={startDate || undefined}
              />
            </View>
          </View>
        </View>

        {/* ── Generate CTA ────────────────────────────────────── */}
        <Animated.View style={[s.btnWrap, { transform: [{ scale: btnScale }] }]}>
          <TouchableOpacity
            style={[s.genBtn, loading && s.genBtnLoading]}
            onPress={handlePlanTrip}
            onPressIn={pressBtnIn}
            onPressOut={pressBtnOut}
            disabled={loading}
            activeOpacity={0.9}
          >
            {loading ? (
              <View style={s.loadingInner}>
                <ActivityIndicator color="#C9A96A" size="small" />
                <View>
                  <Text style={s.loadingTitle}>
                    {stepIdx >= 0 ? STEPS[stepIdx].label : 'Processing…'}
                  </Text>
                  <Text style={s.loadingDesc}>
                    {stepIdx >= 0 ? STEPS[stepIdx].desc : ''}
                  </Text>
                </View>
              </View>
            ) : (
              <>
                <LinearGradient
                  colors={['#C9A96A', '#B8934A', '#C9A96A']}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                  style={s.btnGoldBorder}
                />
                <View style={s.btnInner}>
                  <MaterialIcons name="auto-awesome" size={20} color="#C9A96A" />
                  <Text style={s.genBtnTxt}>Generate AI Recommendations</Text>
                  <Ionicons name="arrow-forward-circle" size={20} color="#C9A96A" />
                </View>
              </>
            )}
          </TouchableOpacity>
        </Animated.View>

        {/* Loading step dots */}
        {loading && (
          <View style={s.stepDots}>
            {STEPS.map((st, i) => (
              <View key={st.label} style={s.stepDot}>
                <View style={[s.dot, i <= stepIdx && s.dotActive, i === stepIdx && s.dotCurrent]} />
                <Text style={[s.dotLabel, i === stepIdx && s.dotLabelActive]}>{st.label}</Text>
              </View>
            ))}
          </View>
        )}

        {/* ── How it works ────────────────────────────────────── */}
        <View style={s.howCard}>
          <Text style={s.howTitle}>How it works</Text>
          <View style={s.howDivider} />
          {[
            { icon: 'smart-toy',    title: 'AI Analysis',   text: 'Parses your preferences, style, and must-haves',         lib: 'mat' },
            { icon: 'search',       title: 'Smart Search',  text: 'Scans top platforms for stays that match exactly',       lib: 'ion' },
            { icon: 'star-outline', title: 'Match Scoring', text: 'Ranks each option by how well it fits your needs',       lib: 'ion' },
            { icon: 'map-outline',  title: 'Full Itinerary',text: 'Builds a day-by-day plan with activities and tips',      lib: 'ion' },
          ].map((f, i) => (
            <View key={f.title} style={[s.howItem, i === 3 && { borderBottomWidth: 0 }]}>
              <View style={s.howIconWrap}>
                {f.lib === 'mat'
                  ? <MaterialIcons name={f.icon as any} size={18} color="#C9A96A" />
                  : <Ionicons name={f.icon as any} size={18} color="#C9A96A" />}
              </View>
              <View style={s.howText}>
                <Text style={s.howItemTitle}>{f.title}</Text>
                <Text style={s.howItemDesc}>{f.text}</Text>
              </View>
              <View style={[s.howStep, i < 3 && s.howStepLine]}>
                <Text style={s.howStepNum}>{i + 1}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={{ height: 48 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const GOLD  = '#C9A96A';
const DARK  = '#0A0D14';
const CARD  = '#FFFFFF';
const BG    = '#F4F6F9';
const BORD  = '#E5E7EB';
const MUTED = '#6B7280';
const TEXT  = '#111827';

const s = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: DARK },
  scroll: { backgroundColor: BG },

  // Hero
  hero:       { paddingTop: 28, paddingHorizontal: 22, paddingBottom: 22 },
  poweredRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 16 },
  poweredTxt: { color: '#4B7BE5', fontSize: 12, fontWeight: '600' },
  heroTitle:    { fontSize: 32, fontWeight: '800', color: '#F9FAFB', letterSpacing: -0.5, marginBottom: 8 },
  heroSub:      { fontSize: 14, color: '#9CA3AF', lineHeight: 21, marginBottom: 18 },

  // Inspiration chips
  chipScroll: { marginHorizontal: -22 },
  chipRow:    { paddingHorizontal: 22, gap: 8, flexDirection: 'row' },
  inspChip:   { backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  inspChipTxt:{ color: '#D1D5DB', fontSize: 13, fontWeight: '500' },

  // Cards
  card:       { backgroundColor: CARD, marginHorizontal: 16, marginTop: 14, padding: 18, borderRadius: 18, borderWidth: 1, borderColor: BORD, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  cardLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  cardLabel:  { fontSize: 15, fontWeight: '700', color: TEXT },
  cardHint:   { fontSize: 13, color: MUTED, marginBottom: 12 },
  optionalTag:{ fontSize: 11, color: '#9CA3AF', backgroundColor: '#F3F4F6', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2, marginLeft: 4, fontWeight: '500' },

  // Text area
  textArea: { borderWidth: 1.5, borderColor: BORD, borderRadius: 12, padding: 14, fontSize: 15, minHeight: 110, textAlignVertical: 'top', backgroundColor: '#FAFAFA', color: TEXT, lineHeight: 22 },

  // Trip type
  tripTypeRow:      { flexDirection: 'row', gap: 8, marginTop: 8 },
  typeBtn:          { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 12, borderWidth: 1.5, borderColor: BORD, backgroundColor: '#FAFAFA', gap: 4 },
  typeBtnActive:    { borderColor: GOLD, backgroundColor: 'rgba(201,169,106,0.08)' },
  typeBtnTxt:       { fontSize: 12, fontWeight: '600', color: MUTED },
  typeBtnTxtActive: { color: GOLD },
  groupCountRow:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: BORD },
  groupCountLabel:  { fontSize: 14, color: TEXT, fontWeight: '500' },
  groupCountInput:  { borderWidth: 1.5, borderColor: BORD, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8, fontSize: 15, color: TEXT, backgroundColor: '#FAFAFA', width: 80, textAlign: 'center' },

  // Vibe grid
  vibeGrid:     { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  vibeBtn:      { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 12, borderWidth: 1.5, borderColor: BORD, backgroundColor: '#FAFAFA' },
  vibeBtnActive:{ borderColor: GOLD, backgroundColor: 'rgba(201,169,106,0.08)' },
  vibeEmoji:    { fontSize: 16 },
  vibeTxt:      { fontSize: 13, fontWeight: '600', color: MUTED },
  vibeTxtActive:{ color: GOLD },

  // Row layout
  row:  { flexDirection: 'row', marginHorizontal: 16, marginTop: 14 },
  flex1:{ flex: 1 },

  // Input
  input: { borderWidth: 1.5, borderColor: BORD, borderRadius: 10, padding: 12, fontSize: 15, backgroundColor: '#FAFAFA', color: TEXT, marginTop: 6 },

  // Dates
  datesRow:   { flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 0 },
  dateSep:    { paddingHorizontal: 8, alignItems: 'center', paddingTop: 16 },
  durationBadge: { backgroundColor: 'rgba(201,169,106,0.12)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, borderWidth: 1, borderColor: 'rgba(201,169,106,0.3)', marginLeft: 'auto' },
  durationTxt:   { color: GOLD, fontSize: 12, fontWeight: '700' },

  // CTA button
  btnWrap:       { marginHorizontal: 16, marginTop: 20 },
  genBtn:        { backgroundColor: '#0F1827', borderRadius: 16, overflow: 'hidden', borderWidth: 1.5, borderColor: '#1E293B' },
  genBtnLoading: { backgroundColor: '#0F1827', paddingVertical: 20 },
  btnGoldBorder: { position: 'absolute', top: 0, left: 0, right: 0, height: 1.5 },
  btnInner:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 18, paddingHorizontal: 20 },
  genBtnTxt:     { color: '#F9FAFB', fontSize: 17, fontWeight: '700', flex: 1, textAlign: 'center' },
  loadingInner:  { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20 },
  loadingTitle:  { color: GOLD, fontSize: 15, fontWeight: '700' },
  loadingDesc:   { color: '#9CA3AF', fontSize: 12, marginTop: 2 },

  // Step dots
  stepDots:       { flexDirection: 'row', justifyContent: 'center', gap: 24, marginTop: 16, marginBottom: 4 },
  stepDot:        { alignItems: 'center', gap: 6 },
  dot:            { width: 8, height: 8, borderRadius: 4, backgroundColor: '#E5E7EB' },
  dotActive:      { backgroundColor: '#C9A96A33' },
  dotCurrent:     { backgroundColor: GOLD, width: 24, borderRadius: 4 },
  dotLabel:       { fontSize: 11, color: MUTED, fontWeight: '500' },
  dotLabelActive: { color: GOLD },

  // How it works
  howCard:     { backgroundColor: CARD, marginHorizontal: 16, marginTop: 20, borderRadius: 18, borderWidth: 1, borderColor: BORD, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  howTitle:    { fontSize: 17, fontWeight: '800', color: TEXT, paddingHorizontal: 20, paddingTop: 20, marginBottom: 12 },
  howDivider:  { height: 1, backgroundColor: BORD, marginHorizontal: 20, marginBottom: 4 },
  howItem:     { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: BORD },
  howIconWrap: { width: 38, height: 38, borderRadius: 12, backgroundColor: 'rgba(201,169,106,0.1)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(201,169,106,0.2)' },
  howText:     { flex: 1 },
  howItemTitle:{ fontSize: 14, fontWeight: '700', color: TEXT, marginBottom: 2 },
  howItemDesc: { fontSize: 13, color: MUTED, lineHeight: 18 },
  howStep:     { width: 26, height: 26, borderRadius: 13, backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center' },
  howStepLine: {},
  howStepNum:  { fontSize: 13, fontWeight: '800', color: MUTED },
});
