// @ts-nocheck
import BackgroundService from 'react-native-background-actions';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

const sleep = (time: number) => new Promise<void>((resolve) => setTimeout(() => resolve(), time));

// Background task options
const options = {
  taskName: 'TravelGenius Background',
  taskTitle: 'Checking for travel deals...',
  taskDesc: 'Monitoring price drops and trip updates',
  taskIcon: {
    name: 'ic_launcher',
    type: 'mipmap',
  },
  color: '#0066CC',
  parameters: {
    delay: 1000,
  },
};

// The actual background task
const backgroundTask = async (taskData: any) => {
  const { PriceAlertService } = require('./priceAlertService');
  
  await new Promise(async (resolve) => {
    // Run continuously in background
    for (let i = 0; BackgroundService.isRunning(); i++) {
      if (Platform.OS === 'ios') {
        // iOS: Limited to 30 seconds of execution time
        await PriceAlertService.checkPriceDrops();
        await BackgroundService.updateNotification({ 
          taskDesc: `Checked ${i + 1} times` 
        });
        await sleep(30 * 60 * 1000); // Wait 30 minutes for iOS
      } else {
        // Android: Can run longer
        await PriceAlertService.checkPriceDrops();
        await BackgroundService.updateNotification({ 
          taskDesc: `Checked ${i + 1} times` 
        });
        await sleep(60 * 60 * 1000); // Wait 1 hour for Android
      }
    }
  });
};

export async function startAdvancedBackgroundTask() {
  try {
    const isExpoGo = Constants.appOwnership === 'expo';
    if (isExpoGo || !BackgroundService?.start) {
      console.warn('Advanced background tasks are not supported in Expo Go. Use a development build.');
      return false;
    }

    await BackgroundService.start(backgroundTask, options);
    console.log('Advanced background task started');
    return true;
  } catch (error) {
    console.error('Failed to start advanced background task:', error);
    return false;
  }
}

export async function stopAdvancedBackgroundTask() {
  if (!BackgroundService?.stop) return;
  await BackgroundService.stop();
  console.log('Advanced background task stopped');
}