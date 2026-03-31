/**
 * Event Types and Contracts
 * 
 * These are canonical event types that form the backbone of the system.
 * Events are immutable facts about what happened.
 * 
 * Rule: All business logic is event-driven, not request-driven.
 * A user action → emits event → subscribers react
 */

/**
 * User Events
 */
export interface UserCreatedEvent {
  type: 'user.created';
  user_id: string;
  email: string;
  created_at: string;
}

export interface UserProfileUpdatedEvent {
  type: 'user.profile_updated';
  user_id: string;
  changes: Record<string, any>;
  updated_at: string;
}

/**
 * Trip Request Events
 */
export interface TripRequestedEvent {
  type: 'trip.requested';
  trip_request_id: string;
  user_id: string;
  raw_text: string;
  created_at: string;
}

export interface TripCreatedEvent {
  type: 'trip.created';
  trip_id: string;
  user_id: string;
  name: string;
  destination: string;
  start_date: string;
  end_date: string;
  created_at: string;
}

/**
 * AI Processing Events
 */
export interface IntentParsedEvent {
  type: 'ai.intent_parsed';
  trip_request_id: string;
  user_id: string;
  intent: {
    location?: string;
    trip_type?: string;
    budget_per_night?: number;
    kids_count?: number;
    special_requirements?: string[];
    [key: string]: any;
  };
  confidence: number;
  ai_version: string;
  processed_at: string;
}

export interface PreferencesMergedEvent {
  type: 'ai.preferences_merged';
  trip_request_id: string;
  user_id: string;
  merged_preferences: {
    location?: string;
    budget?: number;
    style?: string;
    amenities?: string[];
    [key: string]: any;
  };
  travel_dna_confidence: number;
  processed_at: string;
}

export interface RecommendationGeneratedEvent {
  type: 'recommendation.generated';
  trip_request_id: string;
  user_id: string;
  recommendation_id: string;
  candidate_count: number;
  top_candidate: {
    id: string;
    name: string;
    price: number;
    match_score: number;
  };
  ai_version: string;
  generated_at: string;
}

/**
 * Travel DNA (Preference Learning) Events
 */
export interface TravelDNAUpdatedEvent {
  type: 'travel_dna.updated';
  user_id: string;
  new_preferences: Record<string, any>;
  confidence_score: number;
  interaction_count: number;
  updated_at: string;
}

/**
 * Pricing Events
 */
export interface PriceChangedEvent {
  type: 'price.changed';
  listing_id: string;
  external_platform: string; // 'booking.com', 'airbnb', etc
  old_price: number;
  new_price: number;
  currency: string;
  changed_at: string;
}

export interface PricePredictionEvent {
  type: 'price.prediction';
  listing_id: string;
  current_price: number;
  predicted_price: number;
  prediction_confidence: number;
  days_ahead: number;
  ai_version: string;
  predicted_at: string;
}

/**
 * Alert/Notification Events
 */
export interface AlertTriggeredEvent {
  type: 'alert.triggered';
  alert_id: string;
  user_id: string;
  alert_type:
    | 'price_drop'
    | 'availability'
    | 'weather'
    | 'booking_deadline'
    | 'group_update'
    | 'review_reminder';
  payload: Record<string, any>;
  triggered_at: string;
}

export interface AlertSentEvent {
  type: 'alert.sent';
  alert_id: string;
  user_id: string;
  delivery_channel: 'push' | 'email' | 'sms';
  sent_at: string;
}

export interface AlertOpenedEvent {
  type: 'alert.opened';
  alert_id: string;
  user_id: string;
  opened_at: string;
}

/**
 * Booking Events
 */
export interface BookingCreatedEvent {
  type: 'booking.created';
  booking_id: string;
  user_id: string;
  trip_id: string;
  provider: string;
  reference: string;
  amount: number;
  currency: string;
  created_at: string;
}

export interface BookingConfirmedEvent {
  type: 'booking.confirmed';
  booking_id: string;
  user_id: string;
  confirmed_at: string;
}

export interface BookingCompletedEvent {
  type: 'booking.completed';
  booking_id: string;
  user_id: string;
  completed_at: string;
}

