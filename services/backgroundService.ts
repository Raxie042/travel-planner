// @ts-nocheck
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { PriceAlertService } from './priceAlertService';
// Supabase removed - using new backend API instead

const BackgroundFetch = (() => {
  try {
    return require('expo-background-fetch');
  } catch (e) {
    console.warn('expo-background-fetch not installed; background tasks disabled.');
    return null;
  }
})();

const TaskManager = (() => {
  try {
    return require('expo-task-manager');
  } catch (e) {
    console.warn('expo-task-manager not installed; background tasks disabled.');
    return null;
  }
})();

const BackgroundFetchResult = BackgroundFetch?.BackgroundFetchResult || {
  NewData: 1,
  Failed: 2,
  NoData: 3,
};

const BACKGROUND_FETCH_TASK = 'price-alert-check';
const NOTIFICATION_FETCH_TASK = 'notification-check';

// iOS: Silent push notification handler
export async function registerSilentPushHandler() {
  if (Platform.OS !== 'ios') return;

  // This sets up the app to handle silent push notifications
  Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
      // If it's a silent notification (no alert/sound/badge)
      if (notification.request.content.data?.silent) {
        // Process in background
        await PriceAlertService.checkPriceDrops();
        return {
          shouldShowAlert: false,
          shouldPlaySound: false,
          shouldSetBadge: false,
          shouldShowBanner: false,
          shouldShowList: false,
        };
      }
      // Regular notification
      return {
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
      };
    },
  });
}

// Define background fetch task (works on both platforms)
TaskManager?.defineTask?.(BACKGROUND_FETCH_TASK, async () => {
  try {
    console.log('Background fetch running...');
    
    // Check price drops
    await PriceAlertService.checkPriceDrops();
    
    // Check for trip reminders
    await checkTripReminders();
    
    return BackgroundFetchResult.NewData;
  } catch (error) {
    console.error('Background fetch failed:', error);
    return BackgroundFetchResult.Failed;
  }
});

// Define notification check task
TaskManager?.defineTask?.(NOTIFICATION_FETCH_TASK, async () => {
  try {
    await checkPendingNotifications();
    return BackgroundFetchResult.NewData;
  } catch (error) {
    return BackgroundFetchResult.Failed;
  }
});

// Check for trip reminders
async function checkTripReminders() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const { data: trips } = await supabase
    .from('trips')
    .select('*')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .lt('start_date', new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()); // Starting in next 24h

  if (trips && trips.length > 0) {
    // We could schedule local notifications here
    console.log('Found upcoming trips:', trips.length);
  }
}

// Check for pending notifications to send
async function checkPendingNotifications() {
  // This would typically be server-side, but for demo:
  const { data: pending } = await supabase
    .from('pending_notifications')
    .select('*')
    .eq('sent', false)
    .lt('scheduled_for', new Date().toISOString());

  if (pending && pending.length > 0) {
    for (const notification of pending) {
      await sendNotificationToUser(notification);
    }
  }
}

async function sendNotificationToUser(notification: any) {
  // Implementation depends on your notification system
  console.log('Sending notification:', notification.id);
}

// Register background tasks with platform-specific settings
export async function registerBackgroundTasks() {
  if (!BackgroundFetch || !TaskManager) {
    console.warn('Background tasks unavailable; missing modules.');
    return;
  }
  try {
    // iOS: Register for background fetch
    if (Platform.OS === 'ios') {
      await BackgroundFetch.registerTaskAsync(BACKGROUND_FETCH_TASK, {
        minimumInterval: 15 * 60, // 15 minutes (minimum for iOS)
        stopOnTerminate: false,
        startOnBoot: true,
      });
      
      await BackgroundFetch.registerTaskAsync(NOTIFICATION_FETCH_TASK, {
        minimumInterval: 30 * 60, // 30 minutes
        stopOnTerminate: false,
        startOnBoot: true,
      });
    } 
    // Android: More flexible intervals
    else if (Platform.OS === 'android') {
      await BackgroundFetch.registerTaskAsync(BACKGROUND_FETCH_TASK, {
        minimumInterval: 60 * 60, // 1 hour
        stopOnTerminate: false,
        startOnBoot: true,
      });
      
      await BackgroundFetch.registerTaskAsync(NOTIFICATION_FETCH_TASK, {
        minimumInterval: 60 * 60, // 1 hour
        stopOnTerminate: false,
        startOnBoot: true,
      });
    }

    console.log('Background tasks registered for', Platform.OS);
  } catch (error) {
    console.log('Background task registration failed:', error);
  }
}

// Check if background tasks are registered
export async function checkBackgroundTaskStatus() {
  if (!BackgroundFetch || !TaskManager) {
    return { status: null, isRegistered: false, platform: Platform.OS };
  }

  const status = await BackgroundFetch.getStatusAsync();
  const isRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_FETCH_TASK);
  
  return {
    status,
    isRegistered,
    platform: Platform.OS,
  };
}

// Unregister tasks
export async function unregisterBackgroundTasks() {
  try {
    if (!BackgroundFetch) {
      return;
    }
    await BackgroundFetch.unregisterTaskAsync(BACKGROUND_FETCH_TASK);
    await BackgroundFetch.unregisterTaskAsync(NOTIFICATION_FETCH_TASK);
    console.log('Background tasks unregistered');
  } catch (error) {
    console.log('Background task unregistration failed:', error);
  }
}

// Check if we're allowed to run background tasks
export function canRunBackgroundTasks() {
  if (Platform.OS === 'ios') {
    // iOS has stricter rules - only certain app types can run in background
    // Travel apps with location updates have better background privileges
    return true; // We'll assume yes for now
  }
  return true; // Android is more permissive
}

// Schedule periodic tasks (alternative to background fetch)
export function schedulePeriodicTasks() {
  // This is a client-side scheduler for tasks that don't need background fetch
  // Useful for tasks that run when app is in foreground
  const { AppState: RNAppState } = require('react-native');
  let appState = RNAppState.currentState;
  
  const subscription = RNAppState.addEventListener('change', (nextAppState: string) => {
    if (nextAppState === 'active' && (appState === 'inactive' || appState === 'background')) {
      // App came to foreground, run checks
      try {
        PriceAlertService.checkPriceDrops().catch(err => {
          console.warn('Price drop check failed:', err);
        });
      } catch (error) {
        console.warn('Error in periodic task:', error);
      }
    }
    appState = nextAppState;
  });
}