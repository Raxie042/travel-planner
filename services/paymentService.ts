import { supabase } from '../lib/supabase';
import axios from 'axios';

/**
 * PAYMENT INTEGRATION SERVICE (Stripe)
 * Handles secure payments, refunds, and transaction management
 */

interface PaymentIntent {
  id: string;
  amount: number;
  currency: string;
  status: string;
  client_secret: string;
}

interface PaymentMethod {
  id: string;
  type: 'card' | 'bank_account';
  last4: string;
  brand?: string;
}

export class PaymentService {
  private static STRIPE_API_URL = 'https://api.stripe.com/v1';
  private static STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || '';

  // Create payment intent for booking
  static async createPaymentIntent(
    userId: string,
    bookingId: string,
    amount: number,
    currency: string = 'usd'
  ): Promise<PaymentIntent | null> {
    try {
      const response = await axios.post(
        `${this.STRIPE_API_URL}/payment_intents`,
        new URLSearchParams({
          amount: (amount * 100).toString(), // Stripe uses cents
          currency,
          'metadata[user_id]': userId,
          'metadata[booking_id]': bookingId,
          automatic_payment_methods: 'enabled',
        }),
        {
          headers: {
            'Authorization': `Bearer ${this.STRIPE_SECRET_KEY}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }
      );

      const paymentIntent = response.data;

      // Store payment intent
      await supabase.from('payment_intents').insert({
        payment_intent_id: paymentIntent.id,
        user_id: userId,
        booking_id: bookingId,
        amount: amount,
        currency: currency,
        status: paymentIntent.status,
        client_secret: paymentIntent.client_secret,
        created_at: new Date().toISOString(),
      });

      return {
        id: paymentIntent.id,
        amount: amount,
        currency: currency,
        status: paymentIntent.status,
        client_secret: paymentIntent.client_secret,
      };
    } catch (error) {
      console.error('Error creating payment intent:', error);
      return null;
    }
  }

  // Confirm payment
  static async confirmPayment(paymentIntentId: string): Promise<boolean> {
    try {
      const response = await axios.post(
        `${this.STRIPE_API_URL}/payment_intents/${paymentIntentId}/confirm`,
        {},
        {
          headers: {
            'Authorization': `Bearer ${this.STRIPE_SECRET_KEY}`,
          },
        }
      );

      const status = response.data.status;

      // Update database
      await supabase
        .from('payment_intents')
        .update({
          status: status,
          confirmed_at: new Date().toISOString(),
        })
        .eq('payment_intent_id', paymentIntentId);

      // If successful, update booking
      if (status === 'succeeded') {
        const { data: paymentIntent } = await supabase
          .from('payment_intents')
          .select('booking_id, user_id')
          .eq('payment_intent_id', paymentIntentId)
          .single();

        if (paymentIntent) {
          await this.handleSuccessfulPayment(paymentIntent.booking_id, paymentIntent.user_id);
        }
      }

      return status === 'succeeded';
    } catch (error) {
      console.error('Error confirming payment:', error);
      return false;
    }
  }

  // Handle successful payment
  private static async handleSuccessfulPayment(bookingId: string, userId: string) {
    try {
      // Update booking status
      await supabase
        .from('bookings')
        .update({
          status: 'confirmed',
          payment_status: 'paid',
          confirmed_at: new Date().toISOString(),
        })
        .eq('id', bookingId);

      // Create blockchain record
      const { BlockchainVerificationService } = require('./blockchainVerificationService');
      const { data: booking } = await supabase
        .from('bookings')
        .select('*')
        .eq('id', bookingId)
        .single();

      if (booking) {
        const blockchainHash = await BlockchainVerificationService.createBookingHash(
          userId,
          booking.property_id,
          booking.check_in,
          booking.check_out,
          booking.id
        );

        await supabase
          .from('bookings')
          .update({ blockchain_hash: blockchainHash })
          .eq('id', bookingId);
      }

      // Send confirmation notification
      const { NotificationService } = require('./notificationService');
      await NotificationService.sendNotification(
        userId,
        '✅ Booking Confirmed!',
        'Your payment was successful. Your trip is confirmed!',
        {
          type: 'booking_confirmed',
          booking_id: bookingId,
        }
      );

      // Trigger gamification
      const { GamificationService } = require('./gamificationService');
      await GamificationService.checkAchievements(userId);
    } catch (error) {
      console.error('Error handling successful payment:', error);
    }
  }

  // Process refund
  static async processRefund(
    paymentIntentId: string,
    amount?: number,
    reason?: string
  ): Promise<boolean> {
    try {
      const params: any = { payment_intent: paymentIntentId };
      if (amount) params.amount = amount * 100; // Convert to cents
      if (reason) params.reason = reason;

      const response = await axios.post(
        `${this.STRIPE_API_URL}/refunds`,
        new URLSearchParams(params),
        {
          headers: {
            'Authorization': `Bearer ${this.STRIPE_SECRET_KEY}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }
      );

      const refund = response.data;

      // Store refund record
      const { data: paymentIntent } = await supabase
        .from('payment_intents')
        .select('*')
        .eq('payment_intent_id', paymentIntentId)
        .single();

      if (paymentIntent) {
        await supabase.from('refunds').insert({
          refund_id: refund.id,
          payment_intent_id: paymentIntentId,
          booking_id: paymentIntent.booking_id,
          user_id: paymentIntent.user_id,
          amount: amount || paymentIntent.amount,
          reason: reason,
          status: refund.status,
          created_at: new Date().toISOString(),
        });

        // Update booking
        await supabase
          .from('bookings')
          .update({
            status: 'cancelled',
            payment_status: 'refunded',
          })
          .eq('id', paymentIntent.booking_id);

        // Notify user
        const { NotificationService } = require('./notificationService');
        await NotificationService.sendNotification(
          paymentIntent.user_id,
          '💰 Refund Processed',
          `Your refund of $${amount || paymentIntent.amount} has been processed.`,
          {
            type: 'refund_processed',
            booking_id: paymentIntent.booking_id,
            amount: amount || paymentIntent.amount,
          }
        );
      }

      return refund.status === 'succeeded';
    } catch (error) {
      console.error('Error processing refund:', error);
      return false;
    }
  }

  // Save payment method
  static async savePaymentMethod(
    userId: string,
    paymentMethodId: string
  ): Promise<boolean> {
    try {
      // Get or create Stripe customer
      let customerId = await this.getStripeCustomerId(userId);
      
      if (!customerId) {
        customerId = await this.createStripeCustomer(userId);
      }

      // Attach payment method to customer
      await axios.post(
        `${this.STRIPE_API_URL}/payment_methods/${paymentMethodId}/attach`,
        new URLSearchParams({ customer: customerId }),
        {
          headers: {
            'Authorization': `Bearer ${this.STRIPE_SECRET_KEY}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }
      );

      // Save to database
      await supabase.from('payment_methods').insert({
        user_id: userId,
        payment_method_id: paymentMethodId,
        customer_id: customerId,
        created_at: new Date().toISOString(),
      });

      return true;
    } catch (error) {
      console.error('Error saving payment method:', error);
      return false;
    }
  }

  // Get Stripe customer ID
  private static async getStripeCustomerId(userId: string): Promise<string | null> {
    try {
      const { data } = await supabase
        .from('stripe_customers')
        .select('customer_id')
        .eq('user_id', userId)
        .single();

      return data?.customer_id || null;
    } catch (error) {
      return null;
    }
  }

  // Create Stripe customer
  private static async createStripeCustomer(userId: string): Promise<string> {
    try {
      const { data: user } = await supabase.auth.getUser();
      
      const response = await axios.post(
        `${this.STRIPE_API_URL}/customers`,
        new URLSearchParams({
          email: user?.user?.email || '',
          'metadata[user_id]': userId,
        }),
        {
          headers: {
            'Authorization': `Bearer ${this.STRIPE_SECRET_KEY}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }
      );

      const customer = response.data;

      // Save customer ID
      await supabase.from('stripe_customers').insert({
        user_id: userId,
        customer_id: customer.id,
        created_at: new Date().toISOString(),
      });

      return customer.id;
    } catch (error) {
      console.error('Error creating Stripe customer:', error);
      throw error;
    }
  }

  // Get saved payment methods
  static async getSavedPaymentMethods(userId: string): Promise<PaymentMethod[]> {
    try {
      const customerId = await this.getStripeCustomerId(userId);
      if (!customerId) return [];

      const response = await axios.get(
        `${this.STRIPE_API_URL}/payment_methods?customer=${customerId}&type=card`,
        {
          headers: {
            'Authorization': `Bearer ${this.STRIPE_SECRET_KEY}`,
          },
        }
      );

      return response.data.data.map((pm: any) => ({
        id: pm.id,
        type: pm.type,
        last4: pm.card?.last4,
        brand: pm.card?.brand,
      }));
    } catch (error) {
      console.error('Error getting payment methods:', error);
      return [];
    }
  }

  // Calculate booking total with fees
  static calculateBookingTotal(
    pricePerNight: number,
    numberOfNights: number,
    serviceFeePercent: number = 12,
    taxPercent: number = 8
  ): {
    subtotal: number;
    service_fee: number;
    tax: number;
    total: number;
  } {
    const subtotal = pricePerNight * numberOfNights;
    const service_fee = subtotal * (serviceFeePercent / 100);
    const tax = subtotal * (taxPercent / 100);
    const total = subtotal + service_fee + tax;

    return {
      subtotal: Math.round(subtotal * 100) / 100,
      service_fee: Math.round(service_fee * 100) / 100,
      tax: Math.round(tax * 100) / 100,
      total: Math.round(total * 100) / 100,
    };
  }

  // Handle webhook from Stripe
  static async handleWebhook(event: any) {
    try {
      switch (event.type) {
        case 'payment_intent.succeeded':
          await this.handleSuccessfulPayment(
            event.data.object.metadata.booking_id,
            event.data.object.metadata.user_id
          );
          break;

        case 'payment_intent.payment_failed':
          // Handle failed payment
          console.log('Payment failed:', event.data.object);
          break;

        case 'charge.refunded':
          // Handle refund
          console.log('Refund processed:', event.data.object);
          break;

        default:
          console.log('Unhandled event type:', event.type);
      }
    } catch (error) {
      console.error('Error handling webhook:', error);
    }
  }
}
