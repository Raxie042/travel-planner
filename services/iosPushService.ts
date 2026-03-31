// @ts-nocheck
let ExpoSdk: any = null;
try {
  const mod = require('expo-server-sdk');
  ExpoSdk = mod?.Expo || mod;
} catch (e) {
  console.warn('expo-server-sdk not installed; server push features disabled.');
}

// Create a new Expo SDK client
const expo = ExpoSdk ? new ExpoSdk() : null;

export interface PushNotificationPayload {
  to: string;
  title: string;
  body: string;
  data?: any;
  sound?: 'default' | null;
  badge?: number;
}

export class IOSPushService {
  // Send push notification (for server use)
  static async sendPushNotification(payload: PushNotificationPayload) {
    try {
      if (!expo || !ExpoSdk) {
        throw new Error('Expo server SDK not available');
      }
      // Validate Expo push token
      if (!ExpoSdk.isExpoPushToken(payload.to)) {
        throw new Error(`Invalid Expo push token: ${payload.to}`);
      }

      // Send notification
      const receipts = await expo.sendPushNotificationsAsync([payload]);
      return receipts[0];
    } catch (error) {
      console.error('Error sending push notification:', error);
      throw error;
    }
  }

  // Send silent push notification (wakes app in background)
  static async sendSilentPushNotification(token: string, data: any) {
    const payload: PushNotificationPayload = {
      to: token,
      title: '', // Empty title for silent
      body: '', // Empty body for silent
      data: { ...data, silent: true },
      sound: null,
      badge: 0,
    };

    return this.sendPushNotification(payload);
  }

  // Send price drop notification
  static async sendPriceDropNotification(
    token: string, 
    propertyTitle: string, 
    discount: number
  ) {
    return this.sendPushNotification({
      to: token,
      title: '🔥 Price Drop Alert!',
      body: `${propertyTitle} is now ${discount}% off!`,
      data: { type: 'price_drop' },
      sound: 'default',
      badge: 1,
    });
  }

  // Send trip reminder
  static async sendTripReminder(token: string, destination: string, daysUntil: number) {
    let body = '';
    if (daysUntil === 0) {
      body = `Your trip to ${destination} starts today! 🎉`;
    } else {
      body = `Your trip to ${destination} starts in ${daysUntil} day${daysUntil > 1 ? 's' : ''}!`;
    }

    return this.sendPushNotification({
      to: token,
      title: '✈️ Trip Reminder',
      body,
      data: { type: 'trip_reminder' },
      sound: 'default',
    });
  }
}

// Handle push notification receipts
export async function handlePushReceipts(receiptIds: string[]) {
  try {
    const receipts = await expo.getPushNotificationReceiptsAsync(receiptIds);
    
    // The receipts specify whether Apple or Google successfully received the
    // notification and information about an error, if one occurred.
    for (const receiptId in receipts) {
      const receipt = receipts[receiptId];
      if (receipt.status === 'ok') {
        continue;
      } else if (receipt.status === 'error') {
        console.error(
          `There was an error sending a notification: ${receipt.message}`
        );
        if (receipt.details && receipt.details.error) {
          // The error codes are listed in the Expo documentation:
          // https://docs.expo.dev/push-notifications/sending-notifications/#individual-errors
          console.error(`The error code is ${receipt.details.error}`);
        }
      }
    }
  } catch (error) {
    console.error('Error handling push receipts:', error);
  }
}