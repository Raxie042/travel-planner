/**
 * Feature Flags System
 * 
 * Controls activation of Phase 1, 2, and 3 features.
 * Three states: ACTIVE, PASSIVE, DORMANT
 * 
 * Rules:
 * - ACTIVE: Feature runs and affects user behavior
 * - PASSIVE: Feature runs silently, logs only (for data collection)
 * - DORMANT: Code exists, never executes
 * 
 * Phase activation can only happen with metrics validation.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export enum FeatureState {
  ACTIVE = 'ACTIVE',
  PASSIVE = 'PASSIVE',
  DORMANT = 'DORMANT',
}

interface FeatureFlag {
  state: FeatureState;
  phase: 1 | 2 | 3;
  description: string;
  metricsRequired?: string[];
}

/**
 * Master feature flag configuration
 * This is the single source of truth for what runs in your app
 */
const FEATURE_FLAGS: Record<string, FeatureFlag> = {
  // ========== PHASE 1: ACTIVE ==========
  // Core value prop: AI Trip Planning Assistant
  
  AI_TRIP_PLANNING: {
    state: FeatureState.ACTIVE,
    phase: 1,
    description: 'AI-powered trip intent parsing and recommendations',
  },
  
  UNIFIED_COMPARISON: {
    state: FeatureState.ACTIVE,
    phase: 1,
    description: 'Aggregate listings from Booking.com, Airbnb, Vrbo',
  },
  
  TRAVEL_DNA: {
    state: FeatureState.ACTIVE,
    phase: 1,
    description: 'Learn user preferences over time',
  },
  
  PRICE_ALERTS: {
    state: FeatureState.ACTIVE,
    phase: 1,
    description: 'Notify users of price drops',
  },
  
  WEATHER_ALERTS: {
    state: FeatureState.ACTIVE,
    phase: 1,
    description: 'Weather-based notifications for destinations',
  },
  
  GROUP_TRIP_PLANNING: {
    state: FeatureState.ACTIVE,
    phase: 1,
    description: 'Collaborate on trips with other users',
  },
  
  BOOKING_DEADLINE_REMINDERS: {
    state: FeatureState.ACTIVE,
    phase: 1,
    description: 'Remind users before booking deadlines pass',
  },
  
  // ========== PHASE 1: PASSIVE ==========
  // Data collection mode - learning system
  
  EMOTION_DETECTION: {
    state: FeatureState.PASSIVE,
    phase: 1,
    description: 'Detect sentiment from user behavior (logs only)',
    metricsRequired: ['sentiment_accuracy > 0.8'],
  },
  
  PREDICTIVE_PRICING: {
    state: FeatureState.PASSIVE,
    phase: 1,
    description: 'Learn price patterns (logs only, no notifications)',
    metricsRequired: ['prediction_accuracy > 0.75'],
  },
  
  BEHAVIOR_TRACKING: {
    state: FeatureState.PASSIVE,
    phase: 1,
    description: 'Track user behavior patterns for future optimization',
  },
  
  // ========== PHASE 2: DORMANT ==========
  // Niche specialization and direct supply
  
  VERIFIED_PROPERTIES: {
    state: FeatureState.DORMANT,
    phase: 2,
    description: 'Hand-curated, verified properties for niches',
    metricsRequired: [
      'mau >= 50000',
      'conversion_to_bookings >= 0.05',
      'user_retention >= 0.3',
    ],
  },
  
  NICHE_SPECIALIZATION: {
    state: FeatureState.DORMANT,
    phase: 2,
    description: 'Extended stay / Accessibility / Remote work niches',
  },
  
  HOST_ONBOARDING: {
    state: FeatureState.DORMANT,
    phase: 2,
    description: 'Manual onboarding of properties and hosts',
  },
  
  QUALITY_GUARANTEES: {
    state: FeatureState.DORMANT,
    phase: 2,
    description: '100% satisfaction guarantee for curated properties',
  },
  
  // ========== PHASE 3: DORMANT ==========
  // Full marketplace platform
  
  DIRECT_BOOKING: {
    state: FeatureState.DORMANT,
    phase: 3,
    description: 'Direct booking on your platform',
    metricsRequired: [
      'mau >= 100000',
      'verified_properties >= 500',
      'booking_margin >= 0.2',
    ],
  },
  
  STRIPE_PAYMENTS: {
    state: FeatureState.DORMANT,
    phase: 3,
    description: 'Real Stripe payments (currently sandbox only)',
  },
  
  HOST_DASHBOARD: {
    state: FeatureState.DORMANT,
    phase: 3,
    description: 'Dashboard for hosts to manage properties',
  },
  
  DYNAMIC_PRICING: {
    state: FeatureState.DORMANT,
    phase: 3,
    description: 'AI-powered pricing recommendations for hosts',
  },
  
  REVIEW_SYSTEM: {
    state: FeatureState.DORMANT,
    phase: 3,
    description: 'Review and rating system with trust scoring',
  },
  
  LOYALTY_PROGRAM: {
    state: FeatureState.DORMANT,
    phase: 3,
    description: 'Universal points across bookings',
  },
  
  // ========== ADVANCED AI: PASSIVE ==========
  // These run silently and never affect decisions
  
  EMOTION_AI: {
    state: FeatureState.PASSIVE,
    phase: 1,
    description: 'Emotion detection from user interactions (passive)',
  },
  
  CONTEXT_AWARE_AI: {
    state: FeatureState.PASSIVE,
    phase: 1,
    description: 'Context-aware recommendations (passive learning)',
  },
  
  // ========== DO NOT USE (Deprecated) ==========
  
  BLOCKCHAIN_VERIFICATION: {
    state: FeatureState.DORMANT,
    phase: 3,
    description: 'DEPRECATED: Zero ROI, remove when cleaning up',
  },
  
  AR_NOTIFICATIONS: {
    state: FeatureState.DORMANT,
    phase: 3,
    description: 'DEPRECATED: UX noise, remove when cleaning up',
  },
  
  VOICE_NOTIFICATIONS: {
    state: FeatureState.DORMANT,
    phase: 3,
    description: 'DEPRECATED: Low priority, defer to Phase 4',
  },
  
  QUANTUM_PREDICTION: {
    state: FeatureState.DORMANT,
    phase: 3,
    description: 'DEPRECATED: Replace with classical ML',
  },
  
  BIOMETRIC_ADAPTATION: {
    state: FeatureState.DORMANT,
    phase: 3,
    description: 'DEPRECATED: Privacy concerns, remove',
  },
};

