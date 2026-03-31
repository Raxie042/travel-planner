/**
 * INTEGRATION GUIDE
 * 
 * How to wire all the phase-safe systems together in your app
 * Follow these patterns for every new feature
 */

import { eventBus, emitEvent } from './eventBus';
import { isFeatureActive, isFeaturePassive } from '../lib/featureFlags';
import {
  processTripRequest,
  updateTravelDNA,
  observePricePatterns,
} from './aiAuthorityModel';
import PaymentService from './paymentServicePhase3';
import {
  TripRequestedEvent,
  RecommendationGeneratedEvent,
  EventSource,
} from './events';

/**
 * ============================================================================
 * SECTION 1: APP INITIALIZATION
 * ============================================================================
 * 
 * Wire up all systems during app startup
 */

export async function initializeApp() {
  console.log('🚀 Initializing Travel Planner...');

  // 1. Initialize event bus
  await initializeEventBus();

  // 2. Set up feature flag validation
  validateFeatureFlags();

  // 3. Register all event subscribers
  registerEventSubscribers();

  // 4. Validate payment configuration
  const paymentConfig = PaymentService.validateConfiguration();
  console.log('💳 Payment config:', paymentConfig);

  // 5. Restore event logs from previous session
  await eventBus.restoreLogs();

  console.log('✅ App initialized successfully');
}

/**
 * Initialize the event bus
 */
async function initializeEventBus() {
  console.log('📡 Setting up event bus...');

  // Subscribe to all events for logging (debug only)
  if (process.env.NODE_ENV === 'development') {
    eventBus.subscribe('*', (event) => {
      console.log(`[EVENT] ${event.type}`, event);
    });
  }
}

/**
 * Validate feature flag configuration
 */
function validateFeatureFlags() {
  console.log('🚩 Validating feature flags...');

  const { valid, errors } = require('../lib/featureFlags').validateFlagConfiguration();

  if (!valid) {
    console.error('❌ Feature flag errors:', errors);
    errors.forEach((err: string) => console.error(err));
  } else {
    console.log('✅ Feature flags valid');
  }
}

/**
 * Register event subscribers
 * This is where features "listen" for events
 */
function registerEventSubscribers() {
  console.log('👂 Registering event subscribers...');

  // Phase 1: Trip Request → AI Processing
  eventBus.subscribe('trip.requested', async (event) => {
    const tripEvent = event as TripRequestedEvent;

    if (!isFeatureActive('AI_TRIP_PLANNING')) {
      return;
    }

    console.log('🤖 Processing trip request:', tripEvent.trip_request_id);
    // AI will emit further events
  });

  // Phase 1: Recommendation Generated → Notify User
  eventBus.subscribe('recommendation.generated', async (event) => {
    const recEvent = event as RecommendationGeneratedEvent;

    if (!isFeatureActive('UNIFIED_COMPARISON')) {
      return;
    }

    console.log('📊 Showing recommendations to user');
    // Update UI with recommendations
  });

  // Phase 1: Price Changed → Alert User
  eventBus.subscribe('price.changed', async (event) => {
    if (!isFeatureActive('PRICE_ALERTS')) {
      return;
    }

    console.log('💰 Price alert:', event);
    // Send notification
  });

  // Phase 1 (Passive): Learn Travel DNA
  eventBus.subscribe('trip.requested', async (event) => {
    const tripEvent = event as TripRequestedEvent;

    if (!isFeaturePassive('TRAVEL_DNA')) {
      return;
    }

    // Learn silently
    await updateTravelDNA(tripEvent.user_id, {
      action: 'trip_requested',
      intent_text: tripEvent.raw_text,
    });
  });

  // Phase 3: Payment Succeeded → Confirm Booking
  eventBus.subscribe('payment.succeeded', async (event) => {
    if (!isFeatureActive('DIRECT_BOOKING')) {
      return;
    }

    console.log('✅ Payment succeeded, updating booking status');
    // Update booking to confirmed
  });

  console.log('✅ Event subscribers registered');
}

