import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { analyzeTripRequest, generatePropertyRecommendations, TripAnalysis } from '../services/aiService';
import { AuthService } from '../services/authService';

export default function TripPlanningScreen({ navigation }: any) {
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [destination, setDestination] = useState('');
  const [travelers, setTravelers] = useState('2');
  const [budget, setBudget] = useState('');

  const handlePlanTrip = async () => {
    if (!description.trim()) {
      Alert.alert('Error', 'Please describe your dream trip');
      return;
    }

    setLoading(true);
    try {
      const user = await AuthService.getUser();
      if (!user) throw new Error('Please sign in first');

      Alert.alert('AI Thinking', 'Analyzing your trip request...');
      let analysis: TripAnalysis;
      try {
        analysis = await analyzeTripRequest(description);
      } catch (aiError: any) {
        console.error('AI Analysis Error:', aiError);
        analysis = {
          destination: destination || 'Unknown',
          tripType: 'solo',
          duration: 5,
          travelers: parseInt(travelers) || 2,
          budget: { min: 100, max: parseInt(budget) || 200, currency: 'USD' },
          mustHave: [],
          preferred: [],
          style: 'moderate',
        } as TripAnalysis;
        Alert.alert('AI unavailable', 'Using basic trip template. Check your OpenAI API quota.');
      }

      Alert.alert('AI Working', 'Finding perfect stays for you...');
      let recommendations = [];
      try {
        recommendations = await generatePropertyRecommendations(analysis, 8);
      } catch (recError: any) {
        console.error('AI Recommendations Error:', recError);
        recommendations = [
          {
            id: '1',
            title: 'Luxury Hotel',
            location: analysis.destination,
            price_per_night: parseInt(budget) || 200,
            rating: 4.5,
            description: 'Beautiful accommodation in ' + analysis.destination,
            amenities: ['WiFi', 'Pool', 'Restaurant'],
            image: 'https://via.placeholder.com/300x200',
          },
        ];
        Alert.alert('Recommendations limited', 'Showing sample results. Check your OpenAI quota.');
      }

      const trip: any = {
        id: Date.now().toString(),
        user_id: user.id,
        title: `Trip to ${analysis.destination}`,
        description,
        destination: analysis.destination,
        travelers: parseInt(travelers) || analysis.travelers,
        budget: parseInt(budget) || analysis.budget.max,
        preferences: analysis,
        ai_analysis: analysis,
        status: 'analyzed',
      };

      navigation.navigate('Recommendations', {
        tripId: trip?.id,
        analysis,
        recommendations,
      });
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Something went wrong');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.hero}>
        <View style={styles.heroTopRow}>
          <View style={styles.luxuryBadge}>
            <Text style={styles.luxuryBadgeText}>LUXE AI</Text>
          </View>
          <Ionicons name="sparkles" size={18} color="#C9A96A" />
        </View>
        <View style={styles.titleRow}>
          <MaterialIcons name="auto-awesome" size={26} color="#C9A96A" />
          <Text style={styles.title}>AI Trip Planner</Text>
        </View>
        <Text style={styles.subtitle}>
          Concierge-level trip design with curated stays, refined experiences, and elegant detail.
        </Text>
        <View style={styles.trustRow}>
          <View style={styles.trustPill}>
            <Ionicons name="shield-checkmark" size={14} color="#0F1115" />
            <Text style={styles.trustText}>Verified picks</Text>
          </View>
          <View style={styles.trustPill}>
            <Ionicons name="time" size={14} color="#0F1115" />
            <Text style={styles.trustText}>Instant curation</Text>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Tell us about your trip</Text>
        <Text style={styles.cardHint}>Be specific for better recommendations</Text>

        <TextInput
          style={styles.textArea}
          placeholder="E.g., 'Romantic weekend in Paris, luxury hotel with Eiffel Tower view, walking distance to cafes, budget $300/night'"
          value={description}
          onChangeText={setDescription}
          multiline={true}
          numberOfLines={6}
          textAlignVertical="top"
        />
      </View>

      <View style={styles.row}>
        <View style={[styles.card, styles.halfCard, styles.destinationCard]}>
          <Text style={styles.cardTitle}>Destination</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Paris, Tokyo"
            value={destination}
            onChangeText={setDestination}
          />
        </View>

        <View style={[styles.card, styles.halfCard, styles.travelersCard]}>
          <Text style={styles.cardTitle}>Travelers</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., 2"
            value={travelers}
            onChangeText={setTravelers}
            keyboardType="number-pad"
          />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Budget per night ($)</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g., 150"
          value={budget}
          onChangeText={setBudget}
          keyboardType="number-pad"
        />
      </View>

      <TouchableOpacity
        style={[styles.generateButton, loading && styles.buttonDisabled]}
        onPress={handlePlanTrip}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="white" />
        ) : (
          <View style={styles.generateButtonContent}>
            <Ionicons name="rocket-outline" size={18} color="white" />
            <Text style={styles.generateButtonText}>Generate AI Recommendations</Text>
          </View>
        )}
      </TouchableOpacity>

      <View style={styles.footer}>
        <Text style={styles.footerTitle}>Your luxury workflow</Text>
        <View style={styles.feature}>
          <MaterialIcons name="smart-toy" size={20} color="#C9A96A" style={styles.featureIcon} />
          <View>
            <Text style={styles.featureTitle}>AI Analysis</Text>
            <Text style={styles.featureText}>We analyze your preferences and needs</Text>
          </View>
        </View>
        <View style={styles.feature}>
          <Ionicons name="search" size={18} color="#C9A96A" style={styles.featureIcon} />
          <View>
            <Text style={styles.featureTitle}>Smart Search</Text>
            <Text style={styles.featureText}>Search across Airbnb, Booking.com, Vrbo</Text>
          </View>
        </View>
        <View style={styles.feature}>
          <Ionicons name="star" size={18} color="#C9A96A" style={styles.featureIcon} />
          <View>
            <Text style={styles.featureTitle}>Match Scoring</Text>
            <Text style={styles.featureText}>Ranked by how well they fit your needs</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F2ED',
  },
  hero: {
    backgroundColor: '#0F1115',
    paddingTop: 28,
    paddingHorizontal: 24,
    paddingBottom: 26,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    marginBottom: 18,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  luxuryBadge: {
    backgroundColor: '#1B1E24',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#2E323A',
  },
  luxuryBadgeText: {
    color: '#C9A96A',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 30,
    fontWeight: '700',
    color: '#F8F5F0',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 15,
    color: '#CFC7BC',
    lineHeight: 22,
    marginTop: 6,
  },
  trustRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  trustPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#C9A96A',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  trustText: {
    color: '#0F1115',
    fontSize: 12,
    fontWeight: '600',
  },
  card: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginBottom: 15,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EFE6D8',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1B1E24',
    marginBottom: 4,
  },
  cardHint: {
    fontSize: 14,
    color: '#8C8177',
    marginBottom: 12,
  },
  textArea: {
    borderWidth: 1,
    borderColor: '#E8DFD2',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    minHeight: 140,
    textAlignVertical: 'top',
    backgroundColor: '#FBF9F5',
    color: '#1B1E24',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E8DFD2',
    borderRadius: 12,
    padding: 15,
    fontSize: 16,
    backgroundColor: '#FBF9F5',
    color: '#1B1E24',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: 20,
    marginBottom: 15,
    gap: 12,
  },
  halfCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EFE6D8',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  destinationCard: {
    flex: 1.3,
  },
  travelersCard: {
    flex: 1.2,
  },
  generateButton: {
    backgroundColor: '#0F1115',
    marginHorizontal: 20,
    marginVertical: 25,
    paddingVertical: 18,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2A2E35',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 4,
  },
  generateButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  buttonDisabled: {
    backgroundColor: '#2A2E35',
  },
  generateButtonText: {
    color: '#F8F5F0',
    fontSize: 18,
    fontWeight: 'bold',
  },
  footer: {
    backgroundColor: '#FFFFFF',
    marginTop: 10,
    marginHorizontal: 20,
    marginBottom: 40,
    padding: 25,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EFE6D8',
  },
  footerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#1B1E24',
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  featureIcon: {
    marginRight: 15,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1B1E24',
    marginBottom: 2,
  },
  featureText: {
    fontSize: 14,
    color: '#6E645B',
  },
});
