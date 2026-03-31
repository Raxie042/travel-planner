// Mock implementation - AR notification features work in-memory
import * as Notifications from 'expo-notifications';

// In-memory storage
const mockARNotifications = new Map<string, any[]>();
const mockProperties = new Map<string, any>();

interface ARNotification {
  id: string;
  type: 'property_nearby' | 'price_drop' | 'travel_tip' | 'landmark_info';
  title: string;
  message: string;
  position: { latitude: number; longitude: number; altitude?: number };
  visual_data: { icon: string; color: string; animation: string };
  distance_meters: number;
  priority: 'low' | 'medium' | 'high';
}

export class ARNotificationService {
  static async createARPropertyNotification(
    userId: string,
    propertyId: string,
    userLocation: { latitude: number; longitude: number }
  ) {
    console.log('Mock: Creating AR property notification for', userId);
    const property = mockProperties.get(propertyId) || {
      title: 'Amazing Hotel',
      latitude: userLocation.latitude + 0.01,
      longitude: userLocation.longitude + 0.01,
      pricePerNight: 150,
    };

    const distance = this.calculateDistance(
      userLocation.latitude,
      userLocation.longitude,
      property.latitude,
      property.longitude
    );

    const arNotification: ARNotification = {
      id: `ar-${Date.now()}`,
      type: 'property_nearby',
      title: property.title,
      message: `$${property.pricePerNight}/night • ${Math.round(distance)}m away`,
      position: { latitude: property.latitude, longitude: property.longitude },
      visual_data: { icon: 'hotel', color: '#4CAF50', animation: 'pulse' },
      distance_meters: distance,
      priority: distance < 100 ? 'high' : 'medium',
    };

    const notifications = mockARNotifications.get(userId) || [];
    notifications.push(arNotification);
    mockARNotifications.set(userId, notifications);

    return arNotification;
  }

  private static calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371e3; // Earth radius in meters
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  }

  static async getNearbyARNotifications(
    userId: string,
    userLocation: { latitude: number; longitude: number },
    radius: number = 1000
  ) {
    console.log('Mock: Getting nearby AR notifications for', userId);
    const notifications = mockARNotifications.get(userId) || [];
    return notifications.filter(n => n.distance_meters <= radius);
  }

  static async trackARView(userId: string, notificationId: string) {
    console.log('Mock: Tracking AR view for', userId, notificationId);
  }

  static async createARPriceDropAlert(userId: string, propertyId: string, oldPrice: number, newPrice: number) {
    console.log('Mock: Creating AR price drop alert for', userId);
    const notification: ARNotification = {
      id: `ar-price-${Date.now()}`,
      type: 'price_drop',
      title: 'Price Drop Alert!',
      message: `Now $${newPrice} (was $${oldPrice})`,
      position: { latitude: 0, longitude: 0 },
      visual_data: { icon: 'sale', color: '#FF5722', animation: 'bounce' },
      distance_meters: 0,
      priority: 'high',
    };

    const notifications = mockARNotifications.get(userId) || [];
    notifications.push(notification);
    mockARNotifications.set(userId, notifications);

    return notification;
  }

  static async createARLandmarkNotification(
    userId: string,
    landmarkName: string,
    location: { latitude: number; longitude: number },
    info: string
  ) {
    console.log('Mock: Creating AR landmark notification for', userId);
    const notification: ARNotification = {
      id: `ar-landmark-${Date.now()}`,
      type: 'landmark_info',
      title: landmarkName,
      message: info,
      position: location,
      visual_data: { icon: 'landmark', color: '#2196F3', animation: 'fade' },
      distance_meters: 0,
      priority: 'medium',
    };

    const notifications = mockARNotifications.get(userId) || [];
    notifications.push(notification);
    mockARNotifications.set(userId, notifications);

    return notification;
  }

  static async storeARInteraction(userId: string, notificationId: string, interactionType: string) {
    console.log('Mock: Storing AR interaction for', userId, interactionType);
  }

  static async getARNotificationStats(userId: string) {
    console.log('Mock: Getting AR notification stats for', userId);
    const notifications = mockARNotifications.get(userId) || [];
    return {
      total_notifications: notifications.length,
      viewed: Math.floor(notifications.length * 0.7),
      interacted: Math.floor(notifications.length * 0.4),
      engagement_rate: 40,
    };
  }
}