export interface BookingCancelledEvent {
  type: 'booking.cancelled';
  booking_id: string;
  user_id: string;
  reason: string;
  cancelled_at: string;
}

/**
 * Payment Events (Phase 3)
 */
export interface PaymentInitiatedEvent {
  type: 'payment.initiated';
  payment_id: string;
  booking_id: string;
  user_id: string;
  amount: number;
  currency: string;
  stripe_intent_id: string;
  initiated_at: string;
}

export interface PaymentSucceededEvent {
  type: 'payment.succeeded';
  payment_id: string;
  booking_id: string;
  user_id: string;
  amount: number;
  stripe_id: string;
  succeeded_at: string;
}

export interface PaymentFailedEvent {
  type: 'payment.failed';
  payment_id: string;
  booking_id: string;
  user_id: string;
  reason: string;
  failed_at: string;
}

/**
 * Group Trip Events
 */
export interface GroupTripCreatedEvent {
  type: 'group_trip.created';
  group_trip_id: string;
  trip_id: string;
  created_by: string;
  created_at: string;
}

export interface GroupMemberInvitedEvent {
  type: 'group_member.invited';
  group_trip_id: string;
  user_id: string;
  invited_by: string;
  invited_at: string;
}

export interface GroupMemberAcceptedEvent {
  type: 'group_member.accepted';
  group_trip_id: string;
  user_id: string;
  accepted_at: string;
}

/**
 * Review Events
 */
export interface ReviewSubmittedEvent {
  type: 'review.submitted';
  review_id: string;
  user_id: string;
  booking_id: string;
  rating: number;
  text: string;
  submitted_at: string;
}

export interface ReviewReminderTriggeredEvent {
  type: 'review.reminder_triggered';
  user_id: string;
  booking_id: string;
  days_after_checkout: number;
  triggered_at: string;
}

/**
 * Weather Events
 */
export interface WeatherAlertEvent {
  type: 'weather.alert';
  user_id: string;
  destination: string;
  alert_type: 'storm' | 'extreme_heat' | 'extreme_cold' | 'other';
  severity: 'low' | 'medium' | 'high';
  description: string;
  alerted_at: string;
}

/**
 * Behavior Tracking Events (Passive)
 */
export interface UserBehaviorTrackedEvent {
  type: 'user_behavior.tracked';
  user_id: string;
  action: string;
  context: Record<string, any>;
  timestamp: string;
}

export interface EmotionDetectedEvent {
  type: 'emotion.detected';
  user_id: string;
  emotion: 'positive' | 'neutral' | 'negative';
  confidence: number;
  source: string; // 'app_interaction', 'booking_history', etc
  timestamp: string;
}

/**
 * System Events
 */
export interface ErrorOccurredEvent {
  type: 'system.error';
  error_id: string;
  service: string;
  message: string;
  stack: string;
  user_id?: string;
  occurred_at: string;
}

/**
 * Union type of all events
 */
export type AppEvent =
  | UserCreatedEvent
  | UserProfileUpdatedEvent
  | TripRequestedEvent
  | TripCreatedEvent
  | IntentParsedEvent
  | PreferencesMergedEvent
  | RecommendationGeneratedEvent
  | TravelDNAUpdatedEvent
  | PriceChangedEvent
  | PricePredictionEvent
  | AlertTriggeredEvent
  | AlertSentEvent
  | AlertOpenedEvent
  | BookingCreatedEvent
  | BookingConfirmedEvent
  | BookingCompletedEvent
  | BookingCancelledEvent
  | PaymentInitiatedEvent
  | PaymentSucceededEvent
  | PaymentFailedEvent
  | GroupTripCreatedEvent
  | GroupMemberInvitedEvent
  | GroupMemberAcceptedEvent
  | ReviewSubmittedEvent
  | ReviewReminderTriggeredEvent
  | WeatherAlertEvent
  | UserBehaviorTrackedEvent
  | EmotionDetectedEvent
  | ErrorOccurredEvent;

/**
 * Event source (where the event originated)
 */
export enum EventSource {
  API = 'api',
  AI = 'ai',
  CRON = 'cron',
  USER = 'user',
  EXTERNAL = 'external', // From external APIs like weather service
  SYSTEM = 'system',
}
