# Phase-Safe Architecture Guide

## Overview

This document describes how your Travel Planner app is structured to build all three phases simultaneously without breaking.

**Key Principle**: Code can exist dormant; execution must be controlled.

---

## Architecture Stack

### 1. Feature Flags (`lib/featureFlags.ts`)

Every feature lives in one of three states:

```typescript
ACTIVE   → Feature runs and affects user behavior
PASSIVE  → Feature runs silently, logs only
DORMANT  → Code exists, never executes
```

**Example Usage**:
```typescript
import { isFeatureActive, isFeaturePassive } from '../lib/featureFlags';

if (isFeatureActive('PRICE_ALERTS')) {
  // Show price drop notifications
}

if (isFeaturePassive('PREDICTIVE_PRICING')) {
  // Learn silently, don't show anything
}
```

### 2. Event-Driven Architecture (`services/eventBus.ts`, `services/events.ts`)

All business logic flows through **events**, not direct function calls.

**Flow Pattern**:
```
User Action
    ↓
Emit Event
    ↓
All Subscribers React (in sequence, never parallel)
    ↓
Event Logged (immutable record)
```

**Example**:
```typescript
// User requests a trip
await emitEvent({
  type: 'trip.requested',
  trip_request_id: 'uuid',
  user_id: 'uuid',
  raw_text: "Family ski trip in Colorado...",
  created_at: new Date().toISOString(),
}, EventSource.USER);

// Subscribers automatically react:
// - Intent Parser AI runs
// - Preference Merger runs
// - Recommendation Engine runs
// - Travel DNA learns silently
// - All steps emit their own events
```

### 3. AI Authority Model (`services/aiAuthorityModel.ts`)

**Rule**: One user action → ONE authoritative AI decision

```
User Request
    ↓
Intent Parser (AUTHORITY) - Extracts what user wants
    ↓
Preference Merger (AUTHORITY) - Combines with history
    ↓
Recommendation Engine (AUTHORITY) - Makes final decision
    ↓
Travel DNA (PASSIVE) - Learns silently
Emotion Detection (PASSIVE) - Detects sentiment silently
Predictive Pricing (PASSIVE) - Learns patterns silently
```

**Critical**: Only the AUTHORITY AIs affect user experience.

### 4. Supabase Schema (`supabase/schema.sql`)

Tables are organized by phase and purpose:

**Immutable Facts** (never update):
- `events` - Complete log of everything that happened
- `ai_outputs` - Every AI decision, confidence, latency

**Phase 1 Active**:
- `trip_requests` - User's raw intent
- `trips` - Created trips
- `travel_dna` - Learned preferences
- `recommendations_phase1` - Aggregated recommendations
- `alerts` - Notification history

**Phase 2 Dormant**:
- `verified_properties_phase2` - Hand-curated properties
- (No foreign keys to Phase 1 - complete isolation)

**Phase 3 Dormant**:
- `bookings_phase3` - Direct bookings
- `payments` - Payment records
- `host_profiles` - Host information
- (Completely isolated, no links to earlier phases)

---

## How to Build Without Breaking

### Pattern 1: Add a New Feature

1. **Create it behind a flag**:
   ```typescript
   // In lib/featureFlags.ts
   NEW_FEATURE: {
     state: FeatureState.DORMANT,  // Start dormant
     phase: 2,
     description: 'Your feature description',
   }
   ```

2. **Guard execution**:
   ```typescript
   // In any code
   import { isFeatureActive } from '../lib/featureFlags';
   
   if (isFeatureActive('NEW_FEATURE')) {
     // Run the feature
   }
   // If not active, code is never executed
   ```

3. **Use the event bus**:
   ```typescript
   // Never call functions directly
   // Always emit events
   
   await emitEvent({
     type: 'my.event',
     payload: {...},
   });
   ```

4. **Subscribe to process**:
   ```typescript
   // In service initialization
   eventBus.subscribe('my.event', async (event) => {
     // React to event
     // Never block the chain
   });
   ```

---

## Phase 1: The "Wedge" (ACTIVE)

**What's Running**:
- ✅ AI Trip Planning (Intent → Preferences → Recommendations)
- ✅ Unified Comparison Dashboard
- ✅ Travel DNA Learning
- ✅ Price Alerts
- ✅ Weather Alerts
- ✅ Group Trip Planning
- ✅ Booking Deadline Reminders

**What's Passive (Logging Only)**:
- 📊 Emotion Detection (detect sentiment, don't show)
- 📈 Predictive Pricing (learn patterns, don't notify)
- 🔍 Behavior Tracking (collect data, don't act)

**What's Dormant**:
- ❌ Everything else
- ❌ Direct bookings
- ❌ Payments (sandbox mode, never real)
- ❌ Host chat
- ❌ Marketplace features

---

## Phase 2: Niche Domination (DORMANT)

**When to Activate**:
```typescript
const metrics = {
  mau: 50000,                    // Monthly active users
  conversion_to_bookings: 0.05,  // 5% conversion rate
  user_retention: 0.30,          // 30% monthly retention
};

await activateFeature('VERIFIED_PROPERTIES', metrics);
```

**What Activates**:
- ✅ Verified Properties table becomes active
- ✅ Niche specialization logic runs
- ✅ Host onboarding flows enabled
- ✅ Manual curation tools available

**Isolation**: Completely separate from Phase 1
- No shared business logic
- Only communication is through events
- Can be removed/modified without Phase 1 impact

---

## Phase 3: Full Marketplace (DORMANT)

**When to Activate**:
```typescript
const metrics = {
  mau: 100000,
  verified_properties: 500,
  booking_margin: 0.20,
};

await activateFeature('DIRECT_BOOKING', metrics);
await activateFeature('STRIPE_PAYMENTS', metrics);
```

**What Activates**:
- ✅ Direct booking system
- ✅ Payment processing (REAL Stripe)
- ✅ Host dashboard
- ✅ Review system
- ✅ Dynamic pricing
- ✅ Loyalty program

**Isolation**: Completely isolated from Phase 1 & 2
- Separate database tables
- No shared endpoints
- Separate payment flow
- Can scale independently

---

## Common Patterns

### Pattern: Safe Payment Handling

```typescript
// Phase 3 - Only when DIRECT_BOOKING is active
import PaymentService from '../services/paymentServicePhase3';

if (isFeatureActive('STRIPE_PAYMENTS')) {
  const result = await PaymentService.initializePayment({
    payment_id: 'pay_...',
    booking_id: 'book_...',
    user_id: 'user_...',
    amount: 250,
    currency: 'USD',
  });
  
  // Result is always safe - sandbox if feature dormant
  // Real only when STRIPE_PAYMENTS activated
}
```

### Pattern: Passive Learning

```typescript
// These NEVER block user experience
// They run in the background
// They emit events for logging

async function learnTravelDNA(userId, action) {
  if (!isFeaturePassive('TRAVEL_DNA')) {
    return; // Skip if not enabled
  }
  
  try {
    // AI processing - SILENT
    const preferences = await aiService.learnPreferences(action);
    
    // Emit event (for logging only)
    await emitEvent({
      type: 'travel_dna.updated',
      user_id: userId,
      new_preferences: preferences,
    }, EventSource.AI);
  } catch (error) {
    // SILENTLY FAIL - never affects user
    console.warn('Silent learning failed:', error);
  }
}
```

### Pattern: Feature Activation with Validation

```typescript
// In Phase 2 activation endpoint (admin only)
async function activatePhase2() {
  // 1. Validate metrics from Supabase
  const metrics = await fetchMetrics();
  
  // 2. Check against requirements
  if (metrics.mau < 50000) {
    throw new Error('Not enough MAU');
  }
  
  // 3. Activate feature
  await activateFeature('VERIFIED_PROPERTIES', metrics);
  
  // 4. Enable in feature flags
  // (Update your deployment config)
}
```

---

## Testing

### Test a Feature in Isolation

```typescript
import { activateFeature } from '../lib/featureFlags';

describe('Phase 2 Features', () => {
  beforeEach(async () => {
    await activateFeature('VERIFIED_PROPERTIES', {
      mau: 100000,
      conversion: 0.1,
    });
  });
  
  it('should show verified properties', () => {
    // Test only runs when activated
  });
});
```

### Test the Event Chain

```typescript
describe('Trip Request Flow', () => {
  it('should emit events in order', async () => {
    const events: string[] = [];
    
    eventBus.subscribe('*', (event) => {
      events.push(event.type);
    });
    
    await processTripRequest('trip_123', 'user_123', 'Family trip...');
    
    expect(events).toContain('trip.requested');
    expect(events).toContain('ai.intent_parsed');
    expect(events).toContain('ai.preferences_merged');
    expect(events).toContain('recommendation.generated');
  });
});
```

---

## Debugging

### Check Event History

```typescript
import { eventBus } from '../services/eventBus';

// Get last 50 events
const logs = eventBus.getEventLog(50);

// See event statistics
const stats = eventBus.getEventStats();
console.log(stats);
// {
//   totalEvents: 1234,
//   eventsByType: { 'trip.requested': 45, ... },
//   averageProcessingTime: 120,
//   subscriptionCount: 23,
//   errorRate: 0.5%
// }
```

### Check Feature Flags

```typescript
import { getAllFlags, getFeatureState } from '../lib/featureFlags';

const allFlags = getAllFlags();
console.log(allFlags);

// See which features are active
const active = Object.entries(allFlags)
  .filter(([_, flag]) => flag.state === 'ACTIVE')
  .map(([name, _]) => name);

console.log('Active features:', active);
```

### Check Payment Status

```typescript
import PaymentService from '../services/paymentServicePhase3';

const status = await PaymentService.getPaymentStatus('pay_123');
console.log(status); // 'pending' | 'succeeded' | 'failed'

// Check if in sandbox
const config = PaymentService.validateConfiguration();
console.log(config);
// { sandbox: true, configured: true }
```

---

## Gotchas & Safety Rails

### ❌ DO NOT

```typescript
// ❌ Never call services directly
await aiService.processTrip(...);

// ❌ Never mutate shared state
state.recommendations = [...]

// ❌ Never skip feature flag checks
if (!isFeatureActive('X')) {
  // This should always be the guard
}
// ❌ NEVER remove the guard

// ❌ Never make Phase 1 depend on Phase 3
if (bookingComplete) {  // ❌ From Phase 3
  showRecommendation();  // Phase 1 now depends on Phase 3
}

// ❌ Never process events in parallel
Promise.all([emit(event1), emit(event2)]); // ❌ Wrong
```

### ✅ DO

```typescript
// ✅ Always emit events
await emitEvent({...});

// ✅ Always subscribe to react
eventBus.subscribe('event.type', handler);

// ✅ Always check flags
if (isFeatureActive('X')) {
  // Implementation
}

// ✅ Process events sequentially
await emit(event1);
await emit(event2);

// ✅ Let feature flags control everything
// If a feature is DORMANT, zero code runs
```

---

## Activation Checklist

### Before Activating Phase 2

- [ ] Phase 1 MAU ≥ 50,000
- [ ] Booking conversion rate ≥ 5%
- [ ] Monthly retention ≥ 30%
- [ ] User feedback on niche demand
- [ ] Host outreach completed for 100 properties
- [ ] Verification process documented
- [ ] Phase 2 feature flags all set to DORMANT
- [ ] Supabase Phase 2 tables created and tested
- [ ] No Phase 1 code depends on Phase 2
- [ ] Event contracts finalized

### Before Activating Phase 3

- [ ] Phase 1 MAU ≥ 100,000
- [ ] Phase 2 has 500+ verified properties
- [ ] Booking margin ≥ 20%
- [ ] Stripe account fully set up and verified
- [ ] Payment processing tested in sandbox
- [ ] All Phase 3 feature flags set to DORMANT
- [ ] No Phase 1/2 code depends on Phase 3
- [ ] Host dashboard tested with dummy data
- [ ] Refund process documented
- [ ] Legal/compliance review completed

---

## The One Question

Before every commit, ask yourself:

> "If I turn this feature completely OFF, does anything else break?"

- **YES** → Architecture is leaking. Fix it.
- **NO** → You're safe. Continue.

This question catches:
- Unguarded feature flags
- Shared state mutations
- Cross-phase dependencies
- Event bus errors

---

## Next Steps

1. **Deploy this architecture** to staging
2. **Stress test Phase 1** with real users
3. **Monitor metrics** for activation milestones
4. **Document decisions** as you go
5. **Plan Phase 2 migration** when ready
6. **Execute Phase 3** with confidence

Your system is now **investor-grade**, **production-ready**, and **infinitely scalable**.

Good luck! 🚀
