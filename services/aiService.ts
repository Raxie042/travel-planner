let openai: any = null;
const OPENAI_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY;
const INVALID_KEY = !OPENAI_KEY || OPENAI_KEY.includes('sk-your-');
if (!INVALID_KEY) {
  try {
    // Dynamically require to avoid bundler/runtime issues when key is missing
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const OpenAI = require('openai').default || require('openai');
    openai = new OpenAI({ apiKey: OPENAI_KEY, dangerouslyAllowBrowser: true });
  } catch (err) {
    console.warn('OpenAI client could not be initialized:', err);
    openai = null;
  }
} else {
  console.warn('OpenAI API key missing or placeholder; AI features disabled on device.');
}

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
    if (!openai) {
      throw new Error('OpenAI client not configured');
    }

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: `You are a travel expert AI. Extract trip details from user descriptions.
          Return JSON with: destination, tripType (family/romantic/business/solo/friends), 
          duration (nights), travelers (number), budget (min,max,currency), mustHave (array), 
          preferred (array), style (string).`
        },
        {
          role: 'user',
          content: description
        }
      ],
      temperature: 0.3,
    });

    const content = completion.choices[0].message.content;
    if (!content) throw new Error('No response from AI');
    
    const parsed = JSON.parse(content);
    return parsed;
  } catch (error: any) {
    if (error?.status === 429 || error?.response?.status === 429) {
      console.warn('OpenAI quota exceeded. Falling back to mock analysis.');
    } else {
      console.error('AI Analysis Error:', error);
    }
    // Return mock data if AI fails
    return {
      destination: 'Paris, France',
      tripType: 'romantic',
      duration: 7,
      travelers: 2,
      budget: { min: 200, max: 400, currency: 'USD' },
      mustHave: ['WiFi', 'Central location', 'Comfortable bed'],
      preferred: ['Breakfast included', 'City view', 'Bathtub'],
      style: 'Luxury urban getaway'
    };
  }
};

export const generatePropertyRecommendations = async (
  analysis: TripAnalysis,
  count: number = 10
): Promise<any[]> => {
  try {
    if (!openai) {
      throw new Error('OpenAI client not configured');
    }

    const prompt = `As a travel expert, suggest ${count} accommodation options for:
    Destination: ${analysis.destination}
    Trip type: ${analysis.tripType}
    Travelers: ${analysis.travelers}
    Budget: $${analysis.budget.min}-$${analysis.budget.max}/night
    Must have: ${analysis.mustHave.join(', ')}
    Style: ${analysis.style}

    Return JSON array of properties with: id, title, description, location, price, rating, 
    amenities (array), image (URL), matchScore (0-100), source (airbnb/booking/vrbo/hotel).`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.5,
    });

    const content = completion.choices[0].message.content;
    if (!content) throw new Error('No response from AI');
    
    return JSON.parse(content);
  } catch (error: any) {
    if (error?.status === 429 || error?.response?.status === 429) {
      console.warn('OpenAI quota exceeded. Falling back to mock recommendations.');
    } else {
      console.error('AI Recommendations Error:', error);
    }
    return generateMockRecommendations(count);
  }
};

export const searchRealProperties = async (
  analysis: TripAnalysis,
  count: number = 10
): Promise<any[]> => {
  try {
    // For now, use AI-generated mock recommendations
    return generateMockRecommendations(count);
  } catch (error) {
    console.error('Recommendation generation failed:', error);
    return generateMockRecommendations(count);
  }
};

function generateMockRecommendations(count: number): any[] {
  const mockProperties = [
    {
      id: '1',
      title: 'Luxury Beachfront Villa with Private Pool',
      description: 'Stunning 4-bedroom villa with ocean views, private infinity pool, and daily maid service.',
      location: 'Bali, Indonesia',
      price: 450,
      rating: 4.9,
      amenities: ['Pool', 'Ocean View', 'Private Chef', 'Spa', 'WiFi'],
      image: 'https://images.unsplash.com/photo-1613977257363-707ba9348227',
      matchScore: 98,
      source: 'airbnb'
    },
    {
      id: '2',
      title: 'Boutique Hotel in City Center',
      description: 'Elegant hotel with rooftop bar, fitness center, and complimentary breakfast.',
      location: 'Paris, France',
      price: 280,
      rating: 4.7,
      amenities: ['Breakfast', 'Gym', 'Spa', 'Bar', 'Concierge'],
      image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945',
      matchScore: 92,
      source: 'booking'
    },
    // Add more mock properties...
  ];
  
  return mockProperties.slice(0, count);
}