/**
 * AI Authority Model
 * 
 * CRITICAL RULE: One user action → ONE authoritative AI decision
 * All other AIs are PASSIVE observers and never hijack the flow.
 * 
 * This architecture ensures:
 * - No race conditions between AIs
 * - No conflicting recommendations
 * - Clear audit trail of who decided what
 * - Easy rollback if one AI misbehaves
 */

import { eventBus, emitEvent } from './eventBus';
import {
  IntentParsedEvent,
  PreferencesMergedEvent,
  RecommendationGeneratedEvent,
  TravelDNAUpdatedEvent,
  EventSource,
} from './events';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { isFeaturePassive, isFeatureActive } from '../lib/featureFlags';

const OPENAI_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY;
const INVALID_KEY = !OPENAI_KEY || OPENAI_KEY.includes('sk-your-');
let openai: any = null;

try {
  if (!INVALID_KEY) {
    const OpenAI = require('openai').default || require('openai');
    openai = new OpenAI({
      apiKey: OPENAI_KEY,
      dangerouslyAllowBrowser: true,
    });
  } else {
    console.warn('OpenAI API key missing or placeholder; AI services will use fallbacks.');
  }
} catch (err) {
  console.warn('OpenAI initialization failed:', err);
}

// ============================================================================
// AI ROLE 1: INTENT PARSER (AUTHORITY)
// Extracts structured intent from raw user input
// ============================================================================

export interface ParsedIntent {
  location?: string;
  trip_type?: 'family' | 'romantic' | 'business' | 'solo' | 'friends' | 'adventure';
  duration?: number;
  travelers?: number;
  budget_per_night?: number;
  kids_count?: number;
  special_requirements?: string[];
  amenities?: string[];
  style?: string;
  raw_input: string;
}

/**
 * AUTHORITY AI: Intent Parser
 * Job: Extract structured intent from user text
 * Rule: This is the ONLY AI that runs on trip request
 */
export const parseIntent = async (
  tripRequestId: string,
  userId: string,
  rawText: string
): Promise<ParsedIntent> => {
  const startTime = Date.now();

  try {
    if (!openai) {
      throw new Error('OpenAI not configured');
    }

    const completion = await openai.chat.completions.create({
      model: 'gpt-4-turbo',
      messages: [
        {
          role: 'system',
          content: `You are a travel intent extraction AI. Your ONLY job is to parse user intent.
        Extract: location, trip_type, duration, travelers, budget_per_night, kids_count, special_requirements, amenities, style.
        Return valid JSON. Be conservative—only include fields you're confident about.`,
        },
        {
          role: 'user',
          content: rawText,
        },
      ],
      temperature: 0.2, // Low temperature = focused extraction
    });

    const content = completion.choices[0].message.content;
    if (!content) throw new Error('No response');

    const parsed = JSON.parse(content);
    const intent: ParsedIntent = {
      ...parsed,
      raw_input: rawText,
    };

    // Emit intent.parsed event
    const event: IntentParsedEvent = {
      type: 'ai.intent_parsed',
      trip_request_id: tripRequestId,
      user_id: userId,
      intent,
      confidence: 0.85, // You'd calculate this based on parsed fields
      ai_version: 'intent-parser-v1',
      processed_at: new Date().toISOString(),
    };

    await emitEvent(event, EventSource.AI);
    console.log(`[Intent Parser] Processed in ${Date.now() - startTime}ms`);

    return intent;
  } catch (error) {
    console.error('[Intent Parser] Error:', error);
    // Return minimal intent on failure
    return {
      raw_input: rawText,
      style: 'standard_trip',
    };
  }
};

// ============================================================================
// AI ROLE 2: PREFERENCE MERGER (AUTHORITY)
// Combines parsed intent with user's Travel DNA
// ============================================================================

export interface MergedPreferences {
  location?: string;
  budget_per_night?: number;
  trip_type?: string;
  style?: string;
  amenities?: string[];
  dna_confidence: number;
  merged_at: string;
}

/**
 * AUTHORITY AI: Preference Merger
 * Job: Combine current intent with user's historical preferences
 * Rule: This decides the final preference set for recommendations
 */
