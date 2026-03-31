import { supabase } from '../lib/supabase';
import { NotificationService } from './notificationService';

export class SocialProofService {
  // Track booking activity for social proof
  static async trackBooking(propertyId: string, userId: string) {
    try {
      await supabase.from('booking_activity').insert({
        property_id: propertyId,
        user_id: userId,
        timestamp: new Date().toISOString(),
      });

      // Trigger social proof notifications for users watching this property
      await this.sendSocialProofNotifications(propertyId);
    } catch (error) {
      console.error('Error tracking booking:', error);
    }
  }

  // Send "X people booked this" notifications
  static async sendSocialProofNotifications(propertyId: string) {
    try {
      // Get booking count in last 24 hours
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      
      const { data: bookings, count } = await supabase
        .from('booking_activity')
        .select('*', { count: 'exact' })
        .eq('property_id', propertyId)
        .gte('timestamp', twentyFourHoursAgo);

      if (count && count > 0) {
        // Get users who saved this property
        const { data: watchers } = await supabase
          .from('saved_properties')
          .select('user_id, properties(*)')
          .eq('property_id', propertyId);

        if (watchers && watchers.length > 0) {
          for (const watcher of watchers) {
            await NotificationService.sendNotification(
              watcher.user_id,
              '🔥 Hot Property Alert!',
              `${count} ${count === 1 ? 'person has' : 'people have'} booked "${watcher.properties.title}" in the last 24 hours!`,
              {
                type: 'social_proof',
                property_id: propertyId,
                booking_count: count,
              }
            );
          }
        }
      }
    } catch (error) {
      console.error('Error sending social proof notifications:', error);
    }
  }

  // Get viewing activity (for "X people viewing now")
  static async getViewingActivity(propertyId: string): Promise<number> {
    try {
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      
      const { data: events, count } = await supabase
        .from('user_behavior')
        .select('user_id', { count: 'exact' })
        .eq('event_type', 'view_property')
        .eq('metadata->property_id', propertyId)
        .gte('timestamp', fiveMinutesAgo);

      return count || 0;
    } catch (error) {
      console.error('Error getting viewing activity:', error);
      return 0;
    }
  }

  // Send scarcity notifications
  static async sendScarcityAlert(propertyId: string, remainingRooms: number) {
    try {
      if (remainingRooms <= 3 && remainingRooms > 0) {
        const { data: watchers } = await supabase
          .from('saved_properties')
          .select('user_id, properties(*)')
          .eq('property_id', propertyId);

        if (watchers && watchers.length > 0) {
          for (const watcher of watchers) {
            await NotificationService.sendNotification(
              watcher.user_id,
              '⚠️ Only a Few Left!',
              `Only ${remainingRooms} room${remainingRooms === 1 ? '' : 's'} left at "${watcher.properties.title}"`,
              {
                type: 'scarcity',
                property_id: propertyId,
                remaining_rooms: remainingRooms,
              }
            );
          }
        }
      }
    } catch (error) {
      console.error('Error sending scarcity alert:', error);
    }
  }
}
