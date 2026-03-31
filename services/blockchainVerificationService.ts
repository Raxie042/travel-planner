// Mock implementation - blockchain features work in-memory
import { NotificationService } from './notificationService';
import * as crypto from 'expo-crypto';

// In-memory storage
const mockBookings = new Map<string, any>();
const mockReviews = new Map<string, any>();
const mockBlockchainRecords = new Map<string, any>();

interface BlockchainReview {
  review_id: string;
  user_id: string;
  property_id: string;
  rating: number;
  review_text: string;
  booking_hash: string;
  timestamp: string;
  blockchain_hash: string;
  verified: boolean;
}

export class BlockchainVerificationService {
  static async createBookingHash(
    userId: string,
    propertyId: string,
    checkIn: string,
    checkOut: string,
    transactionId: string
  ): Promise<string> {
    console.log('Mock: Creating booking hash for', userId);
    const dataToHash = `${userId}|${propertyId}|${checkIn}|${checkOut}|${transactionId}|${Date.now()}`;
    const hash = await crypto.digestStringAsync(
      crypto.CryptoDigestAlgorithm.SHA256,
      dataToHash
    );

    mockBlockchainRecords.set(hash, {
      type: 'booking',
      hash,
      data: { user_id: userId, property_id: propertyId, check_in: checkIn, check_out: checkOut },
      timestamp: new Date().toISOString(),
    });

    mockBookings.set(`${userId}-${propertyId}`, {
      user_id: userId,
      property_id: propertyId,
      blockchain_hash: hash,
      status: 'completed',
      check_out: checkOut,
    });

    return hash;
  }

  static async verifyReviewEligibility(
    userId: string,
    propertyId: string
  ): Promise<{ eligible: boolean; bookingHash?: string; message: string }> {
    console.log('Mock: Verifying review eligibility for', userId);
    const booking = mockBookings.get(`${userId}-${propertyId}`);

    if (!booking) {
      return {
        eligible: false,
        message: 'You can only review properties you have stayed at.',
      };
    }

    const existingReview = mockReviews.get(`${userId}-${propertyId}`);
    if (existingReview) {
      return {
        eligible: false,
        message: 'You have already reviewed this stay.',
      };
    }

    return {
      eligible: true,
      bookingHash: booking.blockchain_hash,
      message: 'You are eligible to write a verified review.',
    };
  }

  static async submitVerifiedReview(
    userId: string,
    propertyId: string,
    rating: number,
    reviewText: string,
    bookingHash: string
  ): Promise<BlockchainReview> {
    console.log('Mock: Submitting verified review for', userId);
    const reviewData = `${userId}|${propertyId}|${rating}|${reviewText}|${bookingHash}|${Date.now()}`;
    const reviewHash = await crypto.digestStringAsync(
      crypto.CryptoDigestAlgorithm.SHA256,
      reviewData
    );

    const review = {
      review_id: reviewHash.substring(0, 8),
      user_id: userId,
      property_id: propertyId,
      rating,
      review_text: reviewText,
      booking_hash: bookingHash,
      timestamp: new Date().toISOString(),
      blockchain_hash: reviewHash,
      verified: true,
    };

    mockReviews.set(`${userId}-${propertyId}`, review);
    mockBlockchainRecords.set(reviewHash, {
      type: 'review',
      hash: reviewHash,
      data: review,
      timestamp: new Date().toISOString(),
    });

    await NotificationService.sendNotification(
      userId,
      '✅ Verified Review Published!',
      'Your blockchain-verified review is now live. (+100 points)',
      { type: 'review_verified', review_hash: reviewHash }
    );

    return review;
  }

  static async verifyReview(reviewId: string): Promise<{
    verified: boolean;
    blockchainHash?: string;
    bookingConfirmed?: boolean;
  }> {
    console.log('Mock: Verifying review', reviewId);
    const review = Array.from(mockReviews.values()).find(r => r.review_id === reviewId);
    if (!review) return { verified: false };

    const blockchainRecord = mockBlockchainRecords.get(review.blockchain_hash);
    return {
      verified: review.verified && !!blockchainRecord,
      blockchainHash: review.blockchain_hash,
      bookingConfirmed: !!review.booking_hash,
    };
  }

  static async sendVerifiedReviewReminder(userId: string, bookingId: string) {
    console.log('Mock: Sending verified review reminder to', userId);
    await NotificationService.sendNotification(
      userId,
      '⭐ Write a Verified Review',
      'Share your experience and earn 100 bonus points!',
      { type: 'verified_review_reminder', booking_id: bookingId }
    );
  }

  static async getPropertyVerificationStats(propertyId: string) {
    console.log('Mock: Getting verification stats for', propertyId);
    const reviews = Array.from(mockReviews.values()).filter(r => r.property_id === propertyId);
    const verifiedReviews = reviews.filter(r => r.verified).length;
    const verificationRate = reviews.length ? (verifiedReviews / reviews.length) * 100 : 0;

    return {
      total_reviews: reviews.length,
      verified_reviews: verifiedReviews,
      verification_rate: Math.round(verificationRate),
      trustworthy: verificationRate > 70,
    };
  }

  static async generateBookingCertificate(bookingId: string): Promise<string> {
    console.log('Mock: Generating booking certificate for', bookingId);
    const certificateData = {
      booking_id: bookingId,
      issued_at: new Date().toISOString(),
    };

    const certificateHash = await crypto.digestStringAsync(
      crypto.CryptoDigestAlgorithm.SHA256,
      JSON.stringify(certificateData)
    );

    return certificateHash;
  }
}
