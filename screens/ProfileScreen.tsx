import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AuthService } from '../services/authService';
import { supabase } from '../lib/supabase';

export default function ProfileScreen({ navigation }: any) {
  const [user, setUser] = useState<any>(null);
  const [savedProperties, setSavedProperties] = useState<any[]>([]);
  const [userTrips, setUserTrips] = useState<any[]>([]);

  const getDisplayName = (currentUser: any) => {
    const metaName = currentUser?.user_metadata?.full_name || currentUser?.user_metadata?.name;
    if (metaName) return metaName;
    const email = currentUser?.email || '';
    if (!email) return 'Traveler';
    const localPart = email.split('@')[0] || 'Traveler';
    return localPart
      .replace(/[._-]+/g, ' ')
      .split(' ')
      .filter(Boolean)
      .map((part: string) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  };

  useEffect(() => {
    loadUserData();
    loadUserTrips();
  }, []);

  const loadUserData = async () => {
    const user = await AuthService.getUser();
    setUser(user);
  };

  const loadUserTrips = async () => {
    const user = await AuthService.getUser();
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('trips')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Failed to load user trips:', error);
        return;
      }

      const mappedTrips = (data || []).map((trip) => ({
        id: trip.id,
        title: trip.name || trip.title || 'Trip',
        destination: trip.destination || 'Unknown',
        status: trip.status || 'planning',
        created_at: trip.created_at,
      }));

      setUserTrips(mappedTrips);
      setSavedProperties([]);
    } catch (error) {
      console.error('Failed to load user trips:', error);
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            await AuthService.signOut();
          },
        },
      ]
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.profileHeader}>
            <View style={styles.avatarContainer}>
              <Text style={styles.avatarText}>
                {user ? getDisplayName(user).charAt(0).toUpperCase() : '?'}
              </Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.welcome}>Welcome back!</Text>
              <Text style={styles.email}>{user ? getDisplayName(user) : 'Traveler'}</Text>
            </View>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.stat}>
            <Text style={styles.statNumber}>{userTrips.length}</Text>
            <Text style={styles.statLabel}>Trips</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statNumber}>{savedProperties.length}</Text>
            <Text style={styles.statLabel}>Saved</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statNumber}>0</Text>
            <Text style={styles.statLabel}>Booked</Text>
          </View>
        </View>

        {/* Saved Properties */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Saved Properties</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Home')}>
              <Text style={styles.seeAll}>See All</Text>
            </TouchableOpacity>
          </View>
          
          {savedProperties.length > 0 ? (
            savedProperties.slice(0, 3).map((property) => (
              <TouchableOpacity
                key={property.id}
                style={styles.savedItem}
                onPress={() => navigation.navigate('PropertyDetails', { property })}
              >
                <Image
                  source={{ uri: property.images?.[0] || 'https://images.unsplash.com/photo-1566073771259-6a8506099945' }}
                  style={styles.savedImage}
                />
                <View style={styles.savedInfo}>
                  <Text style={styles.savedTitle} numberOfLines={1}>
                    {property.title}
                  </Text>
                  <Text style={styles.savedLocation} numberOfLines={1}>
                    {property.location}
                  </Text>
                  <Text style={styles.savedPrice}>
                    ${property.price_per_night}/night
                  </Text>
                </View>
              </TouchableOpacity>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="home-outline" size={28} color="#1a1a1a" style={styles.emptyIcon} />
              <Text style={styles.emptyText}>No saved properties yet</Text>
              <Text style={styles.emptySubtext}>
                Save properties you like by tapping the heart icon
              </Text>
            </View>
          )}
        </View>

        {/* Recent Trips */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Trips</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Home')}>
              <Text style={styles.seeAll}>See All</Text>
            </TouchableOpacity>
          </View>
          
          {userTrips.length > 0 ? (
            userTrips.slice(0, 3).map((trip) => (
              <TouchableOpacity
                key={trip.id}
                style={styles.tripItem}
                onPress={() => navigation.navigate('Recommendations', { tripId: trip.id })}
              >
                <View style={styles.tripIcon}>
                  <Ionicons name="airplane-outline" size={22} color="#1a1a1a" />
                </View>
                <View style={styles.tripInfo}>
                  <Text style={styles.tripTitle}>{trip.title}</Text>
                  <Text style={styles.tripDestination}>{trip.destination}</Text>
                  <Text style={styles.tripDate}>
                    {formatDate(trip.created_at)}
                  </Text>
                </View>
                <Text style={styles.tripStatus}>{trip.status}</Text>
              </TouchableOpacity>
            ))
          ) : (
            <TouchableOpacity
              style={styles.createTripCard}
              onPress={() => navigation.navigate('TripPlanning')}
            >
              <Ionicons name="sparkles-outline" size={22} color="#0066CC" style={styles.createTripIcon} />
              <Text style={styles.createTripText}>Plan Your First Trip</Text>
              <Text style={styles.createTripSubtext}>
                Let AI find perfect stays for your dream trip
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <TouchableOpacity style={styles.settingItem}>
            <Ionicons name="settings-outline" size={20} color="#1a1a1a" style={styles.settingIcon} />
            <Text style={styles.settingText}>Settings</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.settingItem}>
            <Ionicons name="notifications-outline" size={20} color="#1a1a1a" style={styles.settingIcon} />
            <Text style={styles.settingText}>Notifications</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.settingItem}>
            <Ionicons name="card-outline" size={20} color="#1a1a1a" style={styles.settingIcon} />
            <Text style={styles.settingText}>Payment Methods</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.settingItem}>
            <Ionicons name="shield-checkmark-outline" size={20} color="#1a1a1a" style={styles.settingIcon} />
            <Text style={styles.settingText}>Privacy</Text>
          </TouchableOpacity>
        </View>
          // Add to settings section
            <TouchableOpacity 
                style={styles.settingItem}
                onPress={() => navigation.navigate('NotificationSettings')}
        >
  <Ionicons name="notifications-outline" size={20} color="#1a1a1a" style={styles.settingIcon} />
  <Text style={styles.settingText}>Notifications</Text>
</TouchableOpacity>
        {/* Logout Button */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.footerText}>TravelGenius v1.0.0</Text>
          <Text style={styles.footerSubtext}>Your AI Travel Assistant</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    backgroundColor: '#0066CC',
    paddingTop: 60,
    paddingBottom: 30,
    paddingHorizontal: 20,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  avatarText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#0066CC',
  },
  profileInfo: {
    flex: 1,
  },
  welcome: {
    fontSize: 18,
    color: 'white',
    opacity: 0.9,
  },
  email: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 2,
  },
  statsContainer: {
    backgroundColor: 'white',
    marginHorizontal: 20,
    marginTop: -20,
    borderRadius: 16,
    flexDirection: 'row',
    paddingVertical: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1a1a1a',
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  statDivider: {
    width: 1,
    backgroundColor: '#eee',
  },
  section: {
    backgroundColor: 'white',
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1a1a1a',
  },
  seeAll: {
    fontSize: 14,
    color: '#0066CC',
    fontWeight: '500',
  },
  savedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  savedImage: {
    width: 80,
    height: 80,
    borderRadius: 10,
    marginRight: 15,
  },
  savedInfo: {
    flex: 1,
  },
  savedTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  savedLocation: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  savedPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FF5A5F',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  emptyIcon: {
    marginBottom: 15,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 5,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  tripItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  tripIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  tripEmoji: {
    fontSize: 24,
  },
  tripInfo: {
    flex: 1,
  },
  tripTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 2,
  },
  tripDestination: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  tripDate: {
    fontSize: 12,
    color: '#999',
  },
  tripStatus: {
    fontSize: 12,
    color: '#4CAF50',
    fontWeight: 'bold',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  createTripCard: {
    alignItems: 'center',
    paddingVertical: 30,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
  },
  createTripIcon: {
    marginBottom: 10,
  },
  createTripText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0066CC',
    marginBottom: 5,
  },
  createTripSubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  settingIcon: {
    marginRight: 15,
  },
  settingText: {
    fontSize: 16,
    color: '#333',
  },
  logoutButton: {
    backgroundColor: '#FFEBEE',
    marginHorizontal: 20,
    marginTop: 20,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  logoutText: {
    color: '#FF5A5F',
    fontSize: 16,
    fontWeight: 'bold',
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  footerText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  footerSubtext: {
    fontSize: 12,
    color: '#999',
  },
});