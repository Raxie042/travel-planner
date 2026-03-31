// Mock implementation - voice notification features work in-memory
// import * as Speech from 'expo-speech'; // Not installed
import { NotificationService } from './notificationService';

// In-memory storage
const mockVoiceDevices = new Map<string, any>();
const mockVoiceLogs = new Map<string, any[]>();

export class VoiceNotificationService {
  static async registerVoiceDevice(userId: string, deviceInfo: any) {
    console.log('Mock: Registering voice device for', userId);
    mockVoiceDevices.set(userId, {
      user_id: userId,
      device_type: deviceInfo.type || 'mobile',
      device_name: deviceInfo.name || 'Default Device',
      capabilities: { tts: true, wakeword: false },
      registered_at: new Date().toISOString(),
    });
    return { success: true };
  }

  static async getVoiceDevices(userId: string) {
    console.log('Mock: Getting voice devices for', userId);
    const device = mockVoiceDevices.get(userId);
    return device ? [device] : [];
  }

  static async sendVoiceNotification(userId: string, message: string, priority: 'low' | 'medium' | 'high' = 'medium') {
    console.log('Mock: Sending voice notification to', userId, message);
    
    // Text-to-speech would go here if expo-speech was installed
    // await Speech.speak(message, { language: 'en-US', pitch: 1.0, rate: 0.9 });

    const logs = mockVoiceLogs.get(userId) || [];
    logs.push({
      user_id: userId,
      message,
      priority,
      spoken_at: new Date().toISOString(),
    });
    mockVoiceLogs.set(userId, logs);

    return { delivered: true };
  }

  static async getVoiceNotificationStats(userId: string) {
    console.log('Mock: Getting voice notification stats for', userId);
    const logs = mockVoiceLogs.get(userId) || [];
    return {
      total_sent: logs.length,
      last_sent: logs.length > 0 ? logs[logs.length - 1].spoken_at : null,
      enabled: mockVoiceDevices.has(userId),
    };
  }

  static async readNotificationAloud(userId: string, notificationText: string) {
    console.log('Mock: Reading notification aloud for', userId, notificationText);
    // Text-to-speech would go here if expo-speech was installed
    // await Speech.speak(notificationText, { language: 'en-US', pitch: 1.0, rate: 0.9 });
  }

  static async checkPriceAlertsForVoice(userId: string) {
    console.log('Mock: Checking price alerts for voice notification');
    // Mock alerts
    const hasAlerts = Math.random() > 0.7;
    if (hasAlerts) {
      await this.sendVoiceNotification(
        userId,
        'Price alert: Your saved property just dropped by 15%!',
        'high'
      );
    }
  }

  static async checkUpcomingTripsForVoice(userId: string) {
    console.log('Mock: Checking upcoming trips for voice notification');
    // Mock trip check
    const hasUpcoming = Math.random() > 0.5;
    if (hasUpcoming) {
      await this.sendVoiceNotification(
        userId,
        'Reminder: Your trip to Paris starts in 3 days. Have you packed?',
        'medium'
      );
    }
  }
}
