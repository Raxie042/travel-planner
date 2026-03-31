import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { AuthService } from '../services/authService';
import * as AIService from '../services/aiService';

const { width } = Dimensions.get('window');

export default function RecommendationsScreen({ route, navigation }: any) {
  const { tripId, recommendations: initialRecs } = route.params || {};
  const [recommendations, setRecommendations] = useState<any[]>(initialRecs || []);
  const [loading, setLoading] = useState(!initialRecs);
  const [selectedFilter, setSelectedFilter] = useState('all');

  useEffect(() => {
    if (tripId && !initialRecs) {
      fetchRecommendations();
    }
  }, [tripId]);

  const fetchRecommendations = async () => {
    try {
      setLoading(true);
      // Use mock recommendations for now
      const mockAnalysis = {
        destination: 'Paris, France',
        tripType: 'romantic' as const,
        duration: 7,
        travelers: 2,
        budget: { min: 200, max: 400, currency: 'USD' },
        mustHave: ['WiFi', 'Central location'],
        preferred: ['Breakfast included'],
        style: 'Luxury urban getaway'
      };
      const recommendations = await AIService.generatePropertyRecommendations(mockAnalysis, 10);
      setRecommendations(recommendations);
    } catch (error) {
      console.error('Error fetching recommendations:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredRecommendations = recommendations.filter(prop => {
    if (selectedFilter === 'all') return true;
    if (selectedFilter === 'top') return prop.match_score > 90;
    if (selectedFilter === 'affordable') return prop.price_per_night < 200;
    if (selectedFilter === 'luxury') return prop.price_per_night > 300;
    return true;
  });

  const getSourceColor = (source: string) => {
    const colors: any = {
      airbnb: '#FF5A5F',
      booking: '#003580',
      vrbo: '#00A699',
      hotel: '#666',
    };
    return colors[source] || '#0066CC';
  };

  const renderPropertyCard = (property: any) => (
    <TouchableOpacity
      key={property.id}
      style={styles.propertyCard}
      onPress={() => navigation.navigate('PropertyDetails', { property })}
    >
      <Image
        source={{ uri: property.images?.[0] || 'https://images.unsplash.com/photo-1566073771259-6a8506099945' }}
        style={styles.propertyImage}
      />
      <View style={styles.propertyBadge}>
        <Text style={[styles.badgeText, { backgroundColor: getSourceColor(property.source) }]}>
          {property.source?.toUpperCase()}
        </Text>
        <View style={styles.matchBadge}>
          <Text style={styles.matchText}>{property.match_score}%</Text>
        </View>
      </View>
      
      <View style={styles.propertyContent}>
        <Text style={styles.propertyTitle} numberOfLines={1}>
          {property.title}
        </Text>
        <View style={styles.locationRow}>
          <Ionicons name="location-outline" size={14} color="#666" />
          <Text style={styles.propertyLocation} numberOfLines={1}>
            {property.location}
          </Text>
        </View>
        
        <View style={styles.propertyDetails}>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Price</Text>
            <Text style={styles.price}>${property.price_per_night}/night</Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Rating</Text>
            <View style={styles.ratingContainer}>
              <Ionicons name="star" size={14} color="#F4B400" />
              <Text style={styles.rating}>{property.rating || '4.5'}</Text>
            </View>
          </View>
        </View>

        <View style={styles.amenities}>
          {property.amenities?.slice(0, 3).map((amenity: string, index: number) => (
            <View key={index} style={styles.amenity}>
              <Text style={styles.amenityText}>{amenity}</Text>
            </View>
          ))}
          {property.amenities?.length > 3 && (
            <View style={styles.amenity}>
              <Text style={styles.amenityText}>+{property.amenities.length - 3}</Text>
            </View>
          )}
        </View>

        <TouchableOpacity style={styles.viewButton}>
          <Text style={styles.viewButtonText}>View Details</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#FF5A5F" />
        <Text style={styles.loadingText}>Finding perfect stays...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={18} color="#0066CC" />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <View style={styles.headerTitleRow}>
          <MaterialIcons name="auto-awesome" size={22} color="#1a1a1a" />
          <Text style={styles.headerTitle}>AI Recommendations</Text>
        </View>
        <Text style={styles.headerSubtitle}>Sorted by match score</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
      >
        <TouchableOpacity
          style={[styles.filter, selectedFilter === 'all' && styles.filterActive]}
          onPress={() => setSelectedFilter('all')}
        >
          <Text style={[styles.filterText, selectedFilter === 'all' && styles.filterTextActive]}>
            All ({recommendations.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filter, selectedFilter === 'top' && styles.filterActive]}
          onPress={() => setSelectedFilter('top')}
        >
          <View style={styles.filterContent}>
            <Ionicons name="star" size={14} color={selectedFilter === 'top' ? 'white' : '#333'} />
            <Text style={[styles.filterText, selectedFilter === 'top' && styles.filterTextActive]}>
              Top Picks
            </Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filter, selectedFilter === 'affordable' && styles.filterActive]}
          onPress={() => setSelectedFilter('affordable')}
        >
          <View style={styles.filterContent}>
            <Ionicons name="cash-outline" size={14} color={selectedFilter === 'affordable' ? 'white' : '#333'} />
            <Text style={[styles.filterText, selectedFilter === 'affordable' && styles.filterTextActive]}>
              Affordable
            </Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filter, selectedFilter === 'luxury' && styles.filterActive]}
          onPress={() => setSelectedFilter('luxury')}
        >
          <View style={styles.filterContent}>
            <Ionicons name="diamond-outline" size={14} color={selectedFilter === 'luxury' ? 'white' : '#333'} />
            <Text style={[styles.filterText, selectedFilter === 'luxury' && styles.filterTextActive]}>
              Luxury
            </Text>
          </View>
        </TouchableOpacity>
      </ScrollView>

      <ScrollView style={styles.propertiesScroll} showsVerticalScrollIndicator={false}>
        {filteredRecommendations.length > 0 ? (
          filteredRecommendations.map(renderPropertyCard)
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="home-outline" size={32} color="#1a1a1a" style={styles.emptyIcon} />
            <Text style={styles.emptyTitle}>No properties found</Text>
            <Text style={styles.emptyText}>Try changing your filters</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 20,
    fontSize: 16,
    color: '#666',
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: 'white',
  },
  backButton: {
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  backText: {
    fontSize: 16,
    color: '#0066CC',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1a1a1a',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 5,
  },
  filterScroll: {
    paddingHorizontal: 20,
    marginVertical: 10,
  },
  filter: {
    paddingHorizontal: 20,
    paddingVertical: 4,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    marginRight: 10,
  },
  filterActive: {
    backgroundColor: '#0066CC',
  },
  filterText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
  },
  filterTextActive: {
    color: 'white',
  },
  filterContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  propertiesScroll: {
    flex: 1,
    paddingHorizontal: 20,
  },
  propertyCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    marginBottom: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  propertyImage: {
    width: '100%',
    height: 160,
  },
  propertyBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  badgeText: {
    color: 'white',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 5,
    fontSize: 12,
    fontWeight: 'bold',
  },
  matchBadge: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 5,
  },
  matchText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 12,
  },
  propertyContent: {
    padding: 15,
  },
  propertyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#1a1a1a',
  },
  propertyLocation: {
    fontSize: 14,
    color: '#666',
    marginBottom: 15,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  propertyDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  detailItem: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 12,
    color: '#999',
    marginBottom: 2,
  },
  price: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FF5A5F',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  star: {
    marginRight: 4,
  },
  rating: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  amenities: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  amenity: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    marginRight: 8,
    marginBottom: 8,
  },
  amenityText: {
    fontSize: 12,
    color: '#333',
  },
  viewButton: {
    backgroundColor: '#0066CC',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  viewButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyIcon: {
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
});