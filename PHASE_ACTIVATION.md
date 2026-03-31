# Phase Activation Roadmap

## Overview

This document outlines the exact metrics, steps, and validation required to move features from DORMANT/PASSIVE → ACTIVE.

**Golden Rule**: Never move a feature from PASSIVE → ACTIVE without validating metrics.

---

## Phase 1: The "Wedge" ✅

**Status**: ACTIVE (Core system - cannot be disabled)

### Metric Milestones (Target: 3 months)

| Metric | Target | Current | Status |
|--------|--------|---------|--------|
| **Monthly Active Users (MAU)** | 10,000 | - | ⏳ |
| **Trip Requests/Month** | 1,000 | - | ⏳ |
| **Recommendation Click Rate** | 15%+ | - | ⏳ |
| **Average Session Duration** | 5+ min | - | ⏳ |
| **Daily Active Users (DAU)** | 500+ | - | ⏳ |
| **User Retention (30-day)** | 30%+ | - | ⏳ |

### Phase 1 Features Status

#### ACTIVE Features (User-Facing)

1. **AI Trip Planning**
   - Status: ✅ ACTIVE
   - Code: `services/aiAuthorityModel.ts`
   - Guard: `features.AI_TRIP_PLANNING`
   - Dependencies: None (foundational)

2. **Unified Comparison Dashboard**
   - Status: ✅ ACTIVE
   - Code: `components/SearchFilters.tsx` (needs integration)
   - Guard: `features.UNIFIED_COMPARISON`
   - Dependencies: AI_TRIP_PLANNING

3. **Travel DNA (User Preferences)**
   - Status: ✅ ACTIVE
   - Code: `services/aiAuthorityModel.ts` → `updateTravelDNA()`
   - Guard: `features.TRAVEL_DNA`
   - Dependencies: AI_TRIP_PLANNING
   - Notes: Runs AUTHORITY, improves recommendations

4. **Price Alerts**
   - Status: ✅ ACTIVE
   - Code: `services/priceAlertService.ts`
   - Guard: `features.PRICE_ALERTS`
   - Dependencies: UNIFIED_COMPARISON
   - Requirements: User opt-in in notification settings

5. **Weather Alerts**
   - Status: ✅ ACTIVE
   - Code: `services/weatherAlertService.ts`
   - Guard: `features.WEATHER_ALERTS`
   - Dependencies: Trip destinations
   - Requirements: User opt-in

6. **Group Trip Planning**
   - Status: ✅ ACTIVE
   - Code: `services/groupTripService.ts`
   - Guard: `features.GROUP_TRIP_PLANNING`
   - Dependencies: AI_TRIP_PLANNING, social features
   - Requirements: Invitation system

7. **Booking Deadline Reminders**
   - Status: ✅ ACTIVE
   - Code: `services/bookingDeadlineService.ts`
   - Guard: `features.BOOKING_DEADLINE_REMINDERS`
   - Dependencies: Trip time tracking
   - Requirements: User opt-in

#### PASSIVE Features (Learning Only)

1. **Emotion Detection**
   - Status: 📊 PASSIVE
   - Code: `services/emotionDetectionService.ts`
   - Guard: `features.EMOTION_DETECTION`
   - **Activation Metrics**:
     - Sentiment detection accuracy > 80%
     - 1000+ interaction samples
   - **Next Step**: Validate accuracy against manual tags
   - **When Active**: Show mood-based recommendations

2. **Predictive Pricing**
   - Status: 📈 PASSIVE
   - Code: `services/aiAuthorityModel.ts` → `observePricePatterns()`
   - Guard: `features.PREDICTIVE_PRICING`
   - **Activation Metrics**:
     - Price prediction accuracy > 75%
     - 100+ properties tracked for 30+ days
     - MAPE (mean absolute percentage error) < 15%
   - **Next Step**: Build validation dashboard
   - **When Active**: Show price forecasts in recommendations

3. **Behavior Tracking**
   - Status: 🔍 PASSIVE
   - Code: `services/behaviorTrackingService.ts`
   - Guard: `features.BEHAVIOR_TRACKING`
   - **Data Collected**: Clicks, searches, time spent
   - **Activation Metrics**:
     - 1000+ tracked sessions
     - Patterns identified in cohorts
   - **Privacy**: Fully anonymous, GDPR compliant

### How to Monitor Phase 1 Metrics

