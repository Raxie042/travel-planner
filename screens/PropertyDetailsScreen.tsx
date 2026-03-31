import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Dimensions,
  Share,
  Alert,
  ActivityIndicator,
  Linking,
  TextInput,
  Modal,
} from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { AuthService } from '../services/authService';
import { BehaviorTrackingService } from '../services/behaviorTrackingService';

const { width } = Dimensions.get('window');

export default function PropertyDetailsScreen({ route, navigation }: any) {
  const { property } = route.params;
  const [loading, setLoading] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showPriceAlert, setShowPriceAlert] = useState(false);
  const [targetPrice, setTargetPrice] = useState('');
  const [alertLoading, setAlertLoading] = useState(false);

  // Check if property is saved
  const checkIfSaved = async () => {
    const user = await AuthService.getUser();
    if (!user || !property.id) return;

    setIsSaved(false);
  };

  React.useEffect(() => {
    checkIfSaved();
  }, []);

  // Track property view
  useEffect(() => {
    const trackView = async () => {
      const user = await AuthService.getUser();
      if (user) {
        await BehaviorTrackingService.trackUserEvent(
          user.id,
          'view_property',
          {
            property_id: property.id,
            property_title: property.title,
            price: property.price_per_night,
            source: property.source,
            view_duration: 0, // Will be updated when user leaves
          }
        );
      }
    };
    
    trackView();
  }, [property.id]);

  const handleCreatePriceAlert = async () => {
    if (!targetPrice || isNaN(Number(targetPrice))) {
      Alert.alert('Error', 'Please enter a valid price');
      return;
    }

    setAlertLoading(true);
    const user = await AuthService.getUser();
    
    if (!user) {
      Alert.alert('Please sign in to create price alerts');
      setAlertLoading(false);
      return;
    }

    try {
      // Mock price alert creation (stored in memory)
      console.log('Price alert created:', { user_id: user.id, property_id: property.id, target_price: Number(targetPrice) });
      Alert.alert('Success', `We'll notify you when price drops below $${targetPrice}`);
      setShowPriceAlert(false);
      setTargetPrice('');
    } catch (error) {
      Alert.alert('Error', 'Failed to create price alert');
    }
    
    setAlertLoading(false);
  };

  const handleSaveProperty = async () => {
    const user = await AuthService.getUser();
    if (!user) {
      Alert.alert('Please sign in to save properties');
      return;
    }

    setLoading(true);
    try {
      if (isSaved) {
        // Remove from saved (mock)
        console.log('Removing saved property:', { user_id: user.id, property_id: property.id });
        setIsSaved(false);
        Alert.alert('Removed from saved');
      } else {
        // Add to saved (mock)
        console.log('Saving property:', { user_id: user.id, property_id: property.id });
        setIsSaved(true);
        Alert.alert('Saved to your collection!');
      }
    } catch (error) {
      console.error('Error saving property:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBookNow = async () => {
    // Try to open booking URL or deep link
    const urls = {
      airbnb: `https://www.airbnb.com/rooms/${property.external_id}`,
      booking: `https://www.booking.com/hotel/${property.external_id}`,
      vrbo: `https://www.vrbo.com/${property.external_id}`,
    };

    const url = property.booking_url || urls[property.source as keyof typeof urls];
    
    if (url) {
      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) {
        await Linking.openURL(url);
      } else {
        Alert.alert('Cannot open booking link');
      }
    } else {
      Alert.alert('Booking link not available');
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        title: `Check out ${property.title} on TravelGenius`,
        message: `I found this amazing ${property.title} in ${property.location} for $${property.price_per_night}/night!`,
        url: property.booking_url,
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  const getSourceIcon = (source: string) => {
    const icons: any = {
      airbnb: 'home',
      booking: 'hotel',
      vrbo: 'waves',
      hotel: 'star',
    };
    return icons[source] || 'place';
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Image Gallery */}
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: property.images?.[0] || 'https://images.unsplash.com/photo-1566073771259-6a8506099945' }}
            style={styles.mainImage}
          />
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="chevron-back" size={20} color="#1a1a1a" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.shareButton}
            onPress={handleShare}
          >
            <Ionicons name="share-outline" size={18} color="#1a1a1a" />
          </TouchableOpacity>
          
          {property.images?.length > 1 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.imageThumbnails}
            >
              {property.images.map((img: string, index: number) => (
                <TouchableOpacity
                  key={index}
                  onPress={() => setCurrentImageIndex(index)}
                >
                  <Image
                    source={{ uri: img }}
                    style={[
                      styles.thumbnail,
                      currentImageIndex === index && styles.thumbnailActive
                    ]}
                  />
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>

        {/* Property Info */}
        <View style={styles.content}>
          <View style={styles.headerRow}>
            <View style={styles.sourceBadge}>
              <MaterialIcons name={getSourceIcon(property.source)} size={16} color="#1a1a1a" style={styles.sourceIcon} />
              <Text style={styles.sourceText}>
                {property.source?.toUpperCase() || 'DIRECT'}
              </Text>
            </View>
            <View style={styles.matchBadge}>
              <Text style={styles.matchText}>{property.match_score}% Match</Text>
            </View>
          </View>

          <Text style={styles.title}>{property.title}</Text>
          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={14} color="#666" />
            <Text style={styles.location}>{property.location}</Text>
          </View>

          <View style={styles.ratingPriceRow}>
            <View style={styles.ratingContainer}>
              <Ionicons name="star" size={14} color="#F4B400" />
              <Text style={styles.rating}>
                {property.rating || '4.5'} ({property.review_count || '100+'} reviews)
              </Text>
            </View>
            <View style={styles.priceContainer}>
              <Text style={styles.priceLabel}>Price per night</Text>
              <Text style={styles.price}>
                ${property.price_per_night || '250'}
                <Text style={styles.priceSuffix}> / night</Text>
              </Text>
            </View>
          </View>

          {/* Amenities */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Amenities & Features</Text>
            <View style={styles.amenitiesGrid}>
              {property.amenities?.map((amenity: string, index: number) => (
                <View key={index} style={styles.amenity}>
                  <Text style={styles.amenityIcon}>✓</Text>
                  <Text style={styles.amenityText}>{amenity}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Description */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Description</Text>
            <Text style={styles.description}>
              {property.description || 'Beautiful property with amazing views and modern amenities. Perfect for your stay.'}
            </Text>
          </View>

          {/* Location Info */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Location</Text>
            <View style={styles.locationInfo}>
              <View style={styles.locationRow}>
                <Ionicons name="location-outline" size={14} color="#666" />
                <Text style={styles.locationText}>{property.location}</Text>
              </View>
              <Text style={styles.locationDescription}>
                Great location with easy access to attractions, restaurants, and public transportation.
              </Text>
            </View>
          </View>

          {/* Policies */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Policies</Text>
            <View style={styles.policies}>
              <View style={styles.policy}>
                <Text style={styles.policyIcon}>✓</Text>
                <Text style={styles.policyText}>Free cancellation up to 24 hours before check-in</Text>
              </View>
              <View style={styles.policy}>
                <Text style={styles.policyIcon}>✓</Text>
                <Text style={styles.policyText}>No smoking</Text>
              </View>
              <View style={styles.policy}>
                <Text style={styles.policyIcon}>✓</Text>
                <Text style={styles.policyText}>Check-in: 3:00 PM | Check-out: 11:00 AM</Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Fixed Bottom Bar */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSaveProperty}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FF5A5F" />
          ) : (
            <Ionicons
              name={isSaved ? 'heart' : 'heart-outline'}
              size={18}
              color={isSaved ? '#FF5A5F' : '#1a1a1a'}
              style={styles.saveIcon}
            />
          )}
          <Text style={styles.saveText}>
            {isSaved ? 'Saved' : 'Save'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.alertButton}
          onPress={() => setShowPriceAlert(true)}
        >
          <Ionicons name="notifications-outline" size={18} color="#1a1a1a" style={styles.alertIcon} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.bookButton}
          onPress={handleBookNow}
        >
          <Text style={styles.bookButtonText}>
            Book Now - ${property.price_per_night || '250'}
          </Text>
          <Text style={styles.bookSubtext}>Total includes taxes & fees</Text>
        </TouchableOpacity>
      </View>

      {/* Price Alert Modal */}
      <Modal
        visible={showPriceAlert}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPriceAlert(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Set Price Alert</Text>
            <Text style={styles.modalText}>
              Get notified when the price drops below your target
            </Text>
            
            <View style={styles.priceInputContainer}>
              <Text style={styles.currency}>$</Text>
              <TextInput
                style={styles.priceInput}
                placeholder="Enter target price"
                value={targetPrice}
                onChangeText={setTargetPrice}
                keyboardType="numeric"
                placeholderTextColor="#999"
              />
            </View>
            
            <Text style={styles.currentPriceText}>
              Current price: ${property.price_per_night}/night
            </Text>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowPriceAlert(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={handleCreatePriceAlert}
                disabled={alertLoading}
              >
                {alertLoading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={styles.confirmButtonText}>Set Alert</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  imageContainer: {
    position: 'relative',
  },
  mainImage: {
    width: '100%',
    height: 350,
  },
  backButton: {
    position: 'absolute',
    top: 50,
    left: 20,
    width: 40,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  shareButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    width: 40,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shareIcon: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  imageThumbnails: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
  },
  thumbnail: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  thumbnailActive: {
    borderColor: '#FF5A5F',
  },
  content: {
    padding: 20,
    paddingBottom: 100,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sourceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  sourceIcon: {
    marginRight: 6,
  },
  sourceText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333',
  },
  matchBadge: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
  },
  matchText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 12,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 5,
  },
  location: {
    fontSize: 16,
    color: '#666',
    marginBottom: 20,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ratingPriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  star: {
    fontSize: 18,
    marginRight: 5,
  },
  rating: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  priceLabel: {
    fontSize: 12,
    color: '#999',
    marginBottom: 2,
  },
  price: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FF5A5F',
  },
  priceSuffix: {
    fontSize: 14,
    color: '#666',
    fontWeight: 'normal',
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 15,
  },
  amenitiesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  amenity: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '50%',
    marginBottom: 15,
  },
  amenityIcon: {
    fontSize: 16,
    color: '#4CAF50',
    marginRight: 10,
    fontWeight: 'bold',
  },
  amenityText: {
    fontSize: 14,
    color: '#333',
  },
  description: {
    fontSize: 16,
    color: '#333',
    lineHeight: 24,
  },
  locationInfo: {
    backgroundColor: '#f9f9f9',
    padding: 15,
    borderRadius: 12,
  },
  locationText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5,
  },
  locationDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  policies: {
    backgroundColor: '#f9f9f9',
    padding: 15,
    borderRadius: 12,
  },
  policy: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  policyIcon: {
    fontSize: 16,
    color: '#4CAF50',
    marginRight: 10,
    marginTop: 2,
  },
  policyText: {
    fontSize: 14,
    color: '#333',
    flex: 1,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'white',
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 10,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 15,
    paddingVertical: 15,
    borderRadius: 12,
    marginRight: 10,
    minWidth: 80,
  },
  saveIcon: {
    marginRight: 5,
  },
  saveText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  alertButton: {
    backgroundColor: '#FFF3E0',
    width: 50,
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  alertIcon: {
    marginRight: 0,
  },
  bookButton: {
    flex: 1,
    backgroundColor: '#FF5A5F',
    borderRadius: 12,
    paddingVertical: 18,
    alignItems: 'center',
  },
  bookButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  bookSubtext: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 25,
    width: '85%',
    maxWidth: 400,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 10,
  },
  modalText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 25,
    lineHeight: 22,
  },
  priceInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#0066CC',
    borderRadius: 12,
    paddingHorizontal: 15,
    marginBottom: 15,
    width: '100%',
  },
  currency: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginRight: 5,
  },
  priceInput: {
    flex: 1,
    paddingVertical: 15,
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  currentPriceText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 25,
  },
  modalButtons: {
    flexDirection: 'row',
    width: '100%',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  cancelButton: {
    backgroundColor: '#f0f0f0',
  },
  confirmButton: {
    backgroundColor: '#0066CC',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
});