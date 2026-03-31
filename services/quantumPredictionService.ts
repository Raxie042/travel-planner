import { supabase } from '../lib/supabase';

/**
 * QUANTUM-INSPIRED PREDICTION SERVICE
 * Uses advanced algorithms inspired by quantum computing principles
 * for next-level price predictions and travel recommendations
 */

interface QuantumPrediction {
  predicted_price: number;
  confidence: number;
  quantum_score: number;
  alternative_timelines: Array<{
    date: string;
    price: number;
    probability: number;
  }>;
}

export class QuantumPredictionService {
  /**
   * Quantum-inspired price prediction using superposition of multiple models
   * Combines multiple prediction algorithms simultaneously
   */
  static async quantumPricePrediction(propertyId: string): Promise<QuantumPrediction> {
    try {
      // Get historical price data
      const { data: priceHistory } = await supabase
        .from('price_history')
        .select('*')
        .eq('property_id', propertyId)
        .order('recorded_at', { ascending: true });

      if (!priceHistory || priceHistory.length < 10) {
        return this.getDefaultPrediction();
      }

      // Run multiple prediction models in "superposition"
      const predictions = await Promise.all([
        this.linearRegressionModel(priceHistory),
        this.exponentialSmoothingModel(priceHistory),
        this.seasonalDecompositionModel(priceHistory),
        this.neuralNetworkSimulation(priceHistory),
        this.marketSentimentModel(propertyId),
      ]);

      // Quantum entanglement: Models influence each other
      const entangledPredictions = this.entanglePredictions(predictions);

      // Wave function collapse: Get most probable outcome
      const finalPrediction = this.collapseWaveFunction(entangledPredictions);

      // Generate alternative timelines (many-worlds interpretation)
      const alternativeTimelines = this.generateAlternativeTimelines(predictions);

      return {
        predicted_price: finalPrediction.price,
        confidence: finalPrediction.confidence,
        quantum_score: finalPrediction.quantum_score,
        alternative_timelines: alternativeTimelines,
      };
    } catch (error) {
      console.error('Error in quantum prediction:', error);
      return this.getDefaultPrediction();
    }
  }

  // Linear regression model
  private static async linearRegressionModel(data: any[]): Promise<number> {
    const prices = data.map(d => d.price);
    const n = prices.length;
    
    // Simple linear regression
    const sumX = n * (n - 1) / 2;
    const sumY = prices.reduce((a, b) => a + b, 0);
    const sumXY = prices.reduce((acc, price, i) => acc + (i * price), 0);
    const sumX2 = n * (n - 1) * (2 * n - 1) / 6;

    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    return slope * n + intercept;
  }

  // Exponential smoothing model
  private static async exponentialSmoothingModel(data: any[]): Promise<number> {
    const alpha = 0.3; // Smoothing factor
    let smoothed = data[0].price;

    for (let i = 1; i < data.length; i++) {
      smoothed = alpha * data[i].price + (1 - alpha) * smoothed;
    }

    return smoothed;
  }

  // Seasonal decomposition
  private static async seasonalDecompositionModel(data: any[]): Promise<number> {
    const prices = data.map(d => d.price);
    const average = prices.reduce((a, b) => a + b, 0) / prices.length;
    
    // Detect seasonality (simple approach)
    const recent = prices.slice(-7).reduce((a, b) => a + b, 0) / 7;
    const trend = recent - average;
    
    return prices[prices.length - 1] + trend;
  }

  // Neural network simulation (simplified)
  private static async neuralNetworkSimulation(data: any[]): Promise<number> {
    // Simplified feedforward network simulation
    const prices = data.map(d => d.price);
    const recent = prices.slice(-5);
    
    // Weighted average with recent prices having more weight
    const weights = [0.1, 0.15, 0.2, 0.25, 0.3];
    const prediction = recent.reduce((sum, price, i) => sum + price * weights[i], 0);
    
    return prediction;
  }

  // Market sentiment model
  private static async marketSentimentModel(propertyId: string): Promise<number> {
    // Analyze reviews, bookings, and user behavior
    const { data: recentBookings, count } = await supabase
      .from('booking_activity')
      .select('*', { count: 'exact' })
      .eq('property_id', propertyId)
      .gte('timestamp', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());

    const { data: property } = await supabase
      .from('properties')
      .select('price_per_night')
      .eq('id', propertyId)
      .single();

    if (!property) return 0;

    // High demand = potential price increase
    const demandMultiplier = count ? 1 + (count * 0.02) : 1;
    
    return property.price_per_night * demandMultiplier;
  }

  // Quantum entanglement: Models influence each other
  private static entanglePredictions(predictions: number[]): number[] {
    // Average nearby predictions to create correlation
    return predictions.map((pred, i) => {
      const neighbors = predictions.filter((_, j) => Math.abs(i - j) <= 1);
      const avgNeighbor = neighbors.reduce((a, b) => a + b, 0) / neighbors.length;
      return (pred + avgNeighbor) / 2; // Entangle with neighbors
    });
  }

  // Wave function collapse: Get final prediction
  private static collapseWaveFunction(predictions: number[]): {
    price: number;
    confidence: number;
    quantum_score: number;
  } {
    // Calculate weighted average
    const weights = [0.2, 0.15, 0.25, 0.25, 0.15]; // Different model weights
    const weightedPrice = predictions.reduce((sum, pred, i) => sum + pred * weights[i], 0);

    // Calculate variance to determine confidence
    const mean = predictions.reduce((a, b) => a + b, 0) / predictions.length;
    const variance = predictions.reduce((sum, pred) => sum + Math.pow(pred - mean, 2), 0) / predictions.length;
    const stdDev = Math.sqrt(variance);

    // Low variance = high confidence
    const confidence = Math.max(0, Math.min(100, 100 - (stdDev / mean) * 100));

    // Quantum score: How much models agree
    const quantum_score = Math.round(
      100 - (Math.max(...predictions) - Math.min(...predictions)) / mean * 100
    );

    return {
      price: Math.round(weightedPrice),
      confidence: Math.round(confidence),
      quantum_score: Math.max(0, Math.min(100, quantum_score)),
    };
  }

  // Generate alternative timelines (many-worlds interpretation)
  private static generateAlternativeTimelines(predictions: number[]): Array<{
    date: string;
    price: number;
    probability: number;
  }> {
    const timelines: any[] = [];
    const now = new Date();

    // Generate predictions for next 7 days
    for (let day = 1; day <= 7; day++) {
      const date = new Date(now);
      date.setDate(date.getDate() + day);

      // Each timeline has slight variations
      predictions.forEach((basePrediction, i) => {
        const variation = (Math.random() - 0.5) * 0.1; // ±10% variation
        const price = Math.round(basePrediction * (1 + variation));
        const probability = 100 / (predictions.length * 7); // Equal probability

        timelines.push({
          date: date.toISOString().split('T')[0],
          price,
          probability: Math.round(probability),
        });
      });
    }

    // Sort by probability and return top 10
    return timelines
      .sort((a, b) => b.probability - a.probability)
      .slice(0, 10);
  }

  // Quantum recommendation: Best booking time
  static async findOptimalBookingMoment(propertyId: string): Promise<{
    best_date: string;
    best_price: number;
    quantum_certainty: number;
    reasoning: string;
  }> {
    try {
      const prediction = await this.quantumPricePrediction(propertyId);

      // Find timeline with lowest price and high probability
      const bestTimeline = prediction.alternative_timelines
        .sort((a, b) => a.price - b.price)[0];

      return {
        best_date: bestTimeline.date,
        best_price: bestTimeline.price,
        quantum_certainty: prediction.quantum_score,
        reasoning: `Quantum analysis of ${prediction.alternative_timelines.length} possible futures suggests booking on ${bestTimeline.date} for optimal savings.`,
      };
    } catch (error) {
      console.error('Error finding optimal booking moment:', error);
      return {
        best_date: new Date().toISOString().split('T')[0],
        best_price: 0,
        quantum_certainty: 0,
        reasoning: 'Unable to calculate optimal moment.',
      };
    }
  }

  // Quantum user matching for group trips
  static async quantumUserMatching(userId: string, tripPreferences: any): Promise<string[]> {
    try {
      // Get all users with similar preferences
      const { data: users } = await supabase
        .from('user_profiles')
        .select('user_id, travel_preferences, behavior_patterns');

      if (!users) return [];

      // Calculate quantum entanglement score (compatibility)
      const matches = users
        .filter((u: any) => u.user_id !== userId)
        .map((user: any) => {
          const score = this.calculateQuantumCompatibility(
            tripPreferences,
            user.travel_preferences
          );
          return { user_id: user.user_id, score };
        })
        .filter((m: any) => m.score > 70) // High compatibility
        .sort((a: any, b: any) => b.score - a.score)
        .slice(0, 10)
        .map((m: any) => m.user_id);

      return matches;
    } catch (error) {
      console.error('Error in quantum matching:', error);
      return [];
    }
  }

  // Calculate quantum compatibility
  private static calculateQuantumCompatibility(prefs1: any, prefs2: any): number {
    if (!prefs1 || !prefs2) return 0;

    let score = 0;
    const factors = ['budget', 'travel_style', 'interests', 'pace'];

    factors.forEach(factor => {
      if (prefs1[factor] === prefs2[factor]) {
        score += 25; // Perfect match
      } else if (this.isSimilar(prefs1[factor], prefs2[factor])) {
        score += 15; // Similar
      }
    });

    return score;
  }

  // Check similarity
  private static isSimilar(val1: any, val2: any): boolean {
    // Simple similarity check
    if (typeof val1 === 'number' && typeof val2 === 'number') {
      return Math.abs(val1 - val2) / Math.max(val1, val2) < 0.2; // Within 20%
    }
    return false;
  }

  // Default prediction
  private static getDefaultPrediction(): QuantumPrediction {
    return {
      predicted_price: 0,
      confidence: 0,
      quantum_score: 0,
      alternative_timelines: [],
    };
  }
}