/**
 * ============================================================================
 * SECTION 2: USER ACTIONS (TRIP REQUEST EXAMPLE)
 * ============================================================================
 * 
 * Example: User submits a trip request
 */

export async function handleTripRequest(
  userId: string,
  rawText: string
): Promise<void> {
  console.log('📝 User submitted trip request:', userId);

  // Check feature flag
  if (!isFeatureActive('AI_TRIP_PLANNING')) {
    console.warn('AI_TRIP_PLANNING is not active');
    return;
  }

  // Step 1: Create trip request record
  const tripRequestId = `trip_req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  // Step 2: Emit event (don't call functions directly)
  const event: TripRequestedEvent = {
    type: 'trip.requested',
    trip_request_id: tripRequestId,
    user_id: userId,
    raw_text: rawText,
    created_at: new Date().toISOString(),
  };

  await emitEvent(event, EventSource.USER);

  // Event bus will trigger:
  // - AI Intent Parser
  // - Travel DNA Learning (passive)
  // - Emotion Detection (passive)
  // All handled through event subscribers above
}

/**
 * ============================================================================
 * SECTION 3: PRICE TRACKING EXAMPLE
 * ============================================================================
 */

export async function handlePriceChange(
  listingId: string,
  oldPrice: number,
  newPrice: number
): Promise<void> {
  // Always track price changes (immutable fact)
  const event: PriceChangedEvent = {
    type: 'price.changed' as const,
    listing_id: listingId,
    external_platform: 'booking.com',
    old_price: oldPrice,
    new_price: newPrice,
    currency: 'USD',
    changed_at: new Date().toISOString(),
  };

  await emitEvent(event, EventSource.EXTERNAL);

  // Event bus will:
  // 1. Notify price alert subscribers (if ACTIVE)
  // 2. Update predictive pricing silently (if PASSIVE)
  // 3. Log the event
}

/**
 * ============================================================================
 * SECTION 4: PAYMENT FLOW EXAMPLE (PHASE 3)
 * ============================================================================
 */

export async function handleBookingPayment(
  bookingId: string,
  userId: string,
  amount: number
): Promise<void> {
  console.log('💳 Processing payment for booking:', bookingId);

  // Check if feature is active
  if (!isFeatureActive('DIRECT_BOOKING')) {
    console.warn('Direct booking is not active');
    return;
  }

  try {
    // Step 1: Initialize payment (safe - always sandbox unless STRIPE_PAYMENTS active)
    const paymentResult = await PaymentService.initializePayment({
      payment_id: `pay_${Date.now()}`,
      booking_id: bookingId,
      user_id: userId,
      amount: amount,
      currency: 'USD',
      description: `Booking ${bookingId}`,
    });

    if (!paymentResult.success) {
      throw new Error(paymentResult.error || 'Payment initialization failed');
    }

    // Step 2: Confirm payment
    const confirmResult = await PaymentService.confirmPayment(paymentResult.payment_id);

    if (!confirmResult.success) {
      throw new Error('Payment confirmation failed');
    }

    // Step 3: Event bus handles the rest through subscribers
    // (booking.confirmed will be emitted by event listener)
  } catch (error) {
    console.error('Payment failed safely:', error);
    // User sees error, but no data corruption
  }
}

/**
 * ============================================================================
 * SECTION 5: MONITORING & DEBUGGING
 * ============================================================================
 */

export function debugEventBus() {
  const stats = eventBus.getEventStats();
  console.log('📊 Event Bus Statistics:');
  console.log(JSON.stringify(stats, null, 2));

  const logs = eventBus.getEventLog(10);
  console.log('📋 Last 10 Events:');
  console.log(JSON.stringify(logs, null, 2));
}

export function debugFeatureFlags() {
  const { getAllFlags, getActiveFeatures, getPassiveFeatures } = require('../lib/featureFlags');

  console.log('🚩 Active Features:', getActiveFeatures());
  console.log('📊 Passive Features:', getPassiveFeatures());
  console.log('All Flags:', getAllFlags());
}

export function debugPaymentConfig() {
  const config = PaymentService.validateConfiguration();
  console.log('💳 Payment Configuration:', config);
}

/**
 * ============================================================================
 * SECTION 6: HOOKS FOR REACT COMPONENTS
 * ============================================================================
 */

import { useState, useEffect } from 'react';
import { PriceChangedEvent } from './events';

/**
 * Hook: Subscribe to recommendations
 */
export function useRecommendations(tripRequestId: string) {
  const [recommendations, setRecommendations] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const unsubscribe = eventBus.subscribe(
      'recommendation.generated',
      (event: any) => {
        if (event.trip_request_id === tripRequestId) {
          setRecommendations(event);
          setLoading(false);
        }
      }
    );

    return () => unsubscribe();
  }, [tripRequestId]);

  return { recommendations, loading, error };
}

/**
 * Hook: Subscribe to price alerts
 */
export function usePriceAlerts(listingId: string) {
  const [priceAlert, setPriceAlert] = useState(null);

  useEffect(() => {
    const unsubscribe = eventBus.subscribe('price.changed', (event: any) => {
      if (event.listing_id === listingId) {
        setPriceAlert(event);
      }
    });

    return () => unsubscribe();
  }, [listingId]);

  return priceAlert;
}

/**
 * Hook: Subscribe to payment status
 */
export function usePaymentStatus(paymentId: string) {
  const [status, setStatus] = useState('pending');

  useEffect(() => {
    const unsubscribe = eventBus.subscribe(
      ['payment.succeeded', 'payment.failed'],
      (event: any) => {
        if (event.payment_id === paymentId) {
          setStatus(event.type === 'payment.succeeded' ? 'succeeded' : 'failed');
        }
      }
    );

    return () => unsubscribe();
  }, [paymentId]);

  return status;
}

/**
 * ============================================================================
 * SECTION 7: BACKEND WORKER PATTERNS (FOR NODE/PYTHON)
 * ============================================================================
 */

/**
 * Background job: Monitor price changes every 6 hours
 * 
 * Run this as a cron job or queue worker
 */
export async function workerMonitorPrices() {
  console.log('🔄 [Worker] Starting price monitoring...');

  try {
    // TODO: Implement price fetching from external APIs
    // This template shows the pattern:
    // 1. Get active listings from Supabase
    // 2. Fetch latest prices from Booking.com, Airbnb, Vrbo APIs
    // 3. Compare with stored prices
    // 4. Emit price.changed events for updates
    // 5. Update listing prices in DB
    
    console.log('✅ [Worker] Price monitoring complete');
  } catch (error) {
    console.error('[Worker] Price monitoring failed:', error);
  }
}

/**
 * Background job: Send unsent alerts
 * 
 * Run every 5 minutes
 */
export async function workerSendPendingAlerts() {
  console.log('🔔 [Worker] Sending pending alerts...');

  try {
    // TODO: Implement alert sending
    // This would:
    // 1. Query Supabase for unsent alerts
    // 2. Send via push/email/SMS based on user preferences
    // 3. Mark alerts as sent
    
    console.log('✅ [Worker] Alert sending worker running');
  } catch (error) {
    console.error('[Worker] Alert sending failed:', error);
  }
}

/**
 * ============================================================================
 * SECTION 8: DEPLOYMENT CHECKLIST
 * ============================================================================
 */

export const deploymentChecklist = {
  // Code
  'Feature flags all defined': false,
  'Event types all defined': false,
  'AI authority model implemented': false,
  'Payment service isolated': false,
  'Event subscribers registered': false,

  // Testing
  'All Phase 1 tests passing': false,
  'Event bus tests passing': false,
  'Feature flag tests passing': false,
  'Payment tests passing (sandbox)': false,

  // Infrastructure
  'Supabase schema deployed': false,
  'Event logging enabled': false,
  'Error tracking enabled': false,
  'Analytics connected': false,

  // Monitoring
  'Health check endpoint working': false,
  'Event metrics dashboard active': false,
  'Error alerts configured': false,
  'Slack notifications active': false,
};

console.log('✅ Integration guide loaded');