```typescript
// In your analytics service
interface Phase1Metrics {
  mau: number;
  trip_requests: number;
  recommendation_click_rate: number;
  avg_session_duration: number;
  dau: number;
  retention_30d: number;
}

async function reportPhase1Metrics(): Promise<Phase1Metrics> {
  return {
    mau: await countMAU(),
    trip_requests: await countTripRequests(),
    recommendation_click_rate: await getClickRate(),
    avg_session_duration: await getAvgSessionDuration(),
    dau: await countDAU(),
    retention_30d: await getRetention30d(),
  };
}
```

---

## Phase 2: Niche Domination

**Status**: ❌ DORMANT (Activate when Phase 1 metrics hit)

### Activation Requirements

```typescript
const Phase2ActivationMetrics = {
  // Phase 1 Performance
  phase1_mau: 50000,
  phase1_conversion_to_bookings: 0.05, // 5%
  phase1_user_retention_30d: 0.30,      // 30%
  
  // Niche Validation
  niche_demand_signals: 'completed',     // User survey results
  host_outreach_completed: 100,          // 100 properties interested
  curation_process_documented: true,
  verification_level_designed: true,
};
```

### Step-by-Step Activation

#### Week 1: Validate Demand
```typescript
// Survey users about niche interest
const nicheOptions = [
  'extended_stay',   // 30+ day accommodations
  'accessibility',   // Fully accessible properties
  'remote_work',     // Digital nomad friendly
];

const userResponses = await surveyUsers(nicheOptions);
// Select niche with 30%+ interest
```

#### Week 2: Begin Host Outreach
```typescript
// Manually curate properties for your chosen niche
async function beginHostOutreach(niche: string) {
  // 1. Find 100 properties matching niche criteria
  // 2. Research host contact info
  // 3. Send personalized outreach (email/call)
  // 4. Track responses
  
  // Acceptance threshold: 20+ responses = go ahead
}
```

#### Week 3: Design Verification Process
```typescript
// Document your verification checklist
const VerificationChecklist = {
  property_photos: {
    requirement: 'Min 20 high-quality photos',
    verified_by: 'manual inspection',
  },
  amenities_audit: {
    requirement: 'In-person or video tour',
    verified_by: 'dedicated reviewer',
  },
  host_background: {
    requirement: 'Reference checks + prev guests',
    verified_by: 'background service',
  },
  instant_booking: {
    requirement: '48-hour max response time',
    verified_by: 'SLA tracking',
  },
};
```

#### Week 4: Prepare Database & Code
```typescript
// 1. Create Phase 2 tables (already done in schema)
// 2. Create host onboarding flow
// 3. Create verification dashboard
// 4. Set feature flags to ready

import { activateFeature } from '../lib/featureFlags';

await activateFeature('VERIFIED_PROPERTIES', {
  mau: 50000,
  conversion: 0.05,
  retention: 0.30,
});
```

### Phase 2 Features

#### Features to Activate

1. **Verified Properties**
   - Status: ❌ DORMANT
   - Code: `services/hostOnboardingService.ts` (needs creation)
   - Guard: `features.VERIFIED_PROPERTIES`
   - **Activation**: After 50 properties manually verified
   - **Safety**: No booking yet, just visibility

2. **Niche Specialization**
   - Status: ❌ DORMANT
   - Code: `services/nicheSpecializationService.ts` (needs creation)
   - Guard: `features.NICHE_SPECIALIZATION`
   - **Activation**: When 3+ properties added per niche
   - **Display**: Separate section in recommendations

3. **Host Onboarding**
   - Status: ❌ DORMANT
   - Code: `services/hostOnboardingService.ts` (needs creation)
   - Guard: `features.HOST_ONBOARDING`
   - **Activation**: Manual process first (no UI automation)
   - **Safety**: Admin-only flows

4. **Quality Guarantees**
   - Status: ❌ DORMANT
   - Code: `services/qualityGuaranteeService.ts` (needs creation)
   - Guard: `features.QUALITY_GUARANTEES`
   - **Activation**: When 100% manual verification complete
   - **Legal**: Document guarantee policy before activation

---

## Phase 3: Two-Sided Marketplace

**Status**: ❌ DORMANT (Activate in Year 2)

### Activation Requirements

```typescript
const Phase3ActivationMetrics = {
  // Phase 1 Performance
  phase1_mau: 100000,
  
  // Phase 2 Performance
  phase2_verified_properties: 500,
  phase2_booking_margin: 0.20, // 20%
  
  // Legal & Compliance
  terms_of_service_finalized: true,
  privacy_policy_updated: true,
  payment_processor_approved: true,
  refund_policy_documented: true,
};
```

### Step-by-Step Activation

#### Month 1: Legal & Compliance
```typescript
// Prepare legal documents
const LegalPrep = [
  'Terms of Service (user + host)',
  'Privacy Policy (payment data)',
  'Refund Policy (clear, generous)',
  'Host Agreement',
  'Payment Terms',
  'Liability Terms',
  'Data Protection (GDPR, CCPA)',
];

// Get legal review (hire lawyer if needed)
const legalReview = await consultLawyer(LegalPrep);
```

#### Month 2: Stripe Integration
```typescript
// Set up Stripe account
const stripeSetup = {
  account_type: 'platform',        // Marketplace account
  payments_enabled: false,           // Start in test mode
  payout_schedule: 'daily',
  reserve_percentage: 0.05,          // Hold 5% for chargebacks
  verification_documents: 'complete',
};

// Test with 10 dummy transactions
async function testPaymentFlow() {
  const testAmount = 10.00; // $10
  await PaymentService.initializePayment({
    amount: testAmount,
    currency: 'USD',
    // ... etc
  });
  
  // Should succeed in test mode
}
```

#### Month 3: Host Portal
```typescript
// Build admin tools for host management
const HostDashboard = {
  property_management: {
    create_listing: true,
    edit_details: true,
    upload_photos: true,
    manage_calendar: true,
  },
  earnings: {
    view_bookings: true,
    track_earnings: true,
    request_payout: true,
  },
  reviews: {
    view_feedback: true,
    respond_to_reviews: true,
  },
};
```

#### Month 4: Pre-Launch Testing
```typescript
// Run with 10 trusted hosts
const PreLaunchTest = {
  real_bookings: 20,
  real_payments: 20,
  real_refunds: 5,
  real_host_payouts: 5,
  success_rate_target: 99.5,
};

// Monitor everything, iron out bugs
async function monitorPreLaunch() {
  const metrics = await Phase3Metrics();
  
  if (metrics.payment_success_rate >= 0.995 &&
      metrics.host_payout_success >= 0.995 &&
      metrics.refund_processing_time_hours <= 24) {
    
    // Ready for activation
    await activateFeature('DIRECT_BOOKING', metrics);
    await activateFeature('STRIPE_PAYMENTS', metrics);
  }
}
```

### Phase 3 Features

1. **Direct Booking**
   - Status: ❌ DORMANT
   - Code: `services/bookingServicePhase3.ts` (needs creation)
   - Guard: `features.DIRECT_BOOKING`
   - **Safety**: Sandbox mode until STRIPE_PAYMENTS active

2. **Stripe Payments (Real)**
   - Status: ❌ DORMANT
   - Code: `services/paymentServicePhase3.ts`
   - Guard: `features.STRIPE_PAYMENTS`
   - **Safety**: Sandbox default, real only when flag is ACTIVE

3. **Host Dashboard**
   - Status: ❌ DORMANT
   - Code: `screens/HostDashboardScreen.tsx` (needs creation)
   - Guard: `features.HOST_DASHBOARD`
   - **Activation**: Host profile verification complete

4. **Dynamic Pricing**
   - Status: ❌ DORMANT
   - Code: `services/dynamicPricingService.ts` (needs creation)
   - Guard: `features.DYNAMIC_PRICING`
   - **Activation**: When PREDICTIVE_PRICING has high accuracy

5. **Review System**
   - Status: ❌ DORMANT
   - Code: `services/reviewSystemService.ts` (needs creation)
   - Guard: `features.REVIEW_SYSTEM`
   - **Activation**: After 50 completed bookings

6. **Loyalty Program**
   - Status: ❌ DORMANT
   - Code: `services/loyaltyService.ts` (needs creation)
   - Guard: `features.LOYALTY_PROGRAM`
   - **Activation**: After DIRECT_BOOKING established

---

## Feature Activation Code Example

