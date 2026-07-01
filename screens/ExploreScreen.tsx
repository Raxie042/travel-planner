import React, { useState, useCallback, useMemo, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Linking, RefreshControl, Image, Animated, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../lib/api';
import { SkeletonPropertyList } from '../components/SkeletonLoader';
import AnimatedPressable from '../components/AnimatedPressable';
import { getPropertyImage } from '../lib/imageUtils';
import { useTheme, ThemeColors } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';

const CATEGORIES = [
  { key: 'all', label: 'All', icon: 'globe-outline' },
  { key: 'beach', label: 'Beach', icon: 'sunny-outline' },
  { key: 'mountain', label: 'Mountain', icon: 'triangle-outline' },
  { key: 'city', label: 'City', icon: 'business-outline' },
  { key: 'villa', label: 'Villa', icon: 'home-outline' },
  { key: 'luxury', label: 'Luxury', icon: 'diamond-outline' },
];

const SORT_OPTIONS = ['Best Match', 'Price: Low', 'Price: High', 'Top Rated', 'Best Value'];

const AMENITY_FILTERS = [
  { key: 'free_cancellation', label: 'Free cancellation', icon: 'checkmark-circle-outline' },
  { key: 'breakfast', label: 'Breakfast included', icon: 'cafe-outline' },
  { key: 'pool', label: 'Pool', icon: 'water-outline' },
  { key: 'wifi', label: 'Free WiFi', icon: 'wifi-outline' },
];

const PRICE_RANGES = [
  { key: 'any', label: 'Any price' },
  { key: 'budget', label: 'Under $100', min: 0, max: 100 },
  { key: 'mid', label: '$100–$250', min: 100, max: 250 },
  { key: 'luxury', label: '$250+', min: 250, max: 99999 },
];

function getValueBadge(p: any): { label: string; color: string; bg: string } | null {
  const score = (p.rating || 0) / Math.max(p.price_per_night || 1, 1) * 100;
  if (score > 2.5) return { label: 'Best Value', color: '#065F46', bg: '#D1FAE5' };
  if ((p.rating || 0) >= 4.8) return { label: 'Top Rated', color: '#1D4ED8', bg: '#DBEAFE' };
  if ((p.price_per_night || 999) < 80) return { label: 'Budget Pick', color: '#D97706', bg: '#FEF3C7' };
  return null;
}

function sourceColor(s: string) {
  return ({ airbnb: '#FF5A5F', booking: '#003580', vrbo: '#00A699' } as any)[s] || '#0066CC';
}

export default function ExploreScreen({ navigation, route }: any) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const showToast = useToast();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('Best Match');
  const [properties, setProperties] = useState<any[]>([]);
  const [dataSource, setDataSource] = useState<'amadeus' | 'ai'>('ai');
  const [activeFilters, setActiveFilters] = useState<Set<string>>(new Set());
  const [priceRange, setPriceRange] = useState('any');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [filterSheetVisible, setFilterSheetVisible] = useState(false);
  const sheetAnim = useRef(new Animated.Value(0)).current;

  const openSheet = () => {
    setFilterSheetVisible(true);
    Animated.spring(sheetAnim, { toValue: 1, useNativeDriver: true, tension: 65, friction: 10 }).start();
  };
  const closeSheet = () => {
    Animated.timing(sheetAnim, { toValue: 0, duration: 220, useNativeDriver: true }).start(() => setFilterSheetVisible(false));
  };

  const sheetTranslateY = sheetAnim.interpolate({ inputRange: [0, 1], outputRange: [500, 0] });

  const load = useCallback(async (cat = category, q = search) => {
    setLoading(true);
    try {
      const savedRes = api.get('/api/saved').catch(() => ({ data: null }));

      if (q.trim().length > 2) {
        try {
          const today = new Date().toISOString().split('T')[0];
          const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
          const hotelsRes = await api.get(
            `/api/utility/hotels?destination=${encodeURIComponent(q.trim())}&checkIn=${today}&checkOut=${tomorrow}&guests=2`
          );
          const hotels = hotelsRes.data?.data?.hotels;
          if (hotels?.length) {
            let recs = [...hotels];
            if (sort === 'Price: Low') recs.sort((a: any, b: any) => a.price_per_night - b.price_per_night);
            if (sort === 'Price: High') recs.sort((a: any, b: any) => b.price_per_night - a.price_per_night);
            if (sort === 'Top Rated') recs.sort((a: any, b: any) => b.rating - a.rating);
            setProperties(recs);
            setDataSource(hotelsRes.data?.data?.source === 'amadeus' ? 'amadeus' : 'ai');
            const saved = (await savedRes).data?.data?.saved || [];
            setSavedIds(new Set(saved.map((s: any) => s.property_id)));
            return;
          }
        } catch { /* fall through */ }
      }

      const description = q.trim()
        ? q
        : cat === 'all' ? 'popular travel destinations worldwide' : `${cat} accommodation`;
      const [analyzeRes, saved] = await Promise.all([
        api.post('/api/ai/analyze', { description }),
        savedRes,
      ]);
      const analysis = analyzeRes.data?.data?.analysis || { destination: description, tripType: 'solo', duration: 5, travelers: 2, budget: { min: 100, max: 500, currency: 'USD' }, mustHave: [], preferred: [], style: cat };
      const recsRes = await api.post('/api/ai/recommendations', { analysis, count: 12 });
      let recs = recsRes.data?.data?.recommendations || [];
      if (sort === 'Price: Low') recs = [...recs].sort((a: any, b: any) => a.price_per_night - b.price_per_night);
      if (sort === 'Price: High') recs = [...recs].sort((a: any, b: any) => b.price_per_night - a.price_per_night);
      if (sort === 'Top Rated') recs = [...recs].sort((a: any, b: any) => b.rating - a.rating);
      setProperties(recs);
      setDataSource('ai');
      setSavedIds(new Set((saved.data?.data?.saved || []).map((s: any) => s.property_id)));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [category, search, sort]);

  useFocusEffect(useCallback(() => {
    const paramCat = route.params?.initialCategory as string | undefined;
    if (paramCat && paramCat !== category) {
      setCategory(paramCat);
      load(paramCat, search);
    } else {
      load();
    }
  }, [route.params?.initialCategory, load]));

  const toggleSave = async (property: any) => {
    const id = property.id;
    const title = property.title || property.name || 'Property';
    if (savedIds.has(id)) {
      await api.delete(`/api/saved/${id}`).catch(() => {});
      setSavedIds(prev => { const next = new Set(prev); next.delete(id); return next; });
      showToast(`Removed "${title}" from saved`, 'info');
    } else {
      await api.post('/api/saved', { property_id: id, property_data: property }).catch(() => {});
      setSavedIds(prev => new Set([...prev, id]));
      showToast(`Saved "${title}"`, 'success');
    }
  };

  const openMap = (property: any) => {
    const query = encodeURIComponent(property.location || property.title);
    Linking.openURL(`https://maps.google.com/?q=${query}`);
  };

  const activeFilterCount = activeFilters.size + (priceRange !== 'any' ? 1 : 0);

  const getMapQuery = () => {
    const q = search.trim() || (category !== 'all' ? `${category} hotels` : 'hotels');
    return encodeURIComponent(q);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Search bar */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={theme.placeholder} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search destinations, hotels..."
            placeholderTextColor={theme.placeholder}
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={() => load(category, search)}
            returnKeyType="search"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => { setSearch(''); load(category, ''); }}>
              <Ionicons name="close-circle" size={18} color={theme.placeholder} />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity style={styles.searchBtn} onPress={() => load(category, search)}>
          <Ionicons name="search" size={18} color="white" />
        </TouchableOpacity>
      </View>

      {/* Categories */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll} contentContainerStyle={styles.catContent}>
        {CATEGORIES.map(c => (
          <TouchableOpacity
            key={c.key}
            style={[styles.catChip, category === c.key && styles.catChipActive]}
            onPress={() => { setCategory(c.key); load(c.key, search); }}
          >
            <Ionicons name={c.icon as any} size={14} color={category === c.key ? 'white' : theme.chipText} />
            <Text style={[styles.catLabel, category === c.key && styles.catLabelActive]}>{c.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Toolbar: Sort chips + Filter button + View toggle */}
      <View style={styles.toolbar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sortContent}>
          {SORT_OPTIONS.map(s => (
            <TouchableOpacity key={s} style={[styles.sortChip, sort === s && styles.sortChipActive]} onPress={() => setSort(s)}>
              <Text style={[styles.sortLabel, sort === s && styles.sortLabelActive]}>{s}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Filter button */}
        <TouchableOpacity style={[styles.filterBtn, activeFilterCount > 0 && styles.filterBtnActive]} onPress={openSheet}>
          <Ionicons name="options-outline" size={16} color={activeFilterCount > 0 ? 'white' : theme.primary} />
          {activeFilterCount > 0 && <Text style={styles.filterBtnBadge}>{activeFilterCount}</Text>}
        </TouchableOpacity>

        {/* List / Map toggle */}
        <View style={styles.viewToggle}>
          <TouchableOpacity
            style={[styles.viewToggleBtn, viewMode === 'list' && styles.viewToggleBtnActive]}
            onPress={() => setViewMode('list')}
          >
            <Ionicons name="list-outline" size={16} color={viewMode === 'list' ? 'white' : theme.chipText} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.viewToggleBtn, viewMode === 'map' && styles.viewToggleBtnActive]}
            onPress={() => setViewMode('map')}
          >
            <Ionicons name="map-outline" size={16} color={viewMode === 'map' ? 'white' : theme.chipText} />
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <SkeletonPropertyList />
      ) : viewMode === 'map' ? (
        /* ── MAP VIEW ── */
        <View style={styles.mapContainer}>
          {Platform.OS === 'web' ? (
            <iframe
              title="Map"
              src={`https://maps.google.com/maps?q=${getMapQuery()}&output=embed&z=12`}
              style={{ width: '100%', height: '100%', border: 'none' }}
            />
          ) : (
            /* Native fallback — open in Google Maps app */
            <View style={styles.mapNativeFallback}>
              <Ionicons name="map" size={56} color={theme.primary} />
              <Text style={styles.mapNativeTitle}>Map view</Text>
              <Text style={styles.mapNativeSub}>Opens in Google Maps</Text>
              <TouchableOpacity
                style={styles.mapNativeBtn}
                onPress={() => Linking.openURL(`https://maps.google.com/?q=${getMapQuery()}`)}
              >
                <Ionicons name="navigate-outline" size={18} color="white" />
                <Text style={styles.mapNativeBtnText}>Open Maps</Text>
              </TouchableOpacity>
              {properties.slice(0, 5).map((p, i) => (
                <TouchableOpacity
                  key={p.id || i}
                  style={styles.mapPropertyRow}
                  onPress={() => navigation.navigate('PropertyDetails', { property: p })}
                >
                  <Ionicons name="location" size={16} color={theme.primary} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.mapPropertyTitle} numberOfLines={1}>{p.title}</Text>
                    <Text style={styles.mapPropertyPrice}>${p.price_per_night}/night</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={14} color={theme.textMuted} />
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      ) : (
        /* ── LIST VIEW ── */
        <ScrollView
          style={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        >
          {(() => {
            let visible = [...properties];
            if (sort === 'Best Value') visible.sort((a, b) => (b.rating || 0) / Math.max(b.price_per_night, 1) - (a.rating || 0) / Math.max(a.price_per_night, 1));
            if (activeFilters.has('free_cancellation')) visible = visible.filter(p => p.free_cancellation || p.amenities?.some((a: string) => /cancel/i.test(a)));
            if (activeFilters.has('breakfast')) visible = visible.filter(p => p.amenities?.some((a: string) => /breakfast/i.test(a)));
            if (activeFilters.has('pool')) visible = visible.filter(p => p.amenities?.some((a: string) => /pool/i.test(a)));
            if (activeFilters.has('wifi')) visible = visible.filter(p => p.amenities?.some((a: string) => /wifi|wi-fi/i.test(a)));
            const selectedRange = PRICE_RANGES.find(r => r.key === priceRange);
            if (selectedRange && priceRange !== 'any') {
              visible = visible.filter(p => p.price_per_night >= (selectedRange as any).min && p.price_per_night <= (selectedRange as any).max);
            }
            return (
              <>
                <View style={styles.resultsHeader}>
                  <Text style={styles.resultsCount}>{visible.length} properties</Text>
                  {dataSource === 'amadeus' && (
                    <View style={styles.liveBadge}>
                      <View style={styles.liveDot} />
                      <Text style={styles.liveText}>Live listings</Text>
                    </View>
                  )}
                </View>
                {visible.map((p: any, i: number) => {
                  const badge = getValueBadge(p);
                  return (
                    <AnimatedPressable
                      key={p.id || i}
                      style={styles.card}
                      onPress={() => navigation.navigate('PropertyDetails', { property: p })}
                    >
                      <View style={styles.cardImage}>
                        <Image
                          source={{ uri: p.images?.[0] || getPropertyImage(p.id || String(i)) }}
                          style={StyleSheet.absoluteFillObject}
                          resizeMode="cover"
                        />
                        <View style={styles.cardImageOverlay} />
                        {p.match_score && (
                          <View style={styles.matchBadge}>
                            <Text style={styles.matchText}>{p.match_score}% match</Text>
                          </View>
                        )}
                        {p.source && (
                          <View style={[styles.sourceBadge, { backgroundColor: sourceColor(p.source) }]}>
                            <Text style={styles.sourceText}>{p.source.toUpperCase()}</Text>
                          </View>
                        )}
                        <TouchableOpacity style={styles.saveBtn} onPress={() => toggleSave(p)}>
                          <Ionicons name={savedIds.has(p.id) ? 'heart' : 'heart-outline'} size={20} color={savedIds.has(p.id) ? '#EF4444' : 'white'} />
                        </TouchableOpacity>
                      </View>

                      <View style={styles.cardBody}>
                        <Text style={styles.cardTitle} numberOfLines={1}>{p.title}</Text>
                        <View style={styles.locationRow}>
                          <Ionicons name="location-outline" size={13} color={theme.textSub} />
                          <Text style={styles.locationText} numberOfLines={1}>{p.location}</Text>
                          <TouchableOpacity onPress={() => openMap(p)} style={styles.mapBtn}>
                            <Ionicons name="map-outline" size={13} color={theme.primary} />
                            <Text style={styles.mapBtnText}>Map</Text>
                          </TouchableOpacity>
                        </View>
                        <View style={styles.cardFooter}>
                          <Text style={styles.price}>${p.price_per_night}<Text style={styles.perNight}>/night</Text></Text>
                          <View style={styles.ratingRow}>
                            <Ionicons name="star" size={13} color="#F4B400" />
                            <Text style={styles.rating}>{p.rating || '4.5'}</Text>
                          </View>
                        </View>
                        {p.amenities?.length > 0 && (
                          <View style={styles.amenities}>
                            {p.amenities.slice(0, 3).map((a: string, ai: number) => (
                              <View key={ai} style={styles.amenity}>
                                <Text style={styles.amenityText}>{a}</Text>
                              </View>
                            ))}
                          </View>
                        )}
                        {badge && (
                          <View style={[styles.valueBadge, { backgroundColor: badge.bg }]}>
                            <Text style={[styles.valueBadgeText, { color: badge.color }]}>{badge.label}</Text>
                          </View>
                        )}
                      </View>
                    </AnimatedPressable>
                  );
                })}
                <View style={{ height: 30 }} />
              </>
            );
          })()}
        </ScrollView>
      )}

      {/* ── FILTER BOTTOM SHEET ── */}
      {filterSheetVisible && (
        <TouchableOpacity style={styles.sheetOverlay} activeOpacity={1} onPress={closeSheet}>
          <Animated.View
            style={[styles.sheet, { transform: [{ translateY: sheetTranslateY }] }]}
          >
            <TouchableOpacity activeOpacity={1}>
              {/* Handle */}
              <View style={styles.sheetHandle} />
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>Filters</Text>
                <TouchableOpacity onPress={() => {
                  setActiveFilters(new Set());
                  setPriceRange('any');
                }}>
                  <Text style={styles.sheetClear}>Clear all</Text>
                </TouchableOpacity>
              </View>

              {/* Amenities */}
              <Text style={styles.sheetSection}>Amenities</Text>
              <View style={styles.sheetChips}>
                {AMENITY_FILTERS.map(f => {
                  const active = activeFilters.has(f.key);
                  return (
                    <TouchableOpacity
                      key={f.key}
                      style={[styles.sheetChip, active && styles.sheetChipActive]}
                      onPress={() => setActiveFilters(prev => {
                        const next = new Set(prev);
                        active ? next.delete(f.key) : next.add(f.key);
                        return next;
                      })}
                    >
                      <Ionicons name={f.icon as any} size={14} color={active ? 'white' : theme.chipText} />
                      <Text style={[styles.sheetChipText, active && styles.sheetChipTextActive]}>{f.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Price range */}
              <Text style={styles.sheetSection}>Price per night</Text>
              <View style={styles.sheetChips}>
                {PRICE_RANGES.map(r => (
                  <TouchableOpacity
                    key={r.key}
                    style={[styles.sheetChip, priceRange === r.key && styles.sheetChipActive]}
                    onPress={() => setPriceRange(r.key)}
                  >
                    <Text style={[styles.sheetChipText, priceRange === r.key && styles.sheetChipTextActive]}>{r.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Sort */}
              <Text style={styles.sheetSection}>Sort by</Text>
              <View style={styles.sheetChips}>
                {SORT_OPTIONS.map(s => (
                  <TouchableOpacity
                    key={s}
                    style={[styles.sheetChip, sort === s && styles.sheetChipActive]}
                    onPress={() => setSort(s)}
                  >
                    <Text style={[styles.sheetChipText, sort === s && styles.sheetChipTextActive]}>{s}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity style={styles.sheetApply} onPress={closeSheet}>
                <Text style={styles.sheetApplyText}>
                  Show results{activeFilterCount > 0 ? ` · ${activeFilterCount} active` : ''}
                </Text>
              </TouchableOpacity>
            </TouchableOpacity>
          </Animated.View>
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

function createStyles(t: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: t.background },
    searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
    searchBox: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: t.searchBg, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, gap: 8, borderWidth: 1, borderColor: t.inputBorder },
    searchInput: { flex: 1, fontSize: 14, color: t.text },
    searchBtn: { backgroundColor: t.primary, borderRadius: 12, padding: 11 },
    catScroll: { maxHeight: 48 },
    catContent: { paddingHorizontal: 16, gap: 8, alignItems: 'center' },
    catChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: t.card, borderWidth: 1, borderColor: t.border },
    catChipActive: { backgroundColor: t.primary, borderColor: t.primary },
    catLabel: { fontSize: 12, fontWeight: '600', color: t.chipText },
    catLabelActive: { color: 'white' },

    /* Toolbar */
    toolbar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
    sortContent: { gap: 8, alignItems: 'center' },
    sortChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, backgroundColor: t.chip },
    sortChipActive: { backgroundColor: t.primaryLight },
    sortLabel: { fontSize: 12, color: t.chipText, fontWeight: '500' },
    sortLabelActive: { color: t.primary, fontWeight: '700' },

    filterBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, borderColor: t.primary },
    filterBtnActive: { backgroundColor: t.primary, borderColor: t.primary },
    filterBtnBadge: { color: 'white', fontSize: 11, fontWeight: 'bold' },

    viewToggle: { flexDirection: 'row', backgroundColor: t.chip, borderRadius: 20, overflow: 'hidden' },
    viewToggleBtn: { paddingHorizontal: 10, paddingVertical: 7 },
    viewToggleBtnActive: { backgroundColor: t.primary },

    /* Results */
    list: { flex: 1, paddingHorizontal: 16, paddingTop: 8 },
    resultsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
    resultsCount: { fontSize: 12, color: t.textMuted },
    liveBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#D1FAE5', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
    liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#10B981' },
    liveText: { fontSize: 11, color: '#065F46', fontWeight: '600' },

    card: { backgroundColor: t.card, borderRadius: 16, marginBottom: 16, shadowColor: '#000', shadowOpacity: t.isDark ? 0.25 : 0.07, shadowRadius: 8, elevation: 3, overflow: 'hidden' },
    cardImage: { height: 180, backgroundColor: t.surfaceAlt, overflow: 'hidden' },
    cardImageOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.18)' },
    matchBadge: { position: 'absolute', top: 10, right: 10, backgroundColor: '#10B981', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
    matchText: { color: 'white', fontSize: 11, fontWeight: 'bold' },
    sourceBadge: { position: 'absolute', top: 10, left: 10, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 4 },
    sourceText: { color: 'white', fontSize: 10, fontWeight: 'bold' },
    saveBtn: { position: 'absolute', bottom: 10, right: 10, backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 20, padding: 6 },
    cardBody: { padding: 14 },
    cardTitle: { fontSize: 16, fontWeight: 'bold', color: t.text, marginBottom: 6 },
    locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 10 },
    locationText: { flex: 1, fontSize: 12, color: t.textSub },
    mapBtn: { flexDirection: 'row', alignItems: 'center', gap: 3 },
    mapBtnText: { fontSize: 12, color: t.primary, fontWeight: '600' },
    cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
    price: { fontSize: 20, fontWeight: 'bold', color: t.primary },
    perNight: { fontSize: 12, fontWeight: 'normal', color: t.textSub },
    ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    rating: { fontSize: 14, fontWeight: '600', color: t.text },
    amenities: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
    amenity: { backgroundColor: t.chip, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
    amenityText: { fontSize: 11, color: t.chipText },
    valueBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20, alignSelf: 'flex-start', marginTop: 6 },
    valueBadgeText: { fontSize: 11, fontWeight: '700' },

    /* Map view */
    mapContainer: { flex: 1 },
    mapNativeFallback: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
    mapNativeTitle: { fontSize: 20, fontWeight: 'bold', color: t.text },
    mapNativeSub: { fontSize: 14, color: t.textSub },
    mapNativeBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: t.primary, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, marginTop: 4 },
    mapNativeBtnText: { color: 'white', fontWeight: '700', fontSize: 15 },
    mapPropertyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: t.card, borderRadius: 12, padding: 14, marginTop: 8, width: '100%', borderWidth: 1, borderColor: t.border },
    mapPropertyTitle: { fontSize: 14, fontWeight: '600', color: t.text },
    mapPropertyPrice: { fontSize: 12, color: t.primary, marginTop: 2 },

    /* Filter bottom sheet */
    sheetOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: t.modalOverlay, justifyContent: 'flex-end' },
    sheet: { backgroundColor: t.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 36 },
    sheetHandle: { width: 40, height: 4, backgroundColor: t.border, borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
    sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    sheetTitle: { fontSize: 18, fontWeight: 'bold', color: t.text },
    sheetClear: { fontSize: 14, color: t.danger, fontWeight: '600' },
    sheetSection: { fontSize: 13, fontWeight: '700', color: t.textSub, marginBottom: 10, marginTop: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
    sheetChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
    sheetChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: t.chip, borderWidth: 1, borderColor: t.border },
    sheetChipActive: { backgroundColor: t.primary, borderColor: t.primary },
    sheetChipText: { fontSize: 13, color: t.chipText, fontWeight: '500' },
    sheetChipTextActive: { color: 'white', fontWeight: '600' },
    sheetApply: { backgroundColor: t.primary, borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 8 },
    sheetApplyText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  });
}
