import { supabase } from '../lib/supabase';
import { NotificationService } from './notificationService';

interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  points: number;
  condition: (stats: UserStats) => boolean;
}

interface UserStats {
  trips_booked: number;
  properties_viewed: number;
  reviews_written: number;
  money_saved: number;
  countries_visited: number;
}

export class GamificationService {
  static achievements: Achievement[] = [
    {
      id: 'first_trip',
      title: '🌟 First Adventure',
      description: 'Book your first trip',
      icon: '🎉',
      points: 100,
      condition: (stats) => stats.trips_booked >= 1,
    },
    {
      id: 'savvy_saver',
      title: '💰 Savvy Saver',
      description: 'Save $100+ with price alerts',
      icon: '💸',
      points: 250,
      condition: (stats) => stats.money_saved >= 100,
    },
    {
      id: 'explorer',
      title: '🌍 Explorer',
      description: 'Visit 5 different countries',
      icon: '✈️',
      points: 500,
      condition: (stats) => stats.countries_visited >= 5,
    },
    {
      id: 'reviewer',
      title: '⭐ Helpful Reviewer',
      description: 'Write 10 reviews',
      icon: '📝',
      points: 150,
      condition: (stats) => stats.reviews_written >= 10,
    },
    {
      id: 'window_shopper',
      title: '👀 Window Shopper',
      description: 'View 50 properties',
      icon: '🏨',
      points: 50,
      condition: (stats) => stats.properties_viewed >= 50,
    },
    {
      id: 'frequent_traveler',
      title: '🎯 Frequent Traveler',
      description: 'Book 10 trips',
      icon: '🏆',
      points: 1000,
      condition: (stats) => stats.trips_booked >= 10,
    },
  ];

  // Calculate user stats
  static async getUserStats(userId: string): Promise<UserStats> {
    try {
      // Get trips booked
      const { count: tripsBooked } = await supabase
        .from('trips')
        .select('*', { count: 'exact' })
        .eq('user_id', userId)
        .eq('status', 'booked');

      // Get properties viewed
      const { count: propertiesViewed } = await supabase
        .from('user_behavior')
        .select('*', { count: 'exact' })
        .eq('user_id', userId)
        .eq('event_type', 'view_property');

      // Get reviews written
      const { count: reviewsWritten } = await supabase
        .from('reviews')
        .select('*', { count: 'exact' })
        .eq('user_id', userId);

      // Calculate money saved from price alerts
      const { data: savings } = await supabase
        .from('price_alert_savings')
        .select('amount_saved')
        .eq('user_id', userId);

      const moneySaved = savings?.reduce((sum: number, s: any) => sum + (s.amount_saved || 0), 0) || 0;

      // Get countries visited
      const { data: trips } = await supabase
        .from('trips')
        .select('destination_country')
        .eq('user_id', userId)
        .eq('status', 'completed');

      const countriesVisited = new Set(trips?.map((t: any) => t.destination_country)).size;

      return {
        trips_booked: tripsBooked || 0,
        properties_viewed: propertiesViewed || 0,
        reviews_written: reviewsWritten || 0,
        money_saved: moneySaved,
        countries_visited: countriesVisited,
      };
    } catch (error) {
      console.error('Error getting user stats:', error);
      return {
        trips_booked: 0,
        properties_viewed: 0,
        reviews_written: 0,
        money_saved: 0,
        countries_visited: 0,
      };
    }
  }

  // Check and award achievements
  static async checkAchievements(userId: string) {
    try {
      const stats = await this.getUserStats(userId);

      // Get user's current achievements
      const { data: userAchievements } = await supabase
        .from('user_achievements')
        .select('achievement_id')
        .eq('user_id', userId);

      const unlockedIds = new Set(userAchievements?.map((a: any) => a.achievement_id) || []);

      // Check each achievement
      for (const achievement of this.achievements) {
        if (!unlockedIds.has(achievement.id) && achievement.condition(stats)) {
          // Award achievement
          await supabase.from('user_achievements').insert({
            user_id: userId,
            achievement_id: achievement.id,
            unlocked_at: new Date().toISOString(),
          });

          // Update user points
          await this.addPoints(userId, achievement.points);

          // Send notification
          await NotificationService.sendNotification(
            userId,
            `${achievement.icon} Achievement Unlocked!`,
            `${achievement.title}: ${achievement.description} (+${achievement.points} points)`,
            {
              type: 'achievement',
              achievement_id: achievement.id,
              points: achievement.points,
            }
          );
        }
      }
    } catch (error) {
      console.error('Error checking achievements:', error);
    }
  }

  // Add points to user
  static async addPoints(userId: string, points: number) {
    try {
      const { data: profile } = await supabase
        .from('user_profiles')
        .select('gamification_points')
        .eq('user_id', userId)
        .single();

      const currentPoints = profile?.gamification_points || 0;
      const newPoints = currentPoints + points;

      await supabase
        .from('user_profiles')
        .upsert({
          user_id: userId,
          gamification_points: newPoints,
        });

      // Check for level up
      await this.checkLevelUp(userId, newPoints);
    } catch (error) {
      console.error('Error adding points:', error);
    }
  }

  // Check for level up
  static async checkLevelUp(userId: string, points: number) {
    const level = Math.floor(points / 1000) + 1; // 1000 points per level

    const { data: profile } = await supabase
      .from('user_profiles')
      .select('level')
      .eq('user_id', userId)
      .single();

    if (!profile || profile.level < level) {
      await supabase
        .from('user_profiles')
        .upsert({
          user_id: userId,
          level,
        });

      await NotificationService.sendNotification(
        userId,
        '🎊 Level Up!',
        `Congratulations! You've reached Level ${level}!`,
        {
          type: 'level_up',
          level,
        }
      );
    }
  }

  // Get leaderboard
  static async getLeaderboard(limit: number = 10) {
    try {
      const { data: leaders } = await supabase
        .from('user_profiles')
        .select('user_id, gamification_points, level')
        .order('gamification_points', { ascending: false })
        .limit(limit);

      return leaders;
    } catch (error) {
      console.error('Error getting leaderboard:', error);
      return [];
    }
  }
}