```typescript
/**
 * Activate a feature from DORMANT/PASSIVE → ACTIVE
 */
import { activateFeature } from '../lib/featureFlags';

async function activatePredictivePricing() {
  // 1. Validate metrics from database
  const db = await getDatabase();
  const models = await db.query(`
    SELECT 
      COUNT(*) as property_count,
      AVG(prediction_accuracy) as avg_accuracy,
      AVG(prediction_mape) as avg_mape
    FROM ai_outputs 
    WHERE ai_type = 'predictive_pricing'
    AND created_at > NOW() - INTERVAL 30 DAY
  `);
  
  // 2. Check against activation threshold
  if (models[0].property_count < 100) {
    throw new Error('Need 100+ properties tracked');
  }
  
  if (models[0].avg_accuracy < 0.75) {
    throw new Error(`Accuracy too low: ${models[0].avg_accuracy}`);
  }
  
  if (models[0].avg_mape > 0.15) {
    throw new Error(`MAPE too high: ${models[0].avg_mape}`);
  }
  
  // 3. Activate feature
  await activateFeature('PREDICTIVE_PRICING', {
    property_count: models[0].property_count,
    avg_accuracy: models[0].avg_accuracy,
    avg_mape: models[0].avg_mape,
    activated_at: new Date().toISOString(),
  });
  
  // 4. Log activation
  console.log('✅ PREDICTIVE_PRICING activated!');
  
  // 5. Notify team
  await notifySlack({
    channel: '#product',
    message: 'Predictive Pricing is now live!',
  });
}
```

---

## Monitoring Dashboard

Create a dashboard to track activation progress:

```typescript
async function getActivationStatus() {
  return {
    phase1: {
      status: 'ACTIVE',
      mau: await countMAU(),
      conversion_rate: await getConversionRate(),
      retention_30d: await getRetention(),
      passive_features: {
        emotion_detection: {
          accuracy: 0.78,
          samples: 500,
          ready: false,
        },
        predictive_pricing: {
          accuracy: 0.62,
          mape: 0.22,
          samples: 45,
          ready: false,
        },
      },
    },
    phase2: {
      status: 'DORMANT',
      activation_score: await calculatePhase2Score(),
      requirements_met: 0,
      total_requirements: 4,
    },
    phase3: {
      status: 'DORMANT',
      activation_score: await calculatePhase3Score(),
      requirements_met: 0,
      total_requirements: 6,
    },
  };
}
```

---

## Go/No-Go Decision Framework

### Go-to-Phase-2 Checklist

- [ ] Phase 1 MAU ≥ 50,000
- [ ] Booking conversion ≥ 5%
- [ ] 30-day retention ≥ 30%
- [ ] User survey shows 30%+ niche interest
- [ ] 100+ hosts outreached, 20%+ positive response
- [ ] Curation process documented
- [ ] Phase 2 tables deployed and tested
- [ ] All Phase 1 tests passing
- [ ] No Phase 1 code depends on Phase 2

**Decision**: At /admin/phase-2-activation endpoint

### Go-to-Phase-3 Checklist

- [ ] Phase 1 MAU ≥ 100,000
- [ ] Phase 2 has 500+ verified properties
- [ ] Booking margin ≥ 20%
- [ ] Stripe account verified
- [ ] Legal documents finalized
- [ ] Payments tested in sandbox (10 transactions)
- [ ] Host payouts tested (10 payouts)
- [ ] Pre-launch with 10 real hosts completed
- [ ] All payments succeeded, 0 chargebacks
- [ ] No Phase 1/2 code depends on Phase 3

**Decision**: At /admin/phase-3-activation endpoint

---

## Rollback Procedure

If a feature must be disabled:

```typescript
// 1. Set flag to DORMANT
FEATURE_NAME: {
  state: FeatureState.DORMANT,
  ...
}

// 2. No code runs - completely safe
// All subscribers of that feature's events are inactive
// No data is corrupted

// 3. Rollback is instant and safe
// Zero downtime, zero data loss

// 4. Users see Phase 1 features (unaffected)
```

---

## Success Metrics Summary

| Metric | Phase 1 | Phase 2 | Phase 3 |
|--------|---------|---------|---------|
| MAU Target | 10K | 50K | 100K |
| Conversion | N/A | 5% | 20% margin |
| Retention | 30% | 30% | 35%+ |
| Timeline | 3 mo | 12 mo | 12 mo |
| Revenue | Affiliate | Affiliate + 15% comm | Direct (100% margin) |

Good luck! 🚀
