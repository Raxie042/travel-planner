import { supabase } from '../lib/supabase';
import { NotificationService } from './notificationService';

interface PriceHistory {
  date: string;
  price: number;
}

export class PredictivePricingService {
  // Analyze price trends and predict future changes
  static async analyzePriceTrends(propertyId: string): Promise<{
    trend: 'increasing' | 'decreasing' | 'stable';
    prediction: number;
    confidence: number;
  }> {
    try {
      // Get price history for last 30 days
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

      const { data: priceHistory } = await supabase
        .from('price_history')
        .select('price, recorded_at')
        .eq('property_id', propertyId)
        .gte('recorded_at', thirtyDaysAgo)
        .order('recorded_at', { ascending: true });

      if (!priceHistory || priceHistory.length < 3) {
        return { trend: 'stable', prediction: 0, confidence: 0 };
      }

      // Simple linear regression for trend
      const prices = priceHistory.map((h: any) => h.price);
      const n = prices.length;
      const sumX = n * (n - 1) / 2; // Sum of indices
      const sumY = prices.reduce((a: number, b: number) => a + b, 0);
      const sumXY = prices.reduce((acc: number, price: number, i: number) => acc + (i * price), 0);
      const sumX2 = n * (n - 1) * (2 * n - 1) / 6;

      const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
      const intercept = (sumY - slope * sumX) / n;

      // Predict next price
      const nextPrice = slope * n + intercept;
      const currentPrice = prices[prices.length - 1];
      const priceDiff = nextPrice - currentPrice;

      // Calculate confidence based on consistency of trend
      const variance = prices.reduce((acc: number, price: number, i: number) => {
        const predicted = slope * i + intercept;
        return acc + Math.pow(price - predicted, 2);
      }, 0) / n;
      const confidence = Math.max(0, Math.min(100, 100 - (variance / currentPrice) * 100));

      let trend: 'increasing' | 'decreasing' | 'stable' = 'stable';
      if (Math.abs(priceDiff) > currentPrice * 0.05) { // 5% threshold
        trend = priceDiff > 0 ? 'increasing' : 'decreasing';
      }

      return { trend, prediction: nextPrice, confidence };
    } catch (error) {
      console.error('Error analyzing price trends:', error);
      return { trend: 'stable', prediction: 0, confidence: 0 };
    }
  }

  // Send predictive price alerts
  static async sendPredictiveAlerts() {
    try {
      // Get all saved properties
      const { data: savedProperties } = await supabase
        .from('saved_properties')
        .select('user_id, property_id, properties(*)');

      if (!savedProperties) return;

      for (const saved of savedProperties) {
        const analysis = await this.analyzePriceTrends(saved.property_id);

        // Only send if confidence is high enough and trend is significant
        if (analysis.confidence > 70) {
          if (analysis.trend === 'increasing' && analysis.prediction > saved.properties.price_per_night * 1.1) {
            // Price likely to increase by 10%+
            await NotificationService.sendNotification(
              saved.user_id,
              '📈 Price Increase Predicted',
              `Our AI predicts "${saved.properties.title}" will increase to $${Math.round(analysis.prediction)}/night soon. Book now to save!`,
              {
                type: 'predictive_pricing',
                property_id: saved.property_id,
                current_price: saved.properties.price_per_night,
                predicted_price: Math.round(analysis.prediction),
                confidence: Math.round(analysis.confidence),
                trend: 'increasing',
              }
            );
          } else if (analysis.trend === 'decreasing' && analysis.prediction < saved.properties.price_per_night * 0.9) {
            // Price likely to decrease by 10%+
            await NotificationService.sendNotification(
              saved.user_id,
              '📉 Better Price Coming Soon',
              `Our AI predicts "${saved.properties.title}" may drop to $${Math.round(analysis.prediction)}/night. We'll notify you!`,
              {
                type: 'predictive_pricing',
                property_id: saved.property_id,
                current_price: saved.properties.price_per_night,
                predicted_price: Math.round(analysis.prediction),
                confidence: Math.round(analysis.confidence),
                trend: 'decreasing',
              }
            );
          }
        }
      }
    } catch (error) {
      console.error('Error sending predictive alerts:', error);
    }
  }

  // Check for seasonal patterns
  static async detectSeasonalPatterns(propertyId: string) {
    try {
      const oneYearAgo = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString();

      const { data: yearlyHistory } = await supabase
        .from('price_history')
        .select('price, recorded_at')
        .eq('property_id', propertyId)
        .gte('recorded_at', oneYearAgo)
        .order('recorded_at', { ascending: true });

      if (!yearlyHistory || yearlyHistory.length < 52) return null; // Need at least a year of weekly data

      // Group by month and find average prices
      const monthlyAverages = new Array(12).fill(0).map(() => ({ sum: 0, count: 0 }));
      
      yearlyHistory.forEach((record: any) => {
        const month = new Date(record.recorded_at).getMonth();
        monthlyAverages[month].sum += record.price;
        monthlyAverages[month].count++;
      });

      const avgByMonth = monthlyAverages.map(m => m.count > 0 ? m.sum / m.count : 0);
      
      // Find peak and low seasons
      const maxPrice = Math.max(...avgByMonth);
      const minPrice = Math.min(...avgByMonth.filter(p => p > 0));
      const peakMonth = avgByMonth.indexOf(maxPrice);
      const lowMonth = avgByMonth.indexOf(minPrice);

      return {
        peak_month: peakMonth,
        low_month: lowMonth,
        peak_price: maxPrice,
        low_price: minPrice,
        monthly_averages: avgByMonth,
      };
    } catch (error) {
      console.error('Error detecting seasonal patterns:', error);
      return null;
    }
  }

  // Notify about optimal booking time based on patterns
  static async sendOptimalBookingTimeAlert(userId: string, propertyId: string) {
    try {
      const patterns = await this.detectSeasonalPatterns(propertyId);
      if (!patterns) return;

      const currentMonth = new Date().getMonth();
      const { data: property } = await supabase
        .from('properties')
        .select('*')
        .eq('id', propertyId)
        .single();

      if (!property) return;

      // If we're approaching peak season
      const monthsUntilPeak = (patterns.peak_month - currentMonth + 12) % 12;
      if (monthsUntilPeak <= 2 && monthsUntilPeak > 0) {
        await NotificationService.sendNotification(
          userId,
          '⏰ Book Before Peak Season!',
          `"${property.title}" enters peak season in ${monthsUntilPeak} month${monthsUntilPeak === 1 ? '' : 's'}. Prices typically increase by ${Math.round((patterns.peak_price - property.price_per_night) / property.price_per_night * 100)}%!`,
          {
            type: 'seasonal_alert',
            property_id: propertyId,
            months_until_peak: monthsUntilPeak,
            current_price: property.price_per_night,
            peak_price: Math.round(patterns.peak_price),
          }
        );
      }
    } catch (error) {
      console.error('Error sending optimal booking time alert:', error);
    }
  }
}
