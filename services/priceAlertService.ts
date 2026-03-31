import { supabase } from '../lib/supabase';
import { NotificationService } from './notificationService';

export class PriceAlertService {
  static async createPriceAlert(userId: string, propertyId: string, targetPrice: number) {
    try {
      // Get current price
      const { data: property } = await supabase
        .from('properties')
        .select('price_per_night')
        .eq('id', propertyId)
        .single();

      if (!property) throw new Error('Property not found');

      await supabase
        .from('price_alerts')
        .upsert({
          user_id: userId,
          property_id: propertyId,
          original_price: property.price_per_night,
          target_price: targetPrice,
          is_active: true,
        });

      return true;
    } catch (error) {
      console.error('Error creating price alert:', error);
      return false;
    }
  }

  static async checkPriceDrops() {
    try {
      // Get all active price alerts
      const { data: alerts } = await supabase
        .from('price_alerts')
        .select(`
          *,
          properties (
            id,
            title,
            price_per_night,
            location,
            images
          ),
          user_settings (
            push_token,
            price_alerts
          )
        `)
        .eq('is_active', true);

      if (!alerts) return;

      for (const alert of alerts) {
        const currentPrice = alert.properties.price_per_night;
        const originalPrice = alert.original_price;
        const targetPrice = alert.target_price;

        // Check if price dropped below target
        if (currentPrice <= targetPrice) {
          const discount = Math.round((1 - currentPrice / originalPrice) * 100);
          
          // Send notification
          await NotificationService.sendDealNotification(
            alert.properties,
            discount
          );

          // Deactivate alert
          await supabase
            .from('price_alerts')
            .update({ is_active: false })
            .eq('id', alert.id);

          // Log notification
          await supabase
            .from('notification_logs')
            .insert({
              user_id: alert.user_id,
              type: 'price_drop',
              title: 'Price Drop Alert!',
              body: `${alert.properties.title} is now ${discount}% off!`,
              data: { propertyId: alert.properties.id },
            });
        }
      }
    } catch (error) {
      console.error('Error checking price drops:', error);
    }
  }

  static async getUserAlerts(userId: string) {
    const { data } = await supabase
      .from('price_alerts')
      .select(`
        *,
        properties (
          id,
          title,
          price_per_night,
          location,
          images
        )
      `)
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    return data || [];
  }

  static async deleteAlert(alertId: string) {
    await supabase
      .from('price_alerts')
      .delete()
      .eq('id', alertId);
  }
}

// Run price check every hour
export const startPriceMonitoring = () => {
  // In production, this would be a server-side cron job
  // For mobile app, we'll check when app opens
  PriceAlertService.checkPriceDrops();
  
  // Check every hour if app is open
  setInterval(() => {
    PriceAlertService.checkPriceDrops();
  }, 60 * 60 * 1000); // 1 hour
};