// Mock implementation - review reminder features work in-memory
import { NotificationService } from './notificationService';

// In-memory storage
const mockPendingReminders = new Map<string, any[]>();
const mockReviews = new Map<string, any>();

export class ReviewReminderService {
  static async scheduleReviewReminder(tripId: string) {
    console.log('Mock: Scheduling review reminder for trip', tripId);
    
    const mockTrip = {
      id: tripId,
      user_id: 'user-123',
      property_id: 'property-456',
      property_title: 'Amazing Hotel',
      check_out: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    };

    const reminders = mockPendingReminders.get(mockTrip.user_id) || [];
    reminders.push({
      trip_id: tripId,
      property_id: mockTrip.property_id,
      scheduled_for: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000).toISOString(),
      sent: false,
    });
    mockPendingReminders.set(mockTrip.user_id, reminders);

    return { scheduled: true };
  }

  static async checkPendingReviewReminders() {
    console.log('Mock: Checking pending review reminders');
    
    for (const [userId, reminders] of mockPendingReminders.entries()) {
      for (const reminder of reminders) {
        if (!reminder.sent && new Date(reminder.scheduled_for) <= new Date()) {
          const hasReview = mockReviews.has(`${userId}-${reminder.property_id}`);
          
          if (!hasReview) {
            await NotificationService.sendNotification(
              userId,
              '⭐ Share Your Experience',
              'How was your recent stay? Write a review and earn points!',
              {
                type: 'review_reminder',
                trip_id: reminder.trip_id,
                property_id: reminder.property_id,
              }
            );

            reminder.sent = true;
          }
        }
      }
    }
  }

  static async sendReviewReminder(tripId: string) {
    console.log('Mock: Sending review reminder for trip', tripId);
    
    const mockTrip = {
      id: tripId,
      user_id: 'user-123',
      property_id: 'property-456',
      property_title: 'Amazing Hotel',
    };

    await NotificationService.sendNotification(
      mockTrip.user_id,
      '⭐ Share Your Experience',
      `How was your stay at ${mockTrip.property_title}? Your review helps other travelers!`,
      {
        type: 'review_reminder',
        trip_id: tripId,
        property_id: mockTrip.property_id,
      }
    );

    return { sent: true };
  }

  static async markReviewComplete(userId: string, propertyId: string) {
    console.log('Mock: Marking review complete for', userId, propertyId);
    mockReviews.set(`${userId}-${propertyId}`, {
      user_id: userId,
      property_id: propertyId,
      completed_at: new Date().toISOString(),
    });
  }
}
