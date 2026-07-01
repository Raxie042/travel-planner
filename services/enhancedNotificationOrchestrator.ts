// @ts-nocheck
import { SocialProofService } from './socialProofService';
import { GamificationService } from './gamificationService';
import { ReviewReminderService } from './reviewReminderService';
import { BookingDeadlineService } from './bookingDeadlineService';
import { PredictivePricingService } from './predictivePricingService';
import { ContextAwareService } from './contextAwareService';

/**
 * ENHANCED NOTIFICATION ORCHESTRATOR
 * Coordinates all advanced notification features
 */
export class EnhancedNotificationOrchestrator {
  // Run all notification checks (call this periodically)
  static async runAllChecks(userId?: string) {
    try {
      console.log('🚀 Running enhanced notification checks...');

      // Social Proof & Scarcity
      await this.checkSocialProofAlerts();

      // Predictive Pricing
      await PredictivePricingService.sendPredictiveAlerts();

      // Booking Deadlines
      await BookingDeadlineService.checkDeadlines();
      await BookingDeadlineService.sendLastChanceReminders();
      await BookingDeadlineService.createAutomaticDeadlines();

      // Review Reminders
      await ReviewReminderService.checkPendingReminders();

      // Gamification checks (if user specified)
      if (userId) {
        await GamificationService.checkAchievements(userId);
      }

      // Context-aware checks
      if (userId) {
        await ContextAwareService.runAllContextChecks(userId);
      }

      console.log('✅ Enhanced notification checks completed');
    } catch (error) {
      console.error('❌ Error in enhanced notification checks:', error);
    }
  }

  // Check social proof alerts for trending properties
  private static async checkSocialProofAlerts() {
    // This would typically query recent bookings and send alerts
    // Implementation depends on your booking tracking system
    console.log('Checking social proof alerts...');
  }

  // Track user action and trigger relevant notifications
  static async onUserAction(
    userId: string,
    action: string,
    metadata: any
  ) {
    try {
      switch (action) {
        case 'book_property':
          // Track for social proof
          await SocialProofService.trackBooking(metadata.propertyId, userId);
          
          // Schedule review reminder
          await ReviewReminderService.scheduleReviewReminder(
            userId,
            metadata.tripId,
            metadata.propertyId
          );
          
          // Check achievements
          await GamificationService.checkAchievements(userId);
          break;

        case 'view_property':
          // Track view count
          // Could trigger "X people viewing now" alerts
          break;

        case 'save_property':
          // Set up predictive pricing monitoring
          await PredictivePricingService.sendOptimalBookingTimeAlert(
            userId,
            metadata.propertyId
          );
          break;

        case 'write_review':
          // Award points
          await GamificationService.addPoints(userId, 50);
          await GamificationService.checkAchievements(userId);
          break;

        case 'price_alert_saved':
          // Track for money saved gamification
          break;
      }
    } catch (error) {
      console.error('Error handling user action:', error);
    }
  }

  // Get notification statistics for user
  static async getNotificationStats(userId: string) {
    try {
      const stats = await GamificationService.getUserStats(userId);
      
      return {
        user_stats: stats,
        achievements_unlocked: (await GamificationService.checkAchievements(userId)),
        // Add more stats as needed
      };
    } catch (error) {
      console.error('Error getting notification stats:', error);
      return null;
    }
  }

  // Emergency: Send urgent notification to all users
  static async sendBroadcastAlert(title: string, message: string, data?: any) {
    // Implementation for system-wide alerts
    console.log('Broadcasting alert:', title);
  }
}

// Export all services for direct access if needed
export {
  SocialProofService,
  GamificationService,
  ReviewReminderService,
  BookingDeadlineService,
  PredictivePricingService,
};
