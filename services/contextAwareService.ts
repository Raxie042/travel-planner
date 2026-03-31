// Mock implementation - context-aware features work in-memory
import { NotificationService } from './notificationService';

export class ContextAwareService {
  static async getLocationContext(userId: string) {
    return {
      currentLocation: null,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      weather: { condition: 'clear', temperature: 72 }
    };
  }

  static async shouldSendNotification(userId: string, notificationType: string) {
    return true; // Always allow for now
  }

  static async getActiveTrips(userId: string) {
    return [];
  }

  static async scheduleContextAwareNotification(userId: string, title: string, message: string, data: any) {
    console.log('Mock: Context-aware notification scheduled');
    await NotificationService.sendNotification(userId, title, message, data);
    return { scheduled: true };
  }

  static async runAllContextChecks(userId: string) {
    console.log('Mock: Running all context checks for', userId);
    const location = await this.getLocationContext(userId);
    const trips = await this.getActiveTrips(userId);
    const context = await this.analyzeContext(userId);
    
    return {
      location,
      trips,
      context,
      checksComplete: true,
    };
  }

  static async analyzeContext(userId: string) {
    return {
      location: 'home',
      activity: 'stationary',
      bestTime: new Date()
    };
  }
}
