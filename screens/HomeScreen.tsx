import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, RefreshControl,
  Image, Animated, Dimensions,
} from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthService } from '../services/authService';
import { api } from '../lib/api';
import AnimatedPressable from '../components/AnimatedPressable';
import { getDestinationImage } from '../lib/imageUtils';
import { useTheme, ThemeColors } from '../contexts/ThemeContext';

const SCREEN_W = Dimensions.get('window').width;
// Show ~3 cards + a peek so the last card bleeds off-screen on any device
const INSPIRE_W = Math.min(Math.floor((SCREEN_W - 20 - 2 * 12) / 2.8), 220);

const STATUS_COLORS: Record<string, string> = {
  planning: '#F59E0B',
  confirmed: '#10B981',
  ongoing: '#3B82F6',
  completed: '#6B7280',
};

const P = 'https://images.unsplash.com/photo-';
const HQ = '?w=900&h=600&fit=crop&auto=format&q=80';
const SQ = '?w=400&h=300&fit=crop&auto=format&q=75';

const HERO_DESTINATIONS = [
  { city: 'Santorini', country: 'Greece',       photo: `${P}1570077188670-e3f0c6c13f21${HQ}` },
  { city: 'Bali',      country: 'Indonesia',    photo: `${P}1537996194471-e657df975ab4${HQ}` },
  { city: 'Maldives',  country: 'Indian Ocean', photo: `${P}1573843981267-be1999ff37cd${HQ}` },
  { city: 'Tokyo',     country: 'Japan',        photo: `${P}1540959733332-eab4deabeeaf${HQ}` },
  { city: 'Morocco',   country: 'Africa',       photo: `${P}1558618666-fcd25c85cd64${HQ}` },
];

const INSPIRE_DESTINATIONS = [
  { city: 'Paris',     country: 'France',    from: 299, photo: `${P}1499856374910-6bd82de8c1c0${SQ}` },
  { city: 'Tokyo',     country: 'Japan',     from: 520, photo: `${P}1540959733332-eab4deabeeaf${SQ}` },
  { city: 'New York',  country: 'USA',       from: 180, photo: `${P}1534430480872-3498386e7856${SQ}` },
  { city: 'Dubai',     country: 'UAE',       from: 410, photo: `${P}1512453979798-5ea266f8880c${SQ}` },
  { city: 'Barcelona', country: 'Spain',     from: 250, photo: `${P}1539037116277-4db20889f2d4${SQ}` },
  { city: 'Sydney',    country: 'Australia', from: 680, photo: `${P}1506905925346-21bda4d32df4${SQ}` },
];

const QUICK_ACTIONS = [
  { icon: 'airplane-outline',      label: 'Flights',   screen: 'FlightSearch',      color: '#3B82F6', bg: '#EFF6FF' },
  { icon: 'cash-outline',          label: 'Currency',  screen: 'CurrencyConverter', color: '#10B981', bg: '#D1FAE5' },
  { icon: 'document-text-outline', label: 'Visa',      screen: 'VisaInfo',          color: '#8B5CF6', bg: '#EDE9FE' },
  { icon: 'folder-outline',        label: 'Docs',      screen: 'Documents',         color: '#F59E0B', bg: '#FEF3C7' },
  { icon: 'chatbubbles-outline',   label: 'AI Chat',   screen: 'AIChat',            color: '#EC4899', bg: '#FCE7F3' },
  { icon: 'earth-outline',         label: 'Guide',     screen: 'DestinationGuide',  color: '#0066CC', bg: '#E0F2FE' },
  { icon: 'bag-outline',           label: 'Packing',   screen: 'SmartPacking',      color: '#7C3AED', bg: '#EDE9FE' },
  { icon: 'warning-outline',       label: 'SOS',       screen: 'EmergencyInfo',     color: '#DC2626', bg: '#FEE2E2' },
  { icon: 'chatbubble-outline',    label: 'Language',  screen: 'Phrasebook',        color: '#0891B2', bg: '#E0F7FA' },
] as const;

