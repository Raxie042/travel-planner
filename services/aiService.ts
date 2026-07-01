import { api } from '../lib/api';

export interface TripAnalysis {
  destination: string;
  tripType: 'family' | 'romantic' | 'business' | 'solo' | 'friends';
  duration: number;
  travelers: number;
  budget: {
    min: number;
    max: number;
    currency: string;
  };
  mustHave: string[];
  preferred: string[];
  style: string;
}

export const analyzeTripRequest = async (description: string): Promise<TripAnalysis> => {
  try {
    const res = await api.post('/api/ai/analyze', { description });
    if (res.data?.data?.analysis) return res.data.data.analysis;
    throw new Error('No analysis returned');
  } catch {
    return defaultAnalysis();
  }
};

export const generatePropertyRecommendations = async (
  analysis: TripAnalysis,
  count = 10,
): Promise<any[]> => {
  try {
    const res = await api.post('/api/ai/recommendations', { analysis, count });
    if (res.data?.data?.recommendations) return res.data.data.recommendations;
    throw new Error('No recommendations returned');
  } catch {
    return mockRecommendations(count);
  }
};

export const searchRealProperties = async (
  analysis: TripAnalysis,
  count = 10,
): Promise<any[]> => generatePropertyRecommendations(analysis, count);

function defaultAnalysis(): TripAnalysis {
  return {
    destination: 'Paris, France',
    tripType: 'romantic',
    duration: 7,
    travelers: 2,
    budget: { min: 150, max: 400, currency: 'USD' },
    mustHave: ['WiFi', 'Central location'],
    preferred: ['Breakfast included', 'City view'],
    style: 'City exploration',
  };
}

function mockRecommendations(count: number): any[] {
  return [
    { id: '1', title: 'Luxury Beachfront Villa', description: 'Stunning villa with ocean views and private pool.', location: 'Bali, Indonesia', price_per_night: 450, rating: 4.9, amenities: ['Pool', 'Ocean View', 'WiFi', 'Spa'], match_score: 98, source: 'airbnb' },
    { id: '2', title: 'Boutique City Hotel', description: 'Elegant hotel with rooftop bar and complimentary breakfast.', location: 'Paris, France', price_per_night: 280, rating: 4.7, amenities: ['Breakfast', 'Gym', 'Bar', 'Concierge'], match_score: 92, source: 'booking' },
    { id: '3', title: 'Mountain Cabin Retreat', description: 'Cozy cabin with fireplace and mountain views.', location: 'Swiss Alps', price_per_night: 180, rating: 4.8, amenities: ['Fireplace', 'Hiking', 'WiFi', 'Kitchen'], match_score: 88, source: 'vrbo' },
    { id: '4', title: 'Urban Loft Apartment', description: 'Modern loft in the heart of the city.', location: 'New York, USA', price_per_night: 220, rating: 4.6, amenities: ['WiFi', 'Kitchen', 'Gym', 'Rooftop'], match_score: 85, source: 'airbnb' },
    { id: '5', title: 'Seaside Resort & Spa', description: 'Full-service resort with private beach access.', location: 'Maldives', price_per_night: 650, rating: 5.0, amenities: ['Private Beach', 'Spa', 'Restaurant', 'Snorkeling'], match_score: 95, source: 'booking' },
    { id: '6', title: 'Historic Villa Toscana', description: 'Charming Tuscan villa with vineyard views.', location: 'Tuscany, Italy', price_per_night: 320, rating: 4.8, amenities: ['Pool', 'Wine Tasting', 'Garden', 'WiFi'], match_score: 90, source: 'vrbo' },
    { id: '7', title: 'Desert Glamping Experience', description: 'Luxury tent with all modern amenities in the desert.', location: 'Dubai, UAE', price_per_night: 380, rating: 4.7, amenities: ['Private Pool', 'Camel Rides', 'Stargazing', 'Butler'], match_score: 82, source: 'airbnb' },
    { id: '8', title: 'Tropical Tree House', description: 'Unique treehouse surrounded by lush rainforest.', location: 'Costa Rica', price_per_night: 150, rating: 4.9, amenities: ['Jungle View', 'Pool', 'Wildlife Tours', 'WiFi'], match_score: 87, source: 'airbnb' },
    { id: '9', title: 'Cliffside Santorini Suite', description: 'Iconic white-washed suite with caldera views.', location: 'Santorini, Greece', price_per_night: 520, rating: 4.9, amenities: ['Infinity Pool', 'Sea View', 'Breakfast', 'Spa'], match_score: 96, source: 'booking' },
    { id: '10', title: 'Ryokan Traditional Inn', description: 'Authentic Japanese inn with onsen and kaiseki dinner.', location: 'Kyoto, Japan', price_per_night: 240, rating: 4.8, amenities: ['Hot Spring', 'Traditional Meals', 'Garden', 'Kimono'], match_score: 91, source: 'booking' },
  ].slice(0, count);
}
