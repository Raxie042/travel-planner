import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { supabase } from '../lib/supabase';

export class NotificationService {
  private static handlerInitialized = false;

  private static async getNotificationsModule() {
    // Expo Go does not support remote push notifications on SDK 53+
    if (Constants.appOwnership === 'expo') {
      return null;
    }

    const Notifications = await import('expo-notifications');

    if (!this.handlerInitialized) {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: true,
          shouldShowBanner: true,
          shouldShowList: true,
        }),
      });
      this.handlerInitialized = true;
    }

    return Notifications;
  }

  private static async getDeviceModule() {
    if (Constants.appOwnership === 'expo') {
      return null;
    }
    return import('expo-device');
  }

  static async registerForPushNotifications() {
    let token: string | null = null;

    const Notifications = await this.getNotificationsModule();
    const Device = await this.getDeviceModule();
    if (!Notifications || !Device) {
      console.log('Push notifications are disabled in Expo Go. Use a development build.');
      return null;
    }

    if (Device.isDevice) {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.log('Failed to get push token for push notification!');
        return null;
      }

      // Get the token
      const projectId = Constants.expoConfig?.extra?.eas?.projectId;
      if (!projectId) {
        console.log('Project ID not found');
        return null;
      }

      try {
        const expoPushToken = await Notifications.getExpoPushTokenAsync({
          projectId,
        });
        token = expoPushToken.data;
        console.log('Expo Push Token:', token);

        // Save token to Supabase
        await this.savePushToken(token);
      } catch (error) {
        console.error('Error getting push token:', error);
      }
    } else {
      console.log('Must use physical device for Push Notifications');
    }

    if (Platform.OS === 'android') {
      Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }

    return token;
  }

  static async savePushToken(token: string) {
    try {
      // Supabase client is stubbed in this app; skip persistence here.
      if (!token) return;
      console.log('Push token captured (not persisted):', token);
    } catch (error) {
      console.error('Error saving push token:', error);
    }
  }

  static async scheduleTripReminders(trip: any) {
    const Notifications = await this.getNotificationsModule();
    if (!Notifications) return;

    // Reminder 1 day before
    const oneDayBefore = new Date(trip.start_date);
    oneDayBefore.setDate(oneDayBefore.getDate() - 1);

    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🚗 Trip Tomorrow!',
        body: `Your trip to ${trip.destination} starts tomorrow! Don't forget to pack.`,
        data: { tripId: trip.id, type: 'trip_reminder' },
        sound: 'default',
        badge: 1,
      },
      trigger: {
        date: oneDayBefore,
        channelId: 'trip-reminders',
      },
    });

    // Weather notification on trip start day
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🌤️ Weather Update',
        body: `Check today's weather for your trip to ${trip.destination}`,
        data: { tripId: trip.id, type: 'weather_update' },
      },
      trigger: {
        date: new Date(trip.start_date),
        channelId: 'weather',
      },
    });
  }

  static async sendDealNotification(property: any, discount: number) {
    const Notifications = await this.getNotificationsModule();
    if (!Notifications) return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🔥 Hot Deal Alert!',
        body: `${property.title} is now ${discount}% off! Book now before it's gone.`,
        data: { propertyId: property.id, type: 'price_drop' },
        sound: 'default',
      },
      trigger: null, // Send immediately
    });
  }

  static async sendBookingConfirmation(booking: any) {
    const Notifications = await this.getNotificationsModule();
    if (!Notifications) return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: '✅ Booking Confirmed!',
        body: `Your booking at ${booking.property_title} is confirmed. Check-in: ${booking.check_in}`,
        data: { bookingId: booking.id, type: 'booking_confirmation' },
        sound: 'default',
      },
      trigger: null,
    });
  }

  static async sendNotification(userId: string, title: string, message: string, data?: any) {
    try {
      const Notifications = await this.getNotificationsModule();
      if (!Notifications) return;

      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body: message,
          data: { ...data, userId },
          sound: 'default',
        },
        trigger: null, // Send immediately
      });
    } catch (error) {
      console.error('Error sending notification:', error);
    }
  }

  static async createNotificationChannels() {
    const Notifications = await this.getNotificationsModule();
    if (!Notifications) return;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('trip-reminders', {
        name: 'Trip Reminders',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#0066CC',
        sound: 'default',
      });

      await Notifications.setNotificationChannelAsync('price-drops', {
        name: 'Price Drop Alerts',
        importance: Notifications.AndroidImportance.DEFAULT,
        lightColor: '#FF5A5F',
      });

      await Notifications.setNotificationChannelAsync('weather', {
        name: 'Weather Updates',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
  }

  static async cancelAllNotifications() {
    const Notifications = await this.getNotificationsModule();
    if (!Notifications) return;
    await Notifications.cancelAllScheduledNotificationsAsync();
  }

  static async getPendingNotifications() {
    const Notifications = await this.getNotificationsModule();
    if (!Notifications) return [];
    return await Notifications.getAllScheduledNotificationsAsync();
  }
}

// Listen for incoming notifications
export const setupNotificationListeners = (navigation: any) => {
  if (Constants.appOwnership === 'expo') {
    return;
  }

  // Handle notification when app is in foreground
  import('expo-notifications').then((Notifications) => {
    Notifications.addNotificationReceivedListener((notification: any) => {
    console.log('Notification received:', notification);
    });

    // Handle notification tap
    Notifications.addNotificationResponseReceivedListener((response: any) => {
      const data = response.notification.request.content.data;
      
      // Navigate based on notification type
      if (data.tripId) {
        navigation.navigate('Recommendations', { tripId: data.tripId });
      } else if (data.propertyId) {
        // Fetch property and navigate
        navigation.navigate('PropertyDetails', { propertyId: data.propertyId });
      }
    });
  }).catch((error) => {
    console.warn('Notification listeners not available:', error);
  });
};