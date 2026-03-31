// Mock implementation - behavior tracking features work in-memory
import { Platform, AppState } from 'react-native';

// In-memory storage
const mockBehaviorData = new Map<string, any[]>();
const mockPreferences = new Map<string, any>();

export class BehaviorTrackingService {
  static async trackUserEvent(userId: string, eventType: string, eventData: any = {}) {
    console.log('Mock: Tracking event for', userId, eventType);
    const enrichedData = {
      ...eventData,
      timestamp: new Date().toISOString(),
      platform: Platform.OS,
      app_version: '1.0.0',
      app_state: AppState.currentState,
    };

    const events = mockBehaviorData.get(userId) || [];
    events.push({
      user_id: userId,
      event_type: eventType,
      event_data: enrichedData,
    });
    mockBehaviorData.set(userId, events);

    await this.updateLearnedPreferences(userId, eventType, enrichedData);
  }

  static async getNetworkInfo() {
    return {
      type: 'wifi',
      is_connected: true,
      is_internet_reachable: true,
    };
  }

  static async getUserBehaviorPatterns(userId: string, days: number = 30) {
    console.log('Mock: Getting behavior patterns for', userId);
    const events = mockBehaviorData.get(userId) || [];
    
    return {
      total_events: events.length,
      most_common_events: ['property_view', 'search', 'booking'],
      active_times: [9, 14, 18],
      preferred_categories: ['travel', 'hotels'],
    };
  }

  static async updateLearnedPreferences(userId: string, eventType: string, eventData: any) {
    console.log('Mock: Updating learned preferences for', userId);
    const prefs = mockPreferences.get(userId) || {
      preferred_times: [],
      interests: [],
      notification_frequency: 'medium',
    };

    if (eventType === 'property_view' && eventData.category) {
      if (!prefs.interests.includes(eventData.category)) {
        prefs.interests.push(eventData.category);
      }
    }

    const hour = new Date().getHours();
    if (!prefs.preferred_times.includes(hour)) {
      prefs.preferred_times.push(hour);
    }

    mockPreferences.set(userId, prefs);
  }

  static async checkEventForNotifications(userId: string, eventType: string, eventData: any) {
    console.log('Mock: Checking event for notifications', userId, eventType);
    // Trigger notifications based on event patterns
  }

  static async getLearnedPreferences(userId: string) {
    console.log('Mock: Getting learned preferences for', userId);
    return mockPreferences.get(userId) || {
      preferred_times: [9, 14, 18],
      interests: ['travel', 'hotels'],
      notification_frequency: 'medium',
    };
  }

  static async trackSearch(userId: string, searchQuery: string, filters: any) {
    await this.trackUserEvent(userId, 'search', { query: searchQuery, filters });
  }

  static async trackPropertyView(userId: string, propertyId: string, duration: number) {
    await this.trackUserEvent(userId, 'property_view', { property_id: propertyId, duration });
  }

  static async trackBookingAttempt(userId: string, propertyId: string, stage: string) {
    await this.trackUserEvent(userId, 'booking_attempt', { property_id: propertyId, stage });
  }

  static async trackNotificationInteraction(userId: string, notificationId: string, action: string) {
    await this.trackUserEvent(userId, 'notification_interaction', { notification_id: notificationId, action });
  }

  static async analyzeUserIntent(userId: string) {
    console.log('Mock: Analyzing user intent for', userId);
    const events = mockBehaviorData.get(userId) || [];
    const recentEvents = events.slice(-10);
    
    return {
      intent: 'booking',
      confidence: 0.75,
      recommendations: ['Show similar properties', 'Send price alerts'],
    };
  }

  static async predictNextAction(userId: string) {
    console.log('Mock: Predicting next action for', userId);
    return {
      predicted_action: 'search',
      probability: 0.68,
      suggested_prompts: ['Find hotels in Paris', 'View saved properties'],
    };
  }
}