const TOOL_CATEGORIES = [
  {
    name: 'Smart Travel',
    color: '#8B5CF6',
    bg: '#EDE9FE',
    tools: [
      { icon: 'airplane',            label: 'Flight Track', screen: 'FlightTracker' },
      { icon: 'language-outline',    label: 'Translate',    screen: 'TranslationCamera' },
      { icon: 'cellular-outline',    label: 'eSIM',         screen: 'ESim' },
      { icon: 'cloud-offline-outline', label: 'Offline',   screen: 'OfflineMode' },
    ],
  },
  {
    name: 'Money & Rewards',
    color: '#F59E0B',
    bg: '#FEF3C7',
    tools: [
      { icon: 'gift-outline',             label: 'Loyalty',     screen: 'LoyaltyPoints' },
      { icon: 'receipt-outline',          label: 'Split Bills', screen: 'ExpenseSplit' },
      { icon: 'pricetag-outline',         label: 'Upgrade Bid', screen: 'HotelUpgradeBid' },
      { icon: 'shield-checkmark-outline', label: 'Insurance',   screen: 'TravelInsurance' },
    ],
  },
  {
    name: 'Health & Safety',
    color: '#10B981',
    bg: '#D1FAE5',
    tools: [
      { icon: 'medkit-outline',   label: 'Health Rules', screen: 'HealthRequirements' },
      { icon: 'leaf-outline',     label: 'Carbon',       screen: 'CarbonTracker' },
      { icon: 'business-outline', label: 'Lounges',      screen: 'AirportLounge' },
      { icon: 'bus-outline',      label: 'Transport',    screen: 'MultiModalSearch' },
    ],
  },
  {
    name: 'Trip Toolkit',
    color: '#3B82F6',
    bg: '#EFF6FF',
    tools: [
      { icon: 'card-outline',    label: 'Passport', screen: 'PassportExpiry' },
      { icon: 'watch-outline',   label: 'Wearable', screen: 'Wearable' },
      { icon: 'apps-outline',    label: 'Widgets',  screen: 'WidgetPreview' },
      { icon: 'finger-print-outline', label: 'Biometrics', screen: 'BiometricAuth' },
    ],
  },
  {
    name: 'Discover',
    color: '#EC4899',
    bg: '#FCE7F3',
    tools: [
      { icon: 'people-outline',     label: 'Community',  screen: 'CommunityFeed' },
      { icon: 'restaurant-outline', label: 'Restaurants',screen: 'RestaurantBooking' },
      { icon: 'ticket-outline',     label: 'Activities', screen: 'ActivityBooking' },
      { icon: 'sunny-outline',      label: 'Best Time',  screen: 'BestTimeToVisit' },
    ],
  },
] as const;

