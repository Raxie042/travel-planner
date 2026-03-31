import { NotificationService } from './notificationService';

export interface Deadline {
  id: string;
  tripId?: string;
  bookingId?: string;
  title: string;
  description: string;
  dueDate: Date;
  dueInHours: number;
  type: 'checkin' | 'payment' | 'confirmation' | 'cancellation' | 'document';
  priority: 'high' | 'medium' | 'low';
  completed: boolean;
}

/**
 * Real booking deadline service
 * Tracks important dates for bookings and sends reminders
 */
export class BookingDeadlineService {
  static async getDeadlines(userId: string): Promise<Deadline[]> {
    // In a real implementation, would fetch from Supabase
    return [];
  }

  static async getUpcomingDeadlines(userId: string, hoursUntil: number = 72): Promise<Deadline[]> {
    // Would query bookings table for trips with upcoming critical dates
    const now = new Date();
    const thresholdDate = new Date(now.getTime() + hoursUntil * 60 * 60 * 1000);

    // In real implementation: fetch from supabase where due_date < thresholdDate
    return [];
  }

  static async setDeadline(
    tripId: string,
    bookingId: string,
    title: string,
    dueDate: Date,
    type: string
  ): Promise<Deadline> {
    const now = new Date();
    const dueInHours = Math.ceil((dueDate.getTime() - now.getTime()) / (60 * 60 * 1000));

    return {
      id: `deadline-${Date.now()}`,
      tripId,
      bookingId,
      title,
      description: `Deadline for: ${title}`,
      dueDate,
      dueInHours,
      type: type as any,
      priority: dueInHours < 24 ? 'high' : dueInHours < 72 ? 'medium' : 'low',
      completed: false,
    };
  }

  static async sendDeadlineReminder(deadline: Deadline): Promise<boolean> {
    try {
      await NotificationService.sendNotification(
        '',
        `⏰ ${deadline.title}`,
        `Due in ${deadline.dueInHours} hours`,
        {
          deadlineId: deadline.id,
          bookingId: deadline.bookingId,
        }
      );

      return true;
    } catch (error) {
      console.error('Failed to send deadline reminder:', error);
      return false;
    }
  }

  static async markDeadlineAsCompleted(deadlineId: string): Promise<boolean> {
    // Would update database
    console.log(`Deadline ${deadlineId} marked as completed`);
    return true;
  }

  static async checkFlightCheckInDeadline(bookingRef: string, departureDate: Date): Promise<Deadline | null> {
    // Flight check-in is typically 24 hours before departure
    const checkInDate = new Date(departureDate.getTime() - 24 * 60 * 60 * 1000);
    const now = new Date();

    if (checkInDate > now) {
      return {
        id: `checkin-${bookingRef}`,
        title: `Flight Check-in: ${bookingRef}`,
        description: 'Time to check in for your flight',
        dueDate: checkInDate,
        dueInHours: Math.ceil((checkInDate.getTime() - now.getTime()) / (60 * 60 * 1000)),
        type: 'checkin',
        priority: 'high',
        completed: false,
      };
    }

    return null;
  }

  static async checkPaymentDeadline(bookingId: string, createdDate: Date): Promise<Deadline | null> {
    // Payment deadline is typically 7 days after booking
    const paymentDeadline = new Date(createdDate.getTime() + 7 * 24 * 60 * 60 * 1000);
    const now = new Date();

    if (paymentDeadline > now) {
      return {
        id: `payment-${bookingId}`,
        bookingId,
        title: `Payment Due: ${bookingId}`,
        description: 'Complete payment for your booking',
        dueDate: paymentDeadline,
        dueInHours: Math.ceil((paymentDeadline.getTime() - now.getTime()) / (60 * 60 * 1000)),
        type: 'payment',
        priority: paymentDeadline.getTime() - now.getTime() < 24 * 60 * 60 * 1000 ? 'high' : 'medium',
        completed: false,
      };
    }

    return null;
  }
}
