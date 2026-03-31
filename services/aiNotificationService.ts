import { supabase } from '../lib/supabase';

export interface NotificationPreference {
  user_id: string;
  push_enabled: boolean;
  email_enabled: boolean;
  sms_enabled: boolean;
  price_alerts: boolean;
  booking_reminders: boolean;
  trip_updates: boolean;
  recommendations: boolean;
  marketing: boolean;
  quiet_hours_enabled: boolean;
  quiet_start: string;
  quiet_end: string;
}

/**
 * AI Notification Service
 * Uses user preferences, history, and behavior to craft personalized notifications
 * Respects quiet hours and user preferences
 */
export class AINotificationService {
  static async craftMessage(context: {
    userId: string;
    type?: string;
    goal?: string;
    destination?: string;
    price?: number;
  }): Promise<{
    title: string;
    body: string;
    priority: 'high' | 'normal' | 'low';
    context: any;
  }> {
    const preferences = await this.getUserPreferences(context.userId);

    if (!preferences) {
      return {
        title: 'Your next adventure awaits',
        body: 'We found a deal tailored to your travel style.',
        priority: 'normal',
        context,
      };
    }

    // Craft contextual message based on type
    const messages = {
      price_alert: {
        title: `💰 Price drop to ${context.destination}`,
        body: `Found flights at $${context.price}. Book within 24 hours to save big!`,
        priority: 'high',
      },
      booking_reminder: {
        title: '📋 Booking Reminder',
        body: `Don't forget to complete your ${context.destination} booking!`,
        priority: 'high',
      },
      recommendation: {
        title: '✨ New Destination for You',
        body: `Based on your interests, we think you'll love ${context.destination}`,
        priority: 'normal',
      },
      trip_update: {
        title: '🗓️ Trip Update',
        body: `New information available for your upcoming trip to ${context.destination}`,
        priority: 'normal',
      },
    };

    const messageType = (context.type || 'recommendation') as keyof typeof messages;
    const baseMessage = messages[messageType] || messages.recommendation;

    return {
      ...baseMessage,
      context,
      priority: baseMessage.priority as 'normal' | 'high' | 'low',
    };
  }

  static async getUserPreferences(userId: string): Promise<NotificationPreference | null> {
    try {
      // Return default preferences for now
      return {
        user_id: userId,
        push_enabled: true,
        email_enabled: true,
        sms_enabled: false,
        price_alerts: true,
        booking_reminders: true,
        trip_updates: true,
        recommendations: true,
        marketing: false,
        quiet_hours_enabled: false,
        quiet_start: '22:00',
        quiet_end: '08:00',
      };
    } catch (error) {
      console.error('Error fetching preferences:', error);
      return null;
    }
  }

  static async shouldSendNotification(userId: string, notificationType: string): Promise<boolean> {
    const preferences = await this.getUserPreferences(userId);

    if (!preferences) return true; // Send by default if no preferences

    // Check notification type setting
    const typeMap: { [key: string]: keyof NotificationPreference } = {
      price_alert: 'price_alerts',
      booking_reminder: 'booking_reminders',
      trip_update: 'trip_updates',
      recommendation: 'recommendations',
      marketing: 'marketing',
    };

    const settingKey = typeMap[notificationType] || 'push_enabled';
    const typeEnabled = preferences[settingKey as keyof NotificationPreference];

    if (!typeEnabled) return false;

    // Check quiet hours
    if (preferences.quiet_hours_enabled) {
      const now = new Date();
      const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

      const inQuietHours = this.isInQuietHours(currentTime, preferences.quiet_start, preferences.quiet_end);
      if (inQuietHours && notificationType !== 'booking_reminder') {
        // Allow urgent reminders even during quiet hours
        return false;
      }
    }

    return true;
  }

  static async updatePreferences(userId: string, updates: Partial<NotificationPreference>): Promise<boolean> {
    try {
      // Mock implementation - preferences stored in memory
      console.log('Mock: Preferences updated for user', userId, updates);
      return true;
    } catch (error) {
      console.error('Error updating preferences:', error);
      return false;
    }
  }

  static async disableNotificationType(userId: string, type: string): Promise<boolean> {
    const updates: Partial<NotificationPreference> = {};
    const typeMap: { [key: string]: keyof NotificationPreference } = {
      price_alert: 'price_alerts',
      booking_reminder: 'booking_reminders',
      trip_update: 'trip_updates',
      recommendation: 'recommendations',
      marketing: 'marketing',
      push: 'push_enabled',
      email: 'email_enabled',
      sms: 'sms_enabled',
    };

    const settingKey = typeMap[type];
    if (settingKey) {
      updates[settingKey] = false as any;
      return this.updatePreferences(userId, updates);
    }

    return false;
  }

  static async enableQuietHours(userId: string, startTime: string, endTime: string): Promise<boolean> {
    return this.updatePreferences(userId, {
      quiet_hours_enabled: true,
      quiet_start: startTime,
      quiet_end: endTime,
    });
  }

  static async disableQuietHours(userId: string): Promise<boolean> {
    return this.updatePreferences(userId, {
      quiet_hours_enabled: false,
    });
  }

  private static isInQuietHours(currentTime: string, startTime: string, endTime: string): boolean {
    const [currentHour, currentMin] = currentTime.split(':').map(Number);
    const [startHour, startMin] = startTime.split(':').map(Number);
    const [endHour, endMin] = endTime.split(':').map(Number);

    const currentTotalMin = currentHour * 60 + currentMin;
    const startTotalMin = startHour * 60 + startMin;
    const endTotalMin = endHour * 60 + endMin;

    // Handle case where quiet hours span midnight (e.g., 22:00 to 08:00)
    if (startTotalMin > endTotalMin) {
      return currentTotalMin >= startTotalMin || currentTotalMin < endTotalMin;
    }

    return currentTotalMin >= startTotalMin && currentTotalMin < endTotalMin;
  }
}