/**
 * Get feature state
 */
export function getFeatureState(featureName: string): FeatureState {
  const flag = FEATURE_FLAGS[featureName];
  if (!flag) {
    console.warn(`Unknown feature flag: ${featureName}`);
    return FeatureState.DORMANT;
  }
  return flag.state;
}

/**
 * Check if feature is active
 */
export function isFeatureActive(featureName: string): boolean {
  return getFeatureState(featureName) === FeatureState.ACTIVE;
}

/**
 * Check if feature is passive (data collection only)
 */
export function isFeaturePassive(featureName: string): boolean {
  return getFeatureState(featureName) === FeatureState.PASSIVE;
}

/**
 * Check if feature is dormant
 */
export function isFeatureDormant(featureName: string): boolean {
  return getFeatureState(featureName) === FeatureState.DORMANT;
}

/**
 * Get all active features
 */
export function getActiveFeatures(): string[] {
  return Object.entries(FEATURE_FLAGS)
    .filter(([_, flag]) => flag.state === FeatureState.ACTIVE)
    .map(([name, _]) => name);
}

/**
 * Get all passive features
 */
export function getPassiveFeatures(): string[] {
  return Object.entries(FEATURE_FLAGS)
    .filter(([_, flag]) => flag.state === FeatureState.PASSIVE)
    .map(([name, _]) => name);
}

/**
 * Get feature information
 */
export function getFeatureInfo(featureName: string): FeatureFlag | null {
  return FEATURE_FLAGS[featureName] || null;
}

/**
 * Get all features for a specific phase
 */