export const mergePreferences = async (
  tripRequestId: string,
  userId: string,
  parsedIntent: ParsedIntent,
  travelDNA?: Record<string, any>
): Promise<MergedPreferences> => {
  try {
    if (!openai) {
      throw new Error('OpenAI not configured');
    }

    const dnaContext = travelDNA
      ? `User's historical preferences: ${JSON.stringify(travelDNA)}`
      : 'No historical data yet.';

    const completion = await openai.chat.completions.create({
      model: 'gpt-4-turbo',
      messages: [
        {
          role: 'system',
          content: `You are a preference merging AI. Combine current trip intent with user's travel history.
        If current intent conflicts with history, flag it but preserve both.
        Return merged preferences JSON.`,
        },
        {
          role: 'user',
          content: `Current intent: ${JSON.stringify(parsedIntent)}\n${dnaContext}`,
        },
      ],
      temperature: 0.3,
    });

    const content = completion.choices[0].message.content;
    if (!content) throw new Error('No response');

    const merged = JSON.parse(content);

    // Emit preferences.merged event
    const event: PreferencesMergedEvent = {
      type: 'ai.preferences_merged',
      trip_request_id: tripRequestId,
      user_id: userId,
      merged_preferences: merged,
      travel_dna_confidence: travelDNA ? 0.7 : 0,
      processed_at: new Date().toISOString(),
    };

    await emitEvent(event, EventSource.AI);

    return {
      ...merged,
      dna_confidence: travelDNA ? 0.7 : 0,
      merged_at: new Date().toISOString(),
    };
  } catch (error) {
    console.error('[Preference Merger] Error:', error);
    return {
      ...parsedIntent,
      dna_confidence: 0,
      merged_at: new Date().toISOString(),
    };
  }
};

// ============================================================================
// AI ROLE 3: RECOMMENDATION ENGINE (AUTHORITY)
// The final decision maker: ranks and returns recommendations
// ============================================================================

export interface Candidate {
  id: string;
  name: string;
  price: number;
  rating: number;
  match_score: number;
  amenities: string[];
  source: string;
}

export interface RecommendationResult {
  trip_request_id: string;
  candidates: Candidate[];
  top_pick: Candidate;
  explanation: string;
  ai_version: string;
}

/**
 * AUTHORITY AI: Recommendation Engine
 * Job: Return the best candidates based on merged preferences
 * Rule: This is the ONLY AI that decides what user sees
 */
export const generateRecommendations = async (
  tripRequestId: string,
  userId: string,
  preferences: MergedPreferences,
  count: number = 10
): Promise<RecommendationResult> => {
  const startTime = Date.now();

  try {
    if (!openai) {
      throw new Error('OpenAI not configured');
    }

    const prompt = `As a travel recommendation engine, suggest ${count} accommodations matching:
    Location: ${preferences.location || 'Any'}
    Budget: $${preferences.budget_per_night || 'flexible'}/night
    Type: ${preferences.trip_type || 'any'}
    Amenities: ${preferences.amenities?.join(', ') || 'standard'}
    Style: ${preferences.style || 'comfortable'}
    
    Return JSON array: [{id, name, price, rating, match_score (0-100), amenities[], source}]
    Rank by match_score descending.`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.5,
    });

    const content = completion.choices[0].message.content;
    if (!content) throw new Error('No response');

    const candidates = JSON.parse(content);

    // Sort by match score
    candidates.sort(
      (a: Candidate, b: Candidate) => b.match_score - a.match_score
    );

    const result: RecommendationResult = {
      trip_request_id: tripRequestId,
      candidates: candidates.slice(0, count),
      top_pick: candidates[0],
      explanation: `Selected based on ${preferences.style} preference and $${preferences.budget_per_night}/night budget.`,
      ai_version: 'recommendation-engine-v1',
    };

    // Emit recommendation.generated event
    const event: RecommendationGeneratedEvent = {
      type: 'recommendation.generated',
      trip_request_id: tripRequestId,
      user_id: userId,
      recommendation_id: `rec_${Date.now()}`,
      candidate_count: candidates.length,
      top_candidate: {
        id: result.top_pick.id,
        name: result.top_pick.name,
        price: result.top_pick.price,
        match_score: result.top_pick.match_score,
      },
      ai_version: 'recommendation-engine-v1',
      generated_at: new Date().toISOString(),
    };

    await emitEvent(event, EventSource.AI);
    console.log(
      `[Recommendation Engine] Generated ${candidates.length} candidates in ${Date.now() - startTime}ms`
    );

    return result;
  } catch (error) {
    console.error('[Recommendation Engine] Error:', error);
    return {
      trip_request_id: tripRequestId,
      candidates: [],
      top_pick: {
        id: 'mock_1',
        name: 'Luxury Beachfront Villa',
        price: 250,
        rating: 4.8,
        match_score: 85,
        amenities: ['Pool', 'WiFi', 'Kitchen'],
        source: 'mock',
      },
      explanation: 'Fallback recommendation due to AI error',
      ai_version: 'recommendation-engine-v1',
    };
  }
};

// ============================================================================
// PASSIVE AI OBSERVERS (Run silently, never affect decisions)
// ============================================================================

/**
 * PASSIVE AI: Travel DNA Updater
 * Job: Learn user preferences silently
 * Rule: Only logs, never modifies recommendations
 */
export const updateTravelDNA = async (
  userId: string,
  userAction: Record<string, any>
): Promise<void> => {
  if (!isFeatureActive('TRAVEL_DNA')) {
    return;
  }

  try {
    if (!openai) return;

    // This runs SILENTLY - no UI impact
    const prompt = `Extract preference signals from user action: ${JSON.stringify(userAction)}
    Return JSON with inferred preferences.`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.4,
    });

    const content = completion.choices[0].message.content;
    if (content) {
      const preferences = JSON.parse(content);

      // Emit event for passive logging
      const event: TravelDNAUpdatedEvent = {
        type: 'travel_dna.updated',
        user_id: userId,
        new_preferences: preferences,
        confidence_score: 0.6,
        interaction_count: 1,
        updated_at: new Date().toISOString(),
      };

      await emitEvent(event, EventSource.AI);
    }
  } catch (error) {
    // SILENTLY FAIL - never block user experience
    console.warn('[Travel DNA] Passive update failed (safe):', error);
  }
};

/**
 * PASSIVE AI: Predictive Pricing Observer
 * Job: Learn pricing patterns silently
 * Rule: Logs predictions but never shows to user until activated
 */
export const observePricePatterns = async (
  listingId: string,
  historicalPrices: number[]
): Promise<void> => {
  if (!isFeaturePassive('PREDICTIVE_PRICING')) {
    return;
  }

  try {
    if (!openai) return;

    // This runs SILENTLY - no user sees this
    const prompt = `Analyze price trend: ${historicalPrices.join(', ')}.
    Predict next week's price. Return JSON with: predicted_price, confidence.`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
    });

    const content = completion.choices[0].message.content;
    if (content) {
      const prediction = JSON.parse(content);

      // Log silently - never notify
      console.log(`[Predictive Pricing] ${listingId}: ${prediction.predicted_price}`);

      // Store for later activation
      await AsyncStorage.setItem(
        `price_prediction_${listingId}`,
        JSON.stringify({
          prediction,
          timestamp: Date.now(),
        })
      );
    }
  } catch (error) {
    // SILENTLY FAIL
    console.warn('[Predictive Pricing] Observer failed (safe)');
  }
};

/**
 * PASSIVE AI: Emotion Detection Observer
 * Job: Detect user sentiment from interactions
 * Rule: Logs only, never affects UX
 */
export const observeUserEmotion = async (
  userId: string,
  userContext: Record<string, any>
): Promise<void> => {
  if (!isFeaturePassive('EMOTION_DETECTION')) {
    return;
  }

  try {
    if (!openai) return;

    const prompt = `Detect user emotion/satisfaction from context: ${JSON.stringify(userContext)}
    Return: {emotion: 'positive'|'neutral'|'negative', confidence: 0-1}`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
    });

    const content = completion.choices[0].message.content;
    if (content) {
      const emotion = JSON.parse(content);

      // Log silently
      console.log(`[Emotion Detection] ${userId}: ${emotion.emotion}`);

      // Store for analytics
      await AsyncStorage.setItem(
        `emotion_${userId}_${Date.now()}`,
        JSON.stringify(emotion)
      );
    }
  } catch (error) {
    console.warn('[Emotion Detection] Observer failed (safe)');
  }
};

/**
 * FULL PIPELINE: From request → decision
 * This is the main flow that uses all three AUTHORITY AIs
 */
export const processTripRequest = async (
  tripRequestId: string,
  userId: string,
  rawText: string,
  travelDNA?: Record<string, any>
): Promise<RecommendationResult> => {
  try {
    // Step 1: AUTHORITY - Parse Intent
    const intent = await parseIntent(tripRequestId, userId, rawText);

    // Step 2: AUTHORITY - Merge Preferences
    const preferences = await mergePreferences(
      tripRequestId,
      userId,
      intent,
      travelDNA
    );

    // Step 3: AUTHORITY - Generate Recommendations
    const recommendations = await generateRecommendations(
      tripRequestId,
      userId,
      preferences,
      10
    );

    // Step 4: PASSIVE - Learn from this interaction
    // (These happen in background, never block)
    updateTravelDNA(userId, { intent, preferences });
    observeUserEmotion(userId, { action: 'trip_request', intent });

    return recommendations;
  } catch (error) {
    console.error('[Trip Processing Pipeline] Error:', error);
    throw error;
  }
};