export default function HomeScreen({ navigation }: any) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [user, setUser]             = useState<any>(null);
  const [recentTrips, setRecentTrips] = useState<any[]>([]);
  const [stats, setStats]           = useState({ total: 0, upcoming: 0, budget: 0 });
  const [refreshing, setRefreshing] = useState(false);
  const [weather, setWeather]       = useState<any>(null);
  const [hotDeals, setHotDeals]     = useState<any[]>([]);
  const [alertCount, setAlertCount] = useState(0);
  const [heroIndex, setHeroIndex]   = useState(0);
  const [toolsExpanded, setToolsExpanded] = useState(false);
  const heroFade = useRef(new Animated.Value(1)).current;

  const getDisplayName = (u: any) => {
    if (u?.name) return u.name;
    const email = u?.email || '';
    if (!email) return 'Traveler';
    return email.split('@')[0]
      .replace(/[._-]+/g, ' ')
      .split(' ')
      .filter(Boolean)
      .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  };

  const load = useCallback(async () => {
    try {
      const [currentUser, tripsRes] = await Promise.all([
        AuthService.getUser(),
        api.get('/api/trips?limit=10').catch(() => ({ data: null })),
      ]);
      setUser(currentUser);
      const trips = tripsRes.data?.data?.trips || [];
      setRecentTrips(trips.slice(0, 5));
      setStats({
        total: trips.length,
        upcoming: trips.filter((t: any) => t.status === 'planning' || t.status === 'confirmed').length,
        budget: trips.reduce((sum: number, t: any) => sum + Number(t.budget || 0), 0),
      });
      const nextTrip = trips.find((t: any) => t.status === 'planning' || t.status === 'confirmed');
      if (nextTrip?.destination) {
        api.get(`/api/utility/weather/${encodeURIComponent(nextTrip.destination)}`)
          .then(r => { if (r.data?.data) setWeather({ ...r.data.data, destination: nextTrip.destination }); })
          .catch(() => {});
      }
      api.get('/api/utility/deals').then(r => setHotDeals(r.data?.data || [])).catch(() => {});
      api.get('/api/price-alerts').then(r => setAlertCount(r.data?.data?.alerts?.length || 0)).catch(() => {});
    } catch (e) {
      console.error('Home load error:', e);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Hero auto-rotate every 5 s
  useEffect(() => {
    const timer = setInterval(() => {
      Animated.sequence([
        Animated.timing(heroFade, { toValue: 0, duration: 400, useNativeDriver: true }),
        Animated.timing(heroFade, { toValue: 1, duration: 400, useNativeDriver: true }),
      ]).start();
      setHeroIndex(i => (i + 1) % HERO_DESTINATIONS.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [heroFade]);

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const firstName = user ? getDisplayName(user).split(' ')[0] : 'Traveler';
  const hero = HERO_DESTINATIONS[heroIndex];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
      >

        {/* ─── HERO ──────────────────────────────────────────────────────── */}
        <View style={styles.heroContainer}>
          <Animated.Image
            source={{ uri: hero.photo }}
            style={[StyleSheet.absoluteFill, { opacity: heroFade }]}
            resizeMode="cover"
          />
          <View style={styles.heroOverlay} />

          {/* header */}
          <View style={styles.heroHeader}>
            <View>
              <Text style={styles.heroGreeting}>{getGreeting()},</Text>
              <Text style={styles.heroName}>{firstName}</Text>
            </View>
            <View style={styles.headerBtns}>
              <TouchableOpacity style={styles.bellBtn} onPress={() => navigation.getParent()?.navigate('PriceAlerts')}>
                <Ionicons name="notifications-outline" size={22} color="white" />
                {alertCount > 0 && (
                  <View style={styles.bellBadge}>
                    <Text style={styles.bellBadgeText}>{alertCount > 9 ? '9+' : alertCount}</Text>
                  </View>
                )}
              </TouchableOpacity>
              <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
                <Ionicons name="person-circle-outline" size={32} color="white" />
              </TouchableOpacity>
            </View>
          </View>

          {/* destination label */}
          <View style={styles.heroLocation}>
            <Ionicons name="location-sharp" size={12} color="rgba(255,255,255,0.9)" />
            <Text style={styles.heroLocationText}>{hero.city}, {hero.country}</Text>
          </View>

          {/* dots */}
          <View style={styles.heroDots}>
            {HERO_DESTINATIONS.map((_, i) => (
              <TouchableOpacity key={i} onPress={() => setHeroIndex(i)}>
                <View style={[styles.heroDot, i === heroIndex && styles.heroDotActive]} />
              </TouchableOpacity>
            ))}
          </View>

          {/* CTA pill */}
          <TouchableOpacity style={styles.heroCTA} activeOpacity={0.9} onPress={() => navigation.navigate('Plan')}>
            <MaterialIcons name="auto-awesome" size={16} color="#0066CC" />
            <Text style={styles.heroCTAText}>Plan a trip with AI</Text>
            <Ionicons name="arrow-forward" size={14} color="#0066CC" />
          </TouchableOpacity>
        </View>

        {/* ─── STATS ─────────────────────────────────────────────────────── */}
        {stats.total > 0 && (
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statNum}>{stats.total}</Text>
              <Text style={styles.statLabel}>Trips</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNum}>{stats.upcoming}</Text>
              <Text style={styles.statLabel}>Upcoming</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNum}>${stats.budget > 999 ? `${Math.round(stats.budget / 1000)}k` : stats.budget}</Text>
              <Text style={styles.statLabel}>Budget</Text>
            </View>
          </View>
        )}

        {/* ─── QUICK ACTIONS ─────────────────────────────────────────────── */}
        <View style={styles.quickGrid}>
          {[QUICK_ACTIONS.slice(0, 5), QUICK_ACTIONS.slice(5)].map((row, ri) => (
            <View key={ri} style={styles.quickRow}>
              {row.map(a => (
                <TouchableOpacity
                  key={a.label}
                  style={[styles.quickItem, { backgroundColor: a.bg }]}
                  onPress={() => navigation.getParent()?.navigate(a.screen)}
                  activeOpacity={0.8}
                >
                  <View style={[styles.quickIconCircle, { backgroundColor: a.color + '22' }]}>
                    <Ionicons name={a.icon as any} size={20} color={a.color} />
                  </View>
                  <Text style={[styles.quickLabel, { color: a.color }]}>{a.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ))}
        </View>


        {/* ─── WEATHER ───────────────────────────────────────────────────── */}
        {weather && (
          <View style={styles.weatherCard}>
            <Ionicons name="partly-sunny-outline" size={24} color="#3B82F6" />
            <View style={{ flex: 1 }}>
              <Text style={styles.weatherDest}>{weather.destination}</Text>
              <Text style={styles.weatherInfo}>{weather.temperature_c}°C · {weather.condition}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Ionicons name="water-outline" size={12} color="#64748B" />
              <Text style={styles.weatherHumid}>{weather.humidity}%</Text>
            </View>
          </View>
        )}

        {/* ─── HOT DEALS ─────────────────────────────────────────────────── */}
        {hotDeals.length > 0 && (
          <View style={styles.bleedSection}>
            <View style={styles.bleedHeader}>
              <Text style={styles.cardTitle}>Hot Deals</Text>
              <TouchableOpacity onPress={() => navigation.getParent()?.navigate('FlightSearch')}>
                <Text style={styles.seeAll}>See flights →</Text>
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.bleedScroll}>
              {hotDeals.map((deal: any, i: number) => (
                <TouchableOpacity key={i} style={styles.dealCard} activeOpacity={0.85}
                  onPress={() => navigation.getParent()?.navigate('FlightSearch')}>
                  <View style={styles.dealBadge}>
                    <Text style={styles.dealBadgeText}>-{deal.discount}%</Text>
                  </View>
                  <Text style={styles.dealCity} numberOfLines={1}>{deal.city}</Text>
                  <Text style={styles.dealCountry}>{deal.country}</Text>
                  <Text style={styles.dealOriginal}>${deal.originalPrice}</Text>
                  <Text style={styles.dealSale}>${deal.salePrice}</Text>
                  <Text style={styles.dealExpiry}>Ends in 48h</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* ─── INSPIRATION ───────────────────────────────────────────────── */}
        <View style={styles.bleedSection}>
          <View style={styles.bleedHeader}>
            <Text style={styles.cardTitle}>Get Inspired</Text>
            <TouchableOpacity onPress={() => navigation.getParent()?.navigate('FlyAnywhere')}>
              <Text style={styles.seeAll}>Explore →</Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.bleedScroll}>
            {INSPIRE_DESTINATIONS.map((dest, i) => (
              <TouchableOpacity key={i} style={styles.inspireCard} activeOpacity={0.9}
                onPress={() => navigation.navigate('Explore')}>
                <Image source={{ uri: dest.photo }} style={StyleSheet.absoluteFill as any} resizeMode="cover" />
                <View style={styles.inspireOverlay} />
                <View style={styles.inspireInfo}>
                  <Text style={styles.inspireCity}>{dest.city}</Text>
                  <Text style={styles.inspireCountry}>{dest.country}</Text>
                  <Text style={styles.inspireFrom}>from ${dest.from}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* ─── FLY ANYWHERE ──────────────────────────────────────────────── */}
        <TouchableOpacity style={styles.flyCard} activeOpacity={0.9}
          onPress={() => navigation.getParent()?.navigate('FlyAnywhere')}>
          <View>
            <Text style={styles.flyTitle}>Where can I go?</Text>
            <Text style={styles.flySub}>Discover destinations within your budget</Text>
          </View>
          <Ionicons name="earth-outline" size={36} color="rgba(255,255,255,0.6)" />
        </TouchableOpacity>

        {/* ─── MY TRIPS ──────────────────────────────────────────────────── */}
        {recentTrips.length > 0 && (
          <View style={styles.bleedSection}>
            <View style={styles.bleedHeader}>
              <Text style={styles.cardTitle}>My Trips</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Trips')}>
                <Text style={styles.seeAll}>See all →</Text>
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.bleedScroll}>
              {recentTrips.map((trip: any) => (
                <AnimatedPressable key={trip.id} style={styles.tripCard}
                  onPress={() => navigation.getParent()?.navigate('TripDetail', { tripId: trip.id })}>
                  <Image source={{ uri: getDestinationImage(trip.destination, 200, 130) }}
                    style={StyleSheet.absoluteFill as any} resizeMode="cover" />
                  <View style={styles.tripOverlay} />
                  <View style={styles.tripInfo}>
                    <Text style={styles.tripName} numberOfLines={1}>{trip.name || trip.title}</Text>
                    <Text style={styles.tripDest} numberOfLines={1}>{trip.destination}</Text>
                    <View style={[styles.tripBadge, { backgroundColor: STATUS_COLORS[trip.status] || '#6B7280' }]}>
                      <Text style={styles.tripBadgeText}>{trip.status}</Text>
                    </View>
                  </View>
                </AnimatedPressable>
              ))}
            </ScrollView>
          </View>
        )}

        {/* ─── ALL FEATURES ──────────────────────────────────────────────── */}
        <View style={styles.card}>
          <TouchableOpacity style={styles.cardHeader} onPress={() => setToolsExpanded(e => !e)} activeOpacity={0.8}>
            <Text style={styles.cardTitle}>All Features</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.seeAll}>{toolsExpanded ? 'Less' : 'More'}</Text>
              <Ionicons name={toolsExpanded ? 'chevron-up' : 'chevron-down'} size={15} color={theme.primary} />
            </View>
          </TouchableOpacity>

          {(toolsExpanded ? TOOL_CATEGORIES : TOOL_CATEGORIES.slice(0, 2)).map(cat => (
            <View key={cat.name} style={{ marginBottom: 16 }}>
              <View style={styles.catHeader}>
                <View style={[styles.catDot, { backgroundColor: cat.color }]} />
                <Text style={[styles.catName, { color: cat.color }]}>{cat.name}</Text>
              </View>
              <View style={styles.catGrid}>
                {cat.tools.map(tool => (
                  <TouchableOpacity
                    key={tool.label}
                    style={[styles.catCard, { backgroundColor: cat.bg, borderColor: cat.color + '30' }]}
                    onPress={() => navigation.getParent()?.navigate(tool.screen)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name={tool.icon as any} size={20} color={cat.color} />
                    <Text style={[styles.catLabel, { color: cat.color }]}>{tool.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ))}
        </View>

        {/* ─── EXPLORE CATEGORIES ────────────────────────────────────────── */}
        <View style={styles.card}>
          <Text style={[styles.cardTitle, { marginBottom: 14 }]}>Explore</Text>
          <View style={styles.exploreGrid}>
            {[
              { icon: 'hotel',       label: 'Hotels',    color: '#3B82F6', bg: '#EFF6FF', category: 'city' },
              { icon: 'beach-access',label: 'Beach',     color: '#10B981', bg: '#D1FAE5', category: 'beach' },
              { icon: 'landscape',   label: 'Mountains', color: '#8B5CF6', bg: '#EDE9FE', category: 'mountain' },
              { icon: 'home-work',   label: 'Villas',    color: '#F59E0B', bg: '#FEF3C7', category: 'villa' },
            ].map(cat => (
              <TouchableOpacity key={cat.label} style={[styles.exploreCard, { backgroundColor: cat.bg }]}
                onPress={() => navigation.navigate('Explore', { initialCategory: cat.category })} activeOpacity={0.8}>
                <MaterialIcons name={cat.icon as any} size={28} color={cat.color} />
                <Text style={[styles.exploreLabel, { color: cat.color }]}>{cat.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ─── EMPTY STATE ───────────────────────────────────────────────── */}
        {recentTrips.length === 0 && (
          <View style={styles.empty}>
            <Ionicons name="earth-outline" size={52} color="#CBD5E1" />
            <Text style={styles.emptyTitle}>No trips yet</Text>
            <Text style={styles.emptyText}>Tap "Plan a trip with AI" above to start your adventure</Text>
          </View>
        )}

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(t: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: t.background },

    // ── Hero
    heroContainer: { height: 290, position: 'relative', backgroundColor: '#0F2A4A' },
    heroOverlay:   { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.40)' },
    heroHeader:   { position: 'absolute', top: 16, left: 20, right: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    heroGreeting: { fontSize: 13, color: 'rgba(255,255,255,0.8)', fontWeight: '500' },
    heroName:     { fontSize: 24, fontWeight: 'bold', color: 'white', marginTop: 2 },
    headerBtns:   { flexDirection: 'row', alignItems: 'center', gap: 4 },
    bellBtn:      { padding: 6, position: 'relative' },
    bellBadge:    { position: 'absolute', top: 2, right: 2, backgroundColor: '#EF4444', borderRadius: 8, minWidth: 16, height: 16, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 3 },
    bellBadgeText:{ color: 'white', fontSize: 9, fontWeight: 'bold' },
    heroLocation: { position: 'absolute', bottom: 70, left: 20, flexDirection: 'row', alignItems: 'center', gap: 4 },
    heroLocationText: { color: 'rgba(255,255,255,0.9)', fontSize: 12, fontWeight: '600' },
    heroDots:     { position: 'absolute', bottom: 53, left: 20, flexDirection: 'row', gap: 6 },
    heroDot:      { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.35)' },
    heroDotActive:{ width: 18, backgroundColor: 'white' },
    heroCTA:      { position: 'absolute', bottom: 16, left: 20, right: 20, backgroundColor: 'white', borderRadius: 30, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 13, shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 14, elevation: 8 },
    heroCTAText:  { fontSize: 15, fontWeight: '700', color: '#0066CC' },

    // ── Stats
    statsRow:    { flexDirection: 'row', alignItems: 'center', backgroundColor: t.card, marginHorizontal: 20, marginTop: 16, borderRadius: 16, paddingVertical: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
    statItem:    { flex: 1, alignItems: 'center' },
    statNum:     { fontSize: 20, fontWeight: 'bold', color: t.primary },
    statLabel:   { fontSize: 11, color: t.textSub, marginTop: 3 },
    statDivider: { width: 1, height: 30, backgroundColor: t.borderLight },

    // ── Bleed-to-edge sections (no card wrapper, title padded, scroll full-width)
    bleedSection: { marginBottom: 20 },
    bleedHeader:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 14 },
    bleedScroll:  { paddingLeft: 20, paddingRight: 8, gap: 12 },

    // ── Quick actions — full-width grid, 2 rows
    quickGrid:       { paddingHorizontal: 16, paddingVertical: 14, gap: 10 },
    quickRow:        { flexDirection: 'row', gap: 10 },
    quickItem:       { flex: 1, alignItems: 'center', gap: 5, paddingVertical: 12, borderRadius: 14 },
    quickIconCircle: { width: 38, height: 38, borderRadius: 19, justifyContent: 'center', alignItems: 'center' },
    quickLabel:      { fontSize: 11, fontWeight: '600' },

    // ── Weather
    weatherCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: t.primaryLight, marginHorizontal: 20, borderRadius: 14, padding: 14, marginBottom: 16, gap: 12, borderWidth: 1, borderColor: t.isDark ? t.border : '#BFDBFE' },
    weatherDest: { fontSize: 13, fontWeight: '700', color: t.text },
    weatherInfo: { fontSize: 12, color: t.primary, marginTop: 2 },
    weatherHumid:{ fontSize: 12, color: t.textSub },

    // ── Generic card
    card:       { backgroundColor: t.card, marginHorizontal: 20, borderRadius: 20, padding: 18, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
    cardTitle:  { fontSize: 17, fontWeight: 'bold', color: t.text },
    seeAll:     { fontSize: 13, color: t.primary, fontWeight: '600' },
    hScroll:    { gap: 12, paddingRight: 4 },

    // ── Hot deals
    dealCard:     { backgroundColor: t.primary, borderRadius: 16, padding: 16, width: 140, overflow: 'hidden' },
    dealBadge:    { backgroundColor: '#EF4444', alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20, marginBottom: 10 },
    dealBadgeText:{ color: 'white', fontSize: 12, fontWeight: 'bold' },
    dealCity:     { fontSize: 16, fontWeight: 'bold', color: 'white', marginBottom: 2 },
    dealCountry:  { fontSize: 11, color: 'rgba(255,255,255,0.7)', marginBottom: 10 },
    dealOriginal: { fontSize: 12, color: 'rgba(255,255,255,0.5)', textDecorationLine: 'line-through' },
    dealSale:     { fontSize: 22, fontWeight: 'bold', color: 'white' },
    dealExpiry:   { fontSize: 10, color: 'rgba(255,255,255,0.6)', marginTop: 4 },

    // ── Inspiration
    inspireCard:    { width: INSPIRE_W, height: 148, borderRadius: 16, overflow: 'hidden', position: 'relative' },
    inspireOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.38)' },
    inspireInfo:    { position: 'absolute', bottom: 10, left: 10 },
    inspireCity:    { color: 'white', fontSize: 14, fontWeight: 'bold' },
    inspireCountry: { color: 'rgba(255,255,255,0.8)', fontSize: 11, marginTop: 1 },
    inspireFrom:    { color: '#86EFAC', fontSize: 11, fontWeight: '700', marginTop: 3 },

    // ── Fly Anywhere
    flyCard:  { backgroundColor: '#7C3AED', marginHorizontal: 20, borderRadius: 18, padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, shadowColor: '#7C3AED', shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
    flyTitle: { fontSize: 17, fontWeight: 'bold', color: 'white', marginBottom: 4 },
    flySub:   { fontSize: 12, color: 'rgba(255,255,255,0.75)' },

    // ── My Trips
    tripCard:       { width: 170, height: 120, borderRadius: 16, overflow: 'hidden', position: 'relative' },
    tripOverlay:    { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.42)' },
    tripInfo:       { position: 'absolute', bottom: 10, left: 10, right: 10 },
    tripName:       { color: 'white', fontSize: 13, fontWeight: 'bold' },
    tripDest:       { color: 'rgba(255,255,255,0.8)', fontSize: 11, marginTop: 1 },
    tripBadge:      { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, marginTop: 4 },
    tripBadgeText:  { color: 'white', fontSize: 10, fontWeight: '600', textTransform: 'capitalize' },

    // ── All Features
    catHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
    catDot:    { width: 8, height: 8, borderRadius: 4 },
    catName:   { fontSize: 12, fontWeight: '700', letterSpacing: 0.4, textTransform: 'uppercase' },
    catGrid:   { flexDirection: 'row', gap: 8 },
    catCard:   { flex: 1, borderRadius: 12, paddingVertical: 12, alignItems: 'center', gap: 5, borderWidth: 1 },
    catLabel:  { fontSize: 10, fontWeight: '600', textAlign: 'center' },

    // ── Explore
    exploreGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    exploreCard: { width: '47%', borderRadius: 14, padding: 18, alignItems: 'center', gap: 8 },
    exploreLabel:{ fontSize: 13, fontWeight: '600' },

    // ── Empty state
    empty:      { alignItems: 'center', paddingHorizontal: 40, paddingVertical: 20 },
    emptyTitle: { fontSize: 18, fontWeight: 'bold', color: t.textMuted, marginTop: 12, marginBottom: 6 },
    emptyText:  { fontSize: 13, color: t.textMuted, textAlign: 'center', lineHeight: 20 },
  });
}