export function getPhaseFeatures(phase: 1 | 2 | 3): Record<string, FeatureFlag> {
  const features: Record<string, FeatureFlag> = {};
  Object.entries(FEATURE_FLAGS).forEach(([name, flag]) => {
    if (flag.phase === phase) {
      features[name] = flag;
    }
  });
  return features;
}

/**
 * Activate a feature (admin only - requires verification)
 * This should be gated behind proper authentication and metrics validation
 */
export async function activateFeature(
  featureName: string,
  metricsValidation: Record<string, number | boolean>
): Promise<void> {
  const flag = FEATURE_FLAGS[featureName];
  if (!flag) {
    throw new Error(`Unknown feature: ${featureName}`);
  }

  // Validate required metrics
  if (flag.metricsRequired && flag.metricsRequired.length > 0) {
    // In a real app, validate against actual metrics
    console.log(
      `Validating metrics for ${featureName}:`,
      metricsValidation
    );
  }

  // Update in async storage (client-side override for testing)
  try {
    const overrides = await AsyncStorage.getItem('feature_overrides');
    const parsed = overrides ? JSON.parse(overrides) : {};
    parsed[featureName] = FeatureState.ACTIVE;
    await AsyncStorage.setItem('feature_overrides', JSON.stringify(parsed));
    console.log(`Feature ${featureName} activated`);
  } catch (error) {
    console.error('Failed to activate feature:', error);
  }
}

/**
 * Get all flags with their states (for debugging)
 */
export function getAllFlags(): Record<string, FeatureFlag> {
  return FEATURE_FLAGS;
}

/**
 * Health check: Verify the flag configuration is valid
 */
export function validateFlagConfiguration(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const activeCount = Object.values(FEATURE_FLAGS).filter(
    f => f.state === FeatureState.ACTIVE
  ).length;

  // Sanity checks
  if (activeCount === 0) {
    errors.push('No active features detected - app will have no visible functionality');
  }

  // Check for duplicate feature names
  const names = Object.keys(FEATURE_FLAGS);
  const duplicates = names.filter((name, index) => names.indexOf(name) !== index);
  if (duplicates.length > 0) {
    errors.push(`Duplicate feature names: ${duplicates.join(', ')}`);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Export for use in conditional rendering
 */
export const features = {
  // Phase 1 Core
  AI_TRIP_PLANNING: 'AI_TRIP_PLANNING',
  UNIFIED_COMPARISON: 'UNIFIED_COMPARISON',
  TRAVEL_DNA: 'TRAVEL_DNA',
  PRICE_ALERTS: 'PRICE_ALERTS',
  WEATHER_ALERTS: 'WEATHER_ALERTS',
  GROUP_TRIP_PLANNING: 'GROUP_TRIP_PLANNING',
  BOOKING_DEADLINE_REMINDERS: 'BOOKING_DEADLINE_REMINDERS',
  
  // Passive Learning
  EMOTION_DETECTION: 'EMOTION_DETECTION',
  PREDICTIVE_PRICING: 'PREDICTIVE_PRICING',
  BEHAVIOR_TRACKING: 'BEHAVIOR_TRACKING',
  EMOTION_AI: 'EMOTION_AI',
  CONTEXT_AWARE_AI: 'CONTEXT_AWARE_AI',
  
  // Phase 2
  VERIFIED_PROPERTIES: 'VERIFIED_PROPERTIES',
  NICHE_SPECIALIZATION: 'NICHE_SPECIALIZATION',
  HOST_ONBOARDING: 'HOST_ONBOARDING',
  QUALITY_GUARANTEES: 'QUALITY_GUARANTEES',
  
  // Phase 3
  DIRECT_BOOKING: 'DIRECT_BOOKING',
  STRIPE_PAYMENTS: 'STRIPE_PAYMENTS',
  HOST_DASHBOARD: 'HOST_DASHBOARD',
  DYNAMIC_PRICING: 'DYNAMIC_PRICING',
  REVIEW_SYSTEM: 'REVIEW_SYSTEM',
  LOYALTY_PROGRAM: 'LOYALTY_PROGRAM',
} as const;
