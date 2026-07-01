// @ts-nocheck
import { supabase } from '../lib/supabase';
import { NotificationService } from './notificationService';
import axios from 'axios';
import * as MailComposer from 'expo-mail-composer';

/**
 * MULTIMODAL NOTIFICATIONS SERVICE
 * Combines Push, Email, SMS, and In-App notifications
 * Smart delivery across multiple channels
 */

interface NotificationChannels {
  push: boolean;
  email: boolean;
  sms: boolean;
  in_app: boolean;
  voice?: boolean;
}

interface MultimodalMessage {
  title: string;
  message: string;
  data?: any;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  channels: NotificationChannels;
}

export class MultimodalNotificationService {
  // Send notification across all enabled channels
  static async sendMultimodal(userId: string, notification: MultimodalMessage) {
    try {
      const results = {
        push: false,
        email: false,
        sms: false,
        in_app: false,
        voice: false,
      };

      // Get user contact preferences
      const { data: user } = await supabase
        .from('user_settings')
        .select('email, phone, push_enabled, email_enabled, sms_enabled')
        .eq('user_id', userId)
        .single();

      if (!user) return results;

      // Send Push Notification
      if (notification.channels.push && user.push_enabled) {
        try {
          await NotificationService.sendNotification(
            userId,
            notification.title,
            notification.message,
            notification.data
          );
          results.push = true;
        } catch (error) {
          console.error('Push notification failed:', error);
        }
      }

      // Send Email
      if (notification.channels.email && user.email_enabled && user.email) {
        try {
          await this.sendEmail(
            user.email,
            notification.title,
            notification.message,
            notification.data
          );
          results.email = true;
        } catch (error) {
          console.error('Email failed:', error);
        }
      }

      // Send SMS
      if (notification.channels.sms && user.sms_enabled && user.phone) {
        try {
          await this.sendSMS(user.phone, notification.title, notification.message);
          results.sms = true;
        } catch (error) {
          console.error('SMS failed:', error);
        }
      }

      // Store In-App Notification
      if (notification.channels.in_app) {
        try {
          await this.storeInAppNotification(userId, notification);
          results.in_app = true;
        } catch (error) {
          console.error('In-app storage failed:', error);
        }
      }

      // Log delivery
      await this.logMultimodalDelivery(userId, notification, results);

      return results;
    } catch (error) {
      console.error('Error sending multimodal notification:', error);
      return null;
    }
  }

  // Send Email
  private static async sendEmail(
    to: string,
    subject: string,
    body: string,
    data?: any
  ) {
    try {
      // Using a service like SendGrid, AWS SES, or similar
      const emailHtml = this.generateEmailHTML(subject, body, data);

      // Example with SendGrid
      await axios.post(
        'https://api.sendgrid.com/v3/mail/send',
        {
          personalizations: [
            {
              to: [{ email: to }],
              subject: subject,
            },
          ],
          from: {
            email: 'notifications@travelgenius.com',
            name: 'TravelGenius',
          },
          content: [
            {
              type: 'text/html',
              value: emailHtml,
            },
          ],
        },
        {
          headers: {
            'Authorization': `Bearer ${process.env.SENDGRID_API_KEY}`,
            'Content-Type': 'application/json',
          },
        }
      );

      console.log('Email sent successfully to:', to);
    } catch (error) {
      console.error('Error sending email:', error);
      throw error;
    }
  }

  // Generate HTML email template
  private static generateEmailHTML(subject: string, body: string, data?: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #0066CC; color: white; padding: 20px; text-align: center; }
          .content { padding: 30px; background: #f9f9f9; }
          .button { display: inline-block; padding: 12px 30px; background: #0066CC; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          .footer { text-align: center; padding: 20px; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>✈️ TravelGenius</h1>
          </div>
          <div class="content">
            <h2>${subject}</h2>
            <p>${body}</p>
            ${data?.cta_url ? `<a href="${data.cta_url}" class="button">${data.cta_text || 'View Details'}</a>` : ''}
          </div>
          <div class="footer">
            <p>TravelGenius - Your Smart Travel Companion</p>
            <p><a href="#">Unsubscribe</a> | <a href="#">Manage Preferences</a></p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  // Send SMS
  private static async sendSMS(phone: string, title: string, message: string) {
    try {
      // Using Twilio or similar SMS service
      await axios.post(
        `https://api.twilio.com/2010-04-01/Accounts/${process.env.TWILIO_ACCOUNT_SID}/Messages.json`,
        new URLSearchParams({
          To: phone,
          From: process.env.TWILIO_PHONE_NUMBER || '+1234567890',
          Body: `${title}: ${message}`,
        }),
        {
          auth: {
            username: process.env.TWILIO_ACCOUNT_SID || '',
            password: process.env.TWILIO_AUTH_TOKEN || '',
          },
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }
      );

      console.log('SMS sent successfully to:', phone);
    } catch (error) {
      console.error('Error sending SMS:', error);
      throw error;
    }
  }

  // Store in-app notification
  private static async storeInAppNotification(userId: string, notification: MultimodalMessage) {
    try {
      await supabase.from('in_app_notifications').insert({
        user_id: userId,
        title: notification.title,
        message: notification.message,
        data: notification.data,
        priority: notification.priority,
        read: false,
        created_at: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error storing in-app notification:', error);
      throw error;
    }
  }

  // Log multimodal delivery
  private static async logMultimodalDelivery(
    userId: string,
    notification: MultimodalMessage,
    results: any
  ) {
    try {
      await supabase.from('notification_delivery_log').insert({
        user_id: userId,
        title: notification.title,
        channels_attempted: notification.channels,
        channels_successful: results,
        priority: notification.priority,
        sent_at: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error logging delivery:', error);
    }
  }

  // Smart channel selection based on priority and time
  static getOptimalChannels(priority: string, timeOfDay: number): NotificationChannels {
    const channels: NotificationChannels = {
      push: false,
      email: false,
      sms: false,
      in_app: true, // Always store in-app
    };

    if (priority === 'urgent') {
      // Urgent: All channels
      channels.push = true;
      channels.email = true;
      channels.sms = true;
    } else if (priority === 'high') {
      // High priority: Push + Email
      channels.push = true;
      channels.email = true;
    } else if (priority === 'medium') {
      // Medium: Push during day, email otherwise
      if (timeOfDay >= 8 && timeOfDay <= 21) {
        channels.push = true;
      } else {
        channels.email = true;
      }
    } else {
      // Low: Email only
      channels.email = true;
    }

    return channels;
  }

  // Send with smart channel selection
  static async sendSmart(
    userId: string,
    title: string,
    message: string,
    priority: 'low' | 'medium' | 'high' | 'urgent' = 'medium',
    data?: any
  ) {
    const timeOfDay = new Date().getHours();
    const channels = this.getOptimalChannels(priority, timeOfDay);

    return await this.sendMultimodal(userId, {
      title,
      message,
      data,
      priority,
      channels,
    });
  }

  // Send price alert across all channels
  static async sendPriceAlertMultimodal(
    userId: string,
    propertyTitle: string,
    oldPrice: number,
    newPrice: number,
    propertyUrl: string
  ) {
    const savings = oldPrice - newPrice;
    const savingsPercent = Math.round((savings / oldPrice) * 100);

    return await this.sendMultimodal(userId, {
      title: `💰 ${savingsPercent}% Price Drop!`,
      message: `${propertyTitle} dropped from $${oldPrice} to $${newPrice}. Save $${savings}!`,
      data: {
        type: 'price_drop',
        property_title: propertyTitle,
        old_price: oldPrice,
        new_price: newPrice,
        cta_url: propertyUrl,
        cta_text: 'Book Now',
      },
      priority: 'high',
      channels: {
        push: true,
        email: true,
        sms: true,
        in_app: true,
      },
    });
  }

  // Get user's notification preferences
  static async getUserChannelPreferences(userId: string): Promise<NotificationChannels> {
    try {
      const { data } = await supabase
        .from('user_settings')
        .select('push_enabled, email_enabled, sms_enabled')
        .eq('user_id', userId)
        .single();

      return {
        push: data?.push_enabled ?? true,
        email: data?.email_enabled ?? true,
        sms: data?.sms_enabled ?? false,
        in_app: true,
      };
    } catch (error) {
      console.error('Error getting channel preferences:', error);
      return { push: true, email: false, sms: false, in_app: true };
    }
  }

  // Update channel preferences
  static async updateChannelPreferences(userId: string, channels: Partial<NotificationChannels>) {
    try {
      await supabase
        .from('user_settings')
        .upsert({
          user_id: userId,
          push_enabled: channels.push,
          email_enabled: channels.email,
          sms_enabled: channels.sms,
        });
    } catch (error) {
      console.error('Error updating preferences:', error);
    }
  }
}
