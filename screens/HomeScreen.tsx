import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ImageBackground,
} from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthService } from '../services/authService';
import { supabase } from '../lib/supabase';

export default function HomeScreen({ navigation }: any) {
  const [user, setUser] = useState<any>(null);
  const [recentTrips, setRecentTrips] = useState<any[]>([]);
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
    initializeHomeData();
  }, []);

  const initializeHomeData = async () => {
    const currentUser = await AuthService.getUser();
    setUser(currentUser);
    await loadRecentTrips(currentUser);
  };

  const loadRecentTrips = async (currentUser?: any) => {
    const resolvedUser = currentUser ?? user;
    if (!resolvedUser) return;
    const { data, error } = await supabase
      .from('trips')
      .select('*')
      .eq('user_id', resolvedUser.id)
      .order('created_at', { ascending: false })
      .limit(3);

    if (error) {
      console.error('Failed to load recent trips:', error);
      return;
    }

    const mappedTrips = (data || []).map((trip) => ({
      id: trip.id,
      title: trip.name || trip.title || 'Trip',
      destination: trip.destination || 'Unknown',
      status: trip.status || 'planning',
      created_at: trip.created_at,
    }));

    setRecentTrips(mappedTrips);
  };

  const handleLogout = async () => {
    await AuthService.signOut();
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <View style={styles.greetingRow}>
            <Ionicons name="hand-left-outline" size={16} color="#666" />
            <Text style={styles.greeting}>Welcome back</Text>
          </View>
          {user && <Text style={styles.userName}>{getDisplayName(user)}</Text>}
        </View>

        <TouchableOpacity 
          style={styles.profileButton}
          onPress={() => navigation.navigate('Profile')}
        >
          <Ionicons name="person-circle-outline" size={28} color="#1a1a1a" />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* AI Trip Planner Card */}
        <TouchableOpacity 
          style={styles.aiCard}
          activeOpacity={0.9}
        >
          <View style={styles.aiContent}>
            <View style={styles.aiTitleRow}>
              <MaterialIcons name="auto-awesome" size={20} color="white" />
              <Text style={styles.aiTitle}>AI Trip Planner</Text>
            </View>
            <Text style={styles.aiDescription}>
              Describe your dream trip and let AI find perfect stays across all platforms
            </Text>
            <TouchableOpacity
              style={styles.aiButton}
              onPress={() => navigation.navigate('TripPlanning')}
            >
              <Text style={styles.aiButtonText}>Plan New Trip</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.aiIcon}>
            <Text style={styles.aiIconText}>AI</Text>
          </View>
        </TouchableOpacity>

        {/* Recent Trips */}
        {recentTrips.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recent Trips</Text>
            {recentTrips.map((trip) => (
              <TouchableOpacity 
                key={trip.id}
                style={styles.tripCard}
                onPress={() => navigation.navigate('Recommendations', { tripId: trip.id })}
              >
                <View style={styles.tripContent}>
                  <Text style={styles.tripTitle}>{trip.title}</Text>
                  <Text style={styles.tripDestination}>{trip.destination}</Text>
                  <Text style={styles.tripDate}>
                    {new Date(trip.created_at).toLocaleDateString()}
                  </Text>
                </View>
                <Text style={styles.tripStatus}>{trip.status}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Quick Start */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Start</Text>
          <View style={styles.quickGrid}>
            <TouchableOpacity style={styles.quickCard} activeOpacity={0.8}>
              <ImageBackground 
                source={require('../assets/icon.png')}
                style={styles.quickImageBg}
                imageStyle={styles.quickImageStyle}
              >
                <View style={styles.quickOverlay}>
                  <MaterialIcons name="hotel" size={28} color="white" style={styles.quickIcon} />
                  <Text style={styles.quickTextOverlay}>Hotels</Text>
                </View>
              </ImageBackground>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickCard} activeOpacity={0.8}>
              <ImageBackground 
                source={require('../assets/icon.png')}
                style={styles.quickImageBg}
                imageStyle={styles.quickImageStyle}
              >
                <View style={styles.quickOverlay}>
                  <MaterialIcons name="home-work" size={28} color="white" style={styles.quickIcon} />
                  <Text style={styles.quickTextOverlay}>Vacation Homes</Text>
                </View>
              </ImageBackground>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickCard} activeOpacity={0.8}>
              <ImageBackground 
                source={require('../assets/icon.png')}
                style={styles.quickImageBg}
                imageStyle={styles.quickImageStyle}
              >
                <View style={styles.quickOverlay}>
                  <MaterialIcons name="beach-access" size={28} color="white" style={styles.quickIcon} />
                  <Text style={styles.quickTextOverlay}>Beach</Text>
                </View>
              </ImageBackground>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickCard} activeOpacity={0.8}>
              <ImageBackground 
                source={require('../assets/icon.png')}
                style={styles.quickImageBg}
                imageStyle={styles.quickImageStyle}
              >
                <View style={styles.quickOverlay}>
                  <MaterialIcons name="landscape" size={28} color="white" style={styles.quickIcon} />
                  <Text style={styles.quickTextOverlay}>Mountains</Text>
                </View>
              </ImageBackground>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
  },
  greeting: {
    fontSize: 14,
    color: '#666',
  },
  userName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1a1a1a',
  },
  profileButton: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 10,
  },
  profileIcon: {
    fontSize: 24,
  },
  profileText: {
    fontSize: 14,
    color: '#666',
  },
  aiCard: {
    backgroundColor: '#0066cc',
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 25,
  },
  aiContent: {
    flex: 1,
  },
  aiTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 0,
  },
  aiTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  aiDescription: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    marginBottom: 15,
  },
  aiButton: {
    backgroundColor: 'white',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  aiButtonText: {
    color: '#0066cc',
    fontWeight: 'bold',
  },
  aiIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  aiIconText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  section: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 20,
    marginBottom: 15,
    color: '#1a1a1a',
  },
  tripCard: {
    backgroundColor: 'white',
    marginHorizontal: 20,
    marginBottom: 10,
    padding: 15,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tripContent: {
    flex: 1,
  },
  tripTitle: {
    fontSize: 16,
    fontWeight: 'bold',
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
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 15,
    justifyContent: 'space-between',
  },
  quickCard: {
    width: '48%',
    backgroundColor: 'white',
    borderRadius: 12,
    marginBottom: 15,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  quickImageBg: {
    width: '100%',
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickImageStyle: {
    borderRadius: 12,
  },
  quickOverlay: {
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  quickIcon: {
    marginBottom: 8,
  },
  quickText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    textAlign: 'center',
  },
  quickTextOverlay: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
});
