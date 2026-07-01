// @ts-nocheck
import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { supabase } from '../lib/supabase';
import { AINotificationService } from './aiNotificationService';
import { ContextAwareService } from './contextAwareService';

const SMART_NOTIFICATION_TASK = 'smart-notification-task';

TaskManager.defineTask(SMART_NOTIFICATION_TASK, async () => {
  try {
    console.log('Running smart notification task...');
    
    // Get all active users
    const { data: users } = await supabase
      .from('user_settings')
      .select('user_id')
      .eq('notifications_enabled', true)
      .eq('smart_features', true);

    if (!users) {
      return BackgroundFetch.BackgroundFetchResult.NoData;
    }

    for (const user of users) {
      try {
        // Run AI analysis for user
        await AINotificationService.analyzeUserForPatterns(user.user_id);
        
        // Run context checks
        await ContextAwareService.runAllContextChecks(user.user_id);
        
        // Generate and send smart notifications
        await generateSmartNotificationsForUser(user.user_id);
      } catch (error) {
        console.error(`Error processing user ${user.user_id}:`, error);
      }
    }

    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch (error) {
    console.error('Smart notification task failed:', error);
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

async function generateSmartNotificationsForUser(userId: string) {
  try {
    // Get user's recent behavior
    const { data: recentEvents } = await supabase
      .from('user_behavior')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(10);

    if (!recentEvents || recentEvents.length === 0) return;

    // Generate AI-powered notification
    const aiNotification = await AINotificationService.generateSmartNotification(
      userId,
      { recent_events: recentEvents }
    );

    // Save to database
    await supabase.from('smart_notifications').insert({
      user_id: userId,
      title: aiNotification.title,
      body: aiNotification.body,
      data: aiNotification.data,
      sent_at: new Date().toISOString(),
    });

    console.log(`Generated smart notification for user ${userId}`);
  } catch (error) {
    console.error(`Error generating notifications for user ${userId}:`, error);
  }
}

export async function registerSmartNotificationTask() {
  try {
    const interval = Platform.OS === 'ios' ? 15 * 60 : 60 * 60; // 15 min for iOS, 1 hour for Android
    
    await BackgroundFetch.registerTaskAsync(SMART_NOTIFICATION_TASK, {
      minimumInterval: interval,
      stopOnTerminate: false,
      startOnBoot: true,
    });
    
    console.log('Smart notification task registered');
    return true;
  } catch (error) {
    console.error('Failed to register smart notification task:', error);
    return false;
  }
}

export async function unregisterSmartNotificationTask() {
  try {
    await BackgroundFetch.unregisterTaskAsync(SMART_NOTIFICATION_TASK);
    console.log('Smart notification task unregistered');
  } catch (error) {
    console.error('Failed to unregister smart notification task:', error);
  }
}