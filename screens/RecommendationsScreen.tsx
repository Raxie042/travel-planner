import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as AIService from '../services/aiService';
import { api } from '../lib/api';

export default function RecommendationsScreen({ route, navigation }: any) {
  const { tripId, recommendations: initialRecs, analysis } = route.params || {};
  const [recommendations, setRecommendations] = useState<any[]>(initialRecs || []);
  const [trip, setTrip] = useState<any>(null);
  const [loading, setLoading] = useState(!initialRecs);
  const [selectedFilter, setSelectedFilter] = useState('all');

  useEffect(() => {
    if (tripId) loadTrip();
    if (tripId && !initialRecs) fetchRecommendations();
  }, [tripId]);

  const loadTrip = async () => {
    const res = await api.get(`/api/trips/${tripId}`);
    if (res.data?.data?.trip) setTrip(res.data.data.trip);
  };

  const fetchRecommendations = async () => {
    setLoading(true);
    try {
      const mockAnalysis = analysis || {
        destination: trip?.destination || 'Unknown',
        tripType: 'solo' as const,
        duration: 5,
        travelers: trip?.travelers || 2,
        budget: { min: 100, max: trip?.budget || 400, currency: 'USD' },
        mustHave: [],
        preferred: [],
        style: 'moderate',
      };
      const recs = await AIService.generatePropertyRecommendations(mockAnalysis, 10);
      setRecommendations(recs);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredRecs = recommendations.filter(p => {
    if (selectedFilter === 'all') return true;
    if (selectedFilter === 'top') return (p.match_score || 0) > 85;
    if (selectedFilter === 'affordable') return p.price_per_night < 200;
    if (selectedFilter === 'luxury') return p.price_per_night > 300;
    return true;
  });

  const goToTrip = () => {
    if (tripId) navigation.navigate('TripDetail', { tripId });
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0066CC" />
        <Text style={styles.loadingText}>Finding perfect stays...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={20} color="#0066CC" />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <View style={styles.headerTitleRow}>
          <MaterialIcons name="auto-awesome" size={20} color="#1E293B" />
          <Text style={styles.headerTitle}>AI Recommendations</Text>
        </View>
        {tripId && (
          <TouchableOpacity onPress={goToTrip} style={styles.viewTripBtn}>
            <Text style={styles.viewTripText}>View Trip</Text>
            <Ionicons name="arrow-forward" size={14} color="#0066CC" />
          </TouchableOpacity>
        )}
      </View>

      {trip && (
        <View style={styles.tripBanner}>
          <Ionicons name="location" size={14} color="#0066CC" />
          <Text style={styles.tripBannerText}>{trip.destination} · {trip.travelers || 1} traveler{(trip.travelers || 1) > 1 ? 's' : ''}</Text>
        </View>
      )}

      {/* Filters */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={styles.filterContent}>
        {[
          { key: 'all', label: `All (${recommendations.length})` },
          { key: 'top', label: 'Top Picks', icon: 'star' },
          { key: 'affordable', label: 'Affordable' },
          { key: 'luxury', label: 'Luxury' },
        ].map(f => (
          <TouchableOpacity
            key={f.key}
            style={[styles.filter, selectedFilter === f.key && styles.filterActive]}
            onPress={() => setSelectedFilter(f.key)}
          >
            <Text style={[styles.filterText, selectedFilter === f.key && styles.filterTextActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Cards */}
      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {filteredRecs.length > 0 ? filteredRecs.map((property: any, idx: number) => (
          <View key={property.id || idx} style={styles.card}>
            {/* Score Badge */}
            {property.match_score && (
              <View style={styles.scoreBadge}>
                <Text style={styles.scoreText}>{property.match_score}% match</Text>
              </View>
            )}

            {/* Source */}
            {property.source && (
              <View style={[styles.sourceBadge, { backgroundColor: getSourceColor(property.source) }]}>
                <Text style={styles.sourceText}>{property.source.toUpperCase()}</Text>
              </View>
            )}

            <View style={styles.cardBody}>
              <Text style={styles.propertyTitle} numberOfLines={2}>{property.title}</Text>
              <View style={styles.locationRow}>
                <Ionicons name="location-outline" size={13} color="#64748B" />
                <Text style={styles.locationText} numberOfLines={1}>{property.location}</Text>
              </View>

              <View style={styles.detailsRow}>
                <View>
                  <Text style={styles.detailLabel}>Price</Text>
                  <Text style={styles.price}>${property.price_per_night}<Text style={styles.perNight}>/night</Text></Text>
                </View>
                <View style={styles.ratingWrap}>
                  <Ionicons name="star" size={14} color="#F4B400" />
                  <Text style={styles.rating}>{property.rating || '4.5'}</Text>
                </View>
              </View>

              {property.amenities?.length > 0 && (
                <View style={styles.amenities}>
                  {property.amenities.slice(0, 4).map((a: string, i: number) => (
                    <View key={i} style={styles.amenity}>
                      <Text style={styles.amenityText}>{a}</Text>
                    </View>
                  ))}
                  {property.amenities.length > 4 && (
                    <View style={styles.amenity}>
                      <Text style={styles.amenityText}>+{property.amenities.length - 4}</Text>
                    </View>
                  )}
                </View>
              )}

              {property.description && (
                <Text style={styles.desc} numberOfLines={2}>{property.description}</Text>
              )}

              <TouchableOpacity
                style={styles.viewBtn}
                onPress={() => navigation.navigate('PropertyDetails', { property })}
              >
                <Text style={styles.viewBtnText}>View Details</Text>
                <Ionicons name="arrow-forward" size={14} color="white" />
              </TouchableOpacity>
            </View>
          </View>
        )) : (
          <View style={styles.emptyState}>
            <Ionicons name="search-outline" size={40} color="#CBD5E1" />
            <Text style={styles.emptyTitle}>No results for this filter</Text>
            <Text style={styles.emptyText}>Try "All" to see everything</Text>
          </View>
        )}
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function getSourceColor(source: string) {
  const map: Record<string, string> = { airbnb: '#FF5A5F', booking: '#003580', vrbo: '#00A699' };
  return map[source] || '#0066CC';
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8FAFC' },
  loadingText: { marginTop: 16, fontSize: 15, color: '#64748B' },
  header: { backgroundColor: 'white', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 10 },
  backText: { fontSize: 15, color: '#0066CC' },
  headerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { fontSize: 22, fontWeight: 'bold', color: '#1E293B' },
  viewTripBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8, alignSelf: 'flex-start' },
  viewTripText: { fontSize: 14, color: '#0066CC', fontWeight: '500' },
  tripBanner: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#EFF6FF', paddingHorizontal: 16, paddingVertical: 10 },
  tripBannerText: { fontSize: 13, color: '#0066CC', fontWeight: '500' },
  filterScroll: { maxHeight: 52, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  filterContent: { paddingHorizontal: 16, paddingVertical: 10, gap: 8, flexDirection: 'row' },
  filter: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20, backgroundColor: '#F1F5F9' },
  filterActive: { backgroundColor: '#0066CC' },
  filterText: { fontSize: 13, fontWeight: '500', color: '#475569' },
  filterTextActive: { color: 'white' },
  list: { flex: 1, padding: 16 },
  card: { backgroundColor: 'white', borderRadius: 16, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 3, overflow: 'hidden' },
  scoreBadge: { position: 'absolute', top: 12, right: 12, backgroundColor: '#10B981', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, zIndex: 1 },
  scoreText: { color: 'white', fontSize: 11, fontWeight: 'bold' },
  sourceBadge: { position: 'absolute', top: 12, left: 12, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 5, zIndex: 1 },
  sourceText: { color: 'white', fontSize: 11, fontWeight: 'bold' },
  cardBody: { padding: 16 },
  propertyTitle: { fontSize: 17, fontWeight: 'bold', color: '#1E293B', marginBottom: 6, marginTop: 8 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 14 },
  locationText: { fontSize: 13, color: '#64748B' },
  detailsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 14 },
  detailLabel: { fontSize: 11, color: '#94A3B8', marginBottom: 2 },
  price: { fontSize: 22, fontWeight: 'bold', color: '#0066CC' },
  perNight: { fontSize: 13, fontWeight: 'normal', color: '#64748B' },
  ratingWrap: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rating: { fontSize: 16, fontWeight: '600', color: '#1E293B' },
  amenities: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  amenity: { backgroundColor: '#F1F5F9', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  amenityText: { fontSize: 11, color: '#475569' },
  desc: { fontSize: 13, color: '#64748B', lineHeight: 18, marginBottom: 14 },
  viewBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#0066CC', paddingVertical: 13, borderRadius: 12 },
  viewBtnText: { color: 'white', fontSize: 15, fontWeight: 'bold' },
  emptyState: { alignItems: 'center', padding: 48 },
  emptyTitle: { fontSize: 17, fontWeight: '600', color: '#94A3B8', marginTop: 16, marginBottom: 6 },
  emptyText: { fontSize: 13, color: '#CBD5E1' },
});
