// Mock implementation - emotion detection works in-memory
import { NotificationService } from './notificationService';

// In-memory storage
const mockEmotionData = new Map<string, any[]>();
const mockBehaviors = new Map<string, any[]>();

interface EmotionScore {
  happiness: number;
  stress: number;
  excitement: number;
  frustration: number;
  overall_sentiment: 'positive' | 'negative' | 'neutral';
}

interface UserInteractionPattern {
  rapid_clicks: number;
  session_duration: number;
  scroll_speed: number;
  error_encounters: number;
  successful_actions: number;
}

export class EmotionDetectionService {
  static async analyzeUserEmotion(userId: string): Promise<EmotionScore> {
    console.log('Mock: Analyzing emotion for', userId);
    const behaviors = mockBehaviors.get(userId) || [];

    if (behaviors.length === 0) {
      return this.getDefaultEmotion();
    }

    const patterns = this.extractInteractionPatterns(behaviors);
    const emotion = this.calculateEmotionScores(patterns);
    await this.storeEmotionData(userId, emotion);
    
    return emotion;
  }

  private static extractInteractionPatterns(behaviors: any[]): UserInteractionPattern {
    let rapidClicks = 0;
    let totalDuration = 0;
    let scrollSpeed = 0;
    let errorEncounters = 0;
    let successfulActions = 0;

    for (let i = 0; i < behaviors.length - 1; i++) {
      const current = behaviors[i];
      const next = behaviors[i + 1];
      
      // Detect rapid clicks (less than 1 second between actions)
      const timeDiff = new Date(current.timestamp).getTime() - new Date(next.timestamp).getTime();
      if (timeDiff < 1000 && current.event_type === next.event_type) {
        rapidClicks++;
      }

      // Track errors
      if (current.event_type === 'error' || current.metadata?.error) {
        errorEncounters++;
      }

      // Track successful actions
      if (current.event_type === 'book_property' || current.event_type === 'save_property') {
        successfulActions++;
      }

      totalDuration = timeDiff;
    }

    return {
      rapid_clicks: rapidClicks,
      session_duration: totalDuration,
      scroll_speed: scrollSpeed,
      error_encounters: errorEncounters,
      successful_actions: successfulActions,
    };
  }

  // Calculate emotion scores from patterns
  private static calculateEmotionScores(patterns: UserInteractionPattern): EmotionScore {
    let happiness = 50; // Base 50
    let stress = 50;
    let excitement = 50;
    let frustration = 50;

    // Rapid clicks indicate stress or urgency
    stress += Math.min(patterns.rapid_clicks * 5, 30);
    
    // Errors increase frustration
    frustration += Math.min(patterns.error_encounters * 15, 40);
    
    // Successful actions increase happiness and excitement
    happiness += Math.min(patterns.successful_actions * 10, 40);
    excitement += Math.min(patterns.successful_actions * 8, 30);
    
    // Long session with few errors indicates engagement (positive)
    if (patterns.session_duration > 300000 && patterns.error_encounters < 2) { // 5+ minutes
      happiness += 10;
      excitement += 15;
    }

    // Normalize scores (0-100)
    happiness = Math.min(Math.max(happiness, 0), 100);
    stress = Math.min(Math.max(stress, 0), 100);
    excitement = Math.min(Math.max(excitement, 0), 100);
    frustration = Math.min(Math.max(frustration, 0), 100);

    // Calculate overall sentiment
    const positiveScore = happiness + excitement;
    const negativeScore = stress + frustration;
    let overall_sentiment: 'positive' | 'negative' | 'neutral' = 'neutral';
    
    if (positiveScore > negativeScore + 30) {
      overall_sentiment = 'positive';
    } else if (negativeScore > positiveScore + 30) {
      overall_sentiment = 'negative';
    }

    return { happiness, stress, excitement, frustration, overall_sentiment };
  }

  private static async storeEmotionData(userId: string, emotion: EmotionScore) {
    console.log('Mock: Storing emotion data for', userId);
    const emotions = mockEmotionData.get(userId) || [];
    emotions.push({
      user_id: userId,
      ...emotion,
      timestamp: new Date().toISOString(),
    });
    mockEmotionData.set(userId, emotions);
  }

  // Send emotion-adaptive notification
  static async sendEmotionAdaptiveNotification(userId: string, baseMessage: string, propertyData?: any) {
    try {
      const emotion = await this.analyzeUserEmotion(userId);
      
      let adaptedMessage = baseMessage;
      let tone = '😊';

      if (emotion.overall_sentiment === 'positive') {
        // Enthusiastic tone
        tone = '🎉';
        adaptedMessage = `${tone} Great news! ${baseMessage}`;
      } else if (emotion.overall_sentiment === 'negative') {
        // Calm, helpful tone
        tone = '💙';
        adaptedMessage = `${tone} We're here to help. ${baseMessage}`;
      } else if (emotion.stress > 70) {
        // Stress-relief tone
        tone = '🌟';
        adaptedMessage = `${tone} Take a breath. ${baseMessage} - No rush!`;
      } else if (emotion.excitement > 75) {
        // Match excitement
        tone = '🚀';
        adaptedMessage = `${tone} You're going to love this! ${baseMessage}`;
      }

      await NotificationService.sendNotification(
        userId,
        'Personalized for You',
        adaptedMessage,
        {
          type: 'emotion_adaptive',
          emotion_data: emotion,
          ...propertyData,
        }
      );
    } catch (error) {
      console.error('Error sending emotion-adaptive notification:', error);
    }
  }

  // Get default emotion
  private static getDefaultEmotion(): EmotionScore {
    return {
      happiness: 50,
      stress: 50,
      excitement: 50,
      frustration: 50,
      overall_sentiment: 'neutral',
    };
  }

  static async getOptimalNotificationTime(userId: string): Promise<Date | null> {
    console.log('Mock: Getting optimal notification time for', userId);
    const emotions = mockEmotionData.get(userId) || [];

    if (emotions.length === 0) return null;

    const bestEmotion = emotions.reduce((best, current) => {
      return current.happiness > best.happiness ? current : best;
    });

    const bestHour = new Date(bestEmotion.timestamp).getHours();
    
    const optimalTime = new Date();
    optimalTime.setDate(optimalTime.getDate() + 1);
    optimalTime.setHours(bestHour, 0, 0, 0);

    return optimalTime;
  }
}
