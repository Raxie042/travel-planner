import axios from 'axios';

const RAPIDAPI_KEY = process.env.EXPO_PUBLIC_RAPIDAPI_KEY;
const RAPIDAPI_HOST = 'booking-com.p.rapidapi.com';

export interface BookingSearchParams {
  location: string;
  checkin: string;
  checkout: string;
  adults: number;
  children?: number;
  rooms?: number;
}

export const searchHotels = async (params: BookingSearchParams) => {
  try {
    // Note: This requires RapidAPI subscription
    const response = await axios.get(
      `https://${RAPIDAPI_HOST}/v1/hotels/search`,
      {
        params: {
          dest_type: 'city',
          locale: 'en-us',
          checkin_date: params.checkin,
          checkout_date: params.checkout,
          adults_number: params.adults.toString(),
          room_number: (params.rooms || 1).toString(),
          units: 'metric',
          order_by: 'popularity',
          dest_id: await getDestinationId(params.location),
          filter_by_currency: 'USD',
        },
        headers: {
          'X-RapidAPI-Key': RAPIDAPI_KEY,
          'X-RapidAPI-Host': RAPIDAPI_HOST,
        },
      }
    );

    return response.data.result.map((hotel: any) => ({
      id: hotel.hotel_id,
      title: hotel.hotel_name,
      description: hotel.unit_configuration_label,
      location: hotel.city_trans || params.location,
      price_per_night: hotel.min_total_price,
      rating: hotel.review_score,
      review_count: hotel.review_nr,
      amenities: hotel.hotel_include_breakfast ? ['Breakfast included'] : [],
      images: [hotel.main_photo_url],
      match_score: calculateMatchScore(hotel),
      source: 'booking',
      booking_url: hotel.url,
    }));
  } catch (error) {
    console.error('Booking.com API error:', error);
    return [];
  }
};

const getDestinationId = async (location: string): Promise<string> => {
  // This requires a separate API call to get destination ID
  // For now, return a mock ID
  return '12345';
};

const calculateMatchScore = (hotel: any): number => {
  // Simple scoring algorithm
  let score = 70; // Base score
  
  if (hotel.review_score > 8) score += 20;
  if (hotel.review_score > 9) score += 10;
  
  if (hotel.is_genius_deal) score += 5;
  if (hotel.hotel_include_breakfast) score += 5;
  
  return Math.min(score, 100);
};