/**
 * PAYMENT SERVICE - PHASE 3 (Dormant by default)
 * 
 * CRITICAL: This service is kept dormant until DIRECT_BOOKING is activated.
 * 
 * Design principles:
 * - All payments are SANDBOX by default
 * - Real payments only work when DIRECT_BOOKING feature is ACTIVE
 * - Never tied to trip lifecycle - completely isolated
 * - Emits events, never directly mutates state
 * - Failures are safe and recoverable
 */

import { eventBus, emitEvent } from './eventBus';
import {
  PaymentInitiatedEvent,
  PaymentSucceededEvent,
  PaymentFailedEvent,
  EventSource,
} from './events';
import { isFeatureActive, isFeatureDormant } from '../lib/featureFlags';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STRIPE_PUBLIC_KEY = process.env.EXPO_PUBLIC_STRIPE_KEY || '';
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || '';

/**
 * Payment Status
 */
export enum PaymentStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  SUCCEEDED = 'succeeded',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded',
}

export interface PaymentRequest {
  payment_id: string;
  booking_id: string;
  user_id: string;
  amount: number;
  currency: string;
  description: string;
  metadata?: Record<string, any>;
}

export interface PaymentResult {
  success: boolean;
  payment_id: string;
  stripe_id?: string;
  status: PaymentStatus;
  error?: string;
}

/**
 * Payment Service
 * Main class for handling payments
 */
export class PaymentService {
  /**
   * DORMANT CHECK
   * Fails gracefully if feature is not active
   */
  private static checkFeatureActive(): void {
    if (isFeatureDormant('DIRECT_BOOKING')) {
      throw new Error(
        'Direct bookings are disabled. DIRECT_BOOKING feature must be activated.'
      );
    }
  }

  /**
   * Check if payments are in sandbox mode
   * (True until Phase 3 goes live with real credentials)
   */
  private static isSandboxMode(): boolean {
    // Always sandbox unless explicitly overridden
    return !isFeatureActive('STRIPE_PAYMENTS');
  }

  /**
   * Initialize payment intent
   * @param request Payment request details
   * @returns Payment result with client secret or error
   */
  static async initializePayment(
    request: PaymentRequest
  ): Promise<PaymentResult> {
    try {
      this.checkFeatureActive();

      // Validate amount
      if (request.amount <= 0) {
        throw new Error('Payment amount must be positive');
      }

      // In sandbox mode, create local payment intent
      if (this.isSandboxMode()) {
        const paymentId = `pay_sandbox_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        // Emit event
        const event: PaymentInitiatedEvent = {
          type: 'payment.initiated',
          payment_id: paymentId,
          booking_id: request.booking_id,
          user_id: request.user_id,
          amount: request.amount,
          currency: request.currency,
          stripe_intent_id: 'sandbox_not_required',
          initiated_at: new Date().toISOString(),
        };

        await emitEvent(event, EventSource.API);

        // Store locally
        await AsyncStorage.setItem(
          `payment_${paymentId}`,
          JSON.stringify({
            status: PaymentStatus.PENDING,
            ...request,
            created_at: Date.now(),
          })
        );

        return {
          success: true,
          payment_id: paymentId,
          stripe_id: undefined,
          status: PaymentStatus.PENDING,
        };
      }

      // Real Stripe mode (only in Phase 3 with real credentials)
      // This code path is never executed unless STRIPE_PAYMENTS is ACTIVE
      if (!STRIPE_SECRET_KEY) {
        throw new Error('Stripe credentials not configured for real payments');
      }

      // TODO: Call real Stripe API
      // For now, throw error to force sandbox mode
      throw new Error('Real Stripe payments require proper configuration');
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);

      return {
        success: false,
        payment_id: request.payment_id,
        status: PaymentStatus.FAILED,
        error: errorMsg,
      };
    }
  }

  /**
   * Confirm payment
   * @param paymentId Payment ID to confirm
   * @returns Payment result
   */
  static async confirmPayment(paymentId: string): Promise<PaymentResult> {
    try {
      this.checkFeatureActive();

      // Retrieve payment from storage
      const stored = await AsyncStorage.getItem(`payment_${paymentId}`);
      if (!stored) {
        throw new Error(`Payment ${paymentId} not found`);
      }

      const payment = JSON.parse(stored);

      // In sandbox mode, always succeed
      if (this.isSandboxMode()) {
        payment.status = PaymentStatus.SUCCEEDED;
        payment.confirmed_at = Date.now();

        // Update storage
        await AsyncStorage.setItem(
          `payment_${paymentId}`,
          JSON.stringify(payment)
        );

        // Emit success event
        const event: PaymentSucceededEvent = {
          type: 'payment.succeeded',
          payment_id: paymentId,
          booking_id: payment.booking_id,
          user_id: payment.user_id,
          amount: payment.amount,
          stripe_id: `stripe_sandbox_${paymentId}`,
          succeeded_at: new Date().toISOString(),
        };

        await emitEvent(event, EventSource.API);

        return {
          success: true,
          payment_id: paymentId,
          stripe_id: `stripe_sandbox_${paymentId}`,
          status: PaymentStatus.SUCCEEDED,
        };
      }

      // Real confirmation (Phase 3 only)
      throw new Error('Real Stripe confirmation not yet implemented');
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);

      // Emit failure event
      const event: PaymentFailedEvent = {
        type: 'payment.failed',
        payment_id: paymentId,
        booking_id: '',
        user_id: '',
        reason: errorMsg,
        failed_at: new Date().toISOString(),
      };

      await emitEvent(event, EventSource.API);

      return {
        success: false,
        payment_id: paymentId,
        status: PaymentStatus.FAILED,
        error: errorMsg,
      };
    }
  }

  /**
   * Get payment status
   * @param paymentId Payment ID
   * @returns Current payment status
   */
  static async getPaymentStatus(paymentId: string): Promise<PaymentStatus> {
    try {
      const stored = await AsyncStorage.getItem(`payment_${paymentId}`);
      if (!stored) {
        throw new Error(`Payment ${paymentId} not found`);
      }

      const payment = JSON.parse(stored);
      return payment.status;
    } catch (error) {
      return PaymentStatus.FAILED;
    }
  }

  /**
   * Refund payment
   * Only works for succeeded payments
   */
  static async refundPayment(
    paymentId: string,
    reason?: string
  ): Promise<PaymentResult> {
    try {
      this.checkFeatureActive();

      const stored = await AsyncStorage.getItem(`payment_${paymentId}`);
      if (!stored) {
        throw new Error(`Payment ${paymentId} not found`);
      }

      const payment = JSON.parse(stored);

      if (payment.status !== PaymentStatus.SUCCEEDED) {
        throw new Error('Can only refund succeeded payments');
      }

      // In sandbox, always succeed
      if (this.isSandboxMode()) {
        payment.status = PaymentStatus.REFUNDED;
        payment.refunded_at = Date.now();
        payment.refund_reason = reason || 'No reason provided';

        await AsyncStorage.setItem(
          `payment_${paymentId}`,
          JSON.stringify(payment)
        );

        return {
          success: true,
          payment_id: paymentId,
          status: PaymentStatus.REFUNDED,
        };
      }

      throw new Error('Real refunds not yet implemented');
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);

      return {
        success: false,
        payment_id: paymentId,
        status: PaymentStatus.FAILED,
        error: errorMsg,
      };
    }
  }

  /**
   * Get all payments for a user (sandbox only)
   */
  static async getUserPayments(userId: string): Promise<PaymentRequest[]> {
    try {
      const stored = await AsyncStorage.getItem(`user_payments_${userId}`);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      return [];
    }
  }

  /**
   * Validate payment configuration
   * Run during startup to check Stripe setup
   */
  static validateConfiguration(): {
    sandbox: boolean;
    configured: boolean;
    error?: string;
  } {
    return {
      sandbox: this.isSandboxMode(),
      configured: !!STRIPE_PUBLIC_KEY,
      error: !STRIPE_PUBLIC_KEY ? 'Stripe public key not configured' : undefined,
    };
  }
}

/**
 * PAYMENT DOMAIN ISOLATION
 * 
 * These are the ONLY entry points for payments:
 * 1. initializePayment() - Create a payment
 * 2. confirmPayment() - Confirm a payment
 * 3. refundPayment() - Refund a payment
 * 4. getPaymentStatus() - Check status
 * 
 * Bookings DO NOT directly reference payments.
 * Communication happens through events only.
 */

export default PaymentService;
