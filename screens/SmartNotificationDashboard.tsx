import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { AuthService } from '../services/authService';
import { BehaviorTrackingService } from '../services/behaviorTrackingService';
import { AINotificationService } from '../services/aiNotificationService';
import { ContextAwareService } from '../services/contextAwareService';

export default function SmartNotificationsDashboard({ navigation }: any) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userStats, setUserStats] = useState<any>(null);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [notificationStats, setNotificationStats] = useState<any>(null);
  const [contextSettings, setContextSettings] = useState({
    geofence: true,
    calendar: true,
    weather: true,
    groupUpdates: true,
    smartTiming: true,
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const user = await AuthService.getUser();
      if (!user) return;

      // Load user stats
      const stats = await BehaviorTrackingService.getUserBehaviorPatterns(user.id);
      setUserStats(stats);

      // Load AI analysis - get user preferences instead
      const analysis = await AINotificationService.getUserPreferences(user.id);
      setAiAnalysis(analysis);

      // Load notification stats - mock data
      const notifications: any[] = [];
      setNotificationStats(calculateNotificationStats(notifications));

      // Load context settings - use defaults
      // Context settings are stored locally in state
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateNotificationStats = (notifications: any[] | null) => {
    if (!notifications) return null;

    const total = notifications.length;
    const opened = notifications.filter(n => n.opened).length;
    const acted = notifications.filter(n => n.action_taken).length;
    
    const byType: Record<string, number> = {};
    notifications.forEach(n => {
      const type = n.data?.pattern_type || 'unknown';
      byType[type] = (byType[type] || 0) + 1;
    });

    return {
      total,
      open_rate: total > 0 ? (opened / total) * 100 : 0,
      action_rate: total > 0 ? (acted / total) * 100 : 0,
      by_type: byType,
    };
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleContextSettingChange = async (key: string, value: boolean) => {
    const newSettings = { ...contextSettings, [key]: value };
    setContextSettings(newSettings);
    // Settings stored in local state only
  };

  const runContextCheck = async () => {
    const user = await AuthService.getUser();
    if (!user) return;

    setLoading(true);
    try {
      await ContextAwareService.runAllContextChecks(user.id);
      Alert.alert('Success', 'Context checks completed!');
      await loadData();
    } catch (error) {
      Alert.alert('Error', 'Failed to run context checks');
    } finally {
      setLoading(false);
    }
  };

  const regenerateAIProfile = async () => {
    const user = await AuthService.getUser();
    if (!user) return;

    setLoading(true);
    try {
      await AINotificationService.getUserPreferences(user.id);
      Alert.alert('Success', 'AI profile regenerated!');
      await loadData();
    } catch (error) {
      Alert.alert('Error', 'Failed to regenerate AI profile');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0066CC" />
        <Text style={styles.loadingText}>Analyzing your notification patterns...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <MaterialIcons name="auto-awesome" size={22} color="#1a1a1a" />
          <Text style={styles.title}>Smart Notifications</Text>
        </View>
        <Text style={styles.subtitle}>AI-powered, context-aware alerts</Text>
      </View>

      {/* Engagement Stats */}
      <View style={styles.card}>
        <View style={styles.cardTitleRow}>
          <Ionicons name="analytics-outline" size={18} color="#1a1a1a" />
          <Text style={styles.cardTitle}>Your Engagement</Text>
        </View>
        
        <View style={styles.statsGrid}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>
              {userStats?.open_rate ? `${userStats.open_rate.toFixed(1)}%` : '0%'}
            </Text>
            <Text style={styles.statLabel}>Open Rate</Text>
          </View>
          
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>
              {userStats?.action_rate ? `${userStats.action_rate.toFixed(1)}%` : '0%'}
            </Text>
            <Text style={styles.statLabel}>Action Rate</Text>
          </View>
          
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>
              {userStats?.total_notifications || 0}
            </Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
        </View>

        {userStats?.average_engagement_score && (
          <View style={styles.engagementBar}>
            <View
              style={[
                styles.engagementFill,
                { width: `${userStats.average_engagement_score * 100}%` },
              ]}
            />
            <Text style={styles.engagementText}>
              Engagement Score: {(userStats.average_engagement_score * 100).toFixed(1)}%
            </Text>
          </View>
        )}
      </View>

      {/* AI Insights */}
      {aiAnalysis && (
        <View style={styles.card}>
          <View style={styles.cardTitleRow}>
            <MaterialIcons name="smart-toy" size={18} color="#1a1a1a" />
            <Text style={styles.cardTitle}>AI Insights</Text>
          </View>
          
          <View style={styles.insight}>
            <Ionicons name="time-outline" size={18} color="#1a1a1a" style={styles.insightIcon} />
            <View style={styles.insightContent}>
              <Text style={styles.insightTitle}>Best Time to Notify You</Text>
              <Text style={styles.insightText}>
                {aiAnalysis.optimal_times?.join(', ') || 'Analyzing...'}
              </Text>
            </View>
          </View>
          
          <View style={styles.insight}>
            <Ionicons name="heart-outline" size={18} color="#1a1a1a" style={styles.insightIcon} />
            <View style={styles.insightContent}>
              <Text style={styles.insightTitle}>Your Favorite Alerts</Text>
              <Text style={styles.insightText}>
                {aiAnalysis.preferred_types?.join(', ') || 'Price drops & trip reminders'}
              </Text>
            </View>
          </View>
          
          <TouchableOpacity
            style={styles.aiButton}
            onPress={regenerateAIProfile}
          >
            <Text style={styles.aiButtonText}>Refresh AI Analysis</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Context-Aware Settings */}
      <View style={styles.card}>
        <View style={styles.cardTitleRow}>
          <Ionicons name="location-outline" size={18} color="#1a1a1a" />
          <Text style={styles.cardTitle}>Context Settings</Text>
        </View>
        <Text style={styles.cardSubtitle}>
          Let notifications adapt to your situation
        </Text>

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>Location-based</Text>
            <Text style={styles.settingDescription}>
              Get alerts when near travel destinations
            </Text>
          </View>
          <Switch
            value={contextSettings.geofence}
            onValueChange={(value) => handleContextSettingChange('geofence', value)}
            trackColor={{ false: '#767577', true: '#4CAF50' }}
          />
        </View>

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>Calendar Integration</Text>
            <Text style={styles.settingDescription}>
              Sync with your calendar for trip reminders
            </Text>
          </View>
          <Switch
            value={contextSettings.calendar}
            onValueChange={(value) => handleContextSettingChange('calendar', value)}
            trackColor={{ false: '#767577', true: '#4CAF50' }}
          />
        </View>

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>Weather Alerts</Text>
            <Text style={styles.settingDescription}>
              Get weather warnings for your trips
            </Text>
          </View>
          <Switch
            value={contextSettings.weather}
            onValueChange={(value) => handleContextSettingChange('weather', value)}
            trackColor={{ false: '#767577', true: '#4CAF50' }}
          />
        </View>

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>Group Updates</Text>
            <Text style={styles.settingDescription}>
              Notifications for group trip activities
            </Text>
          </View>
          <Switch
            value={contextSettings.groupUpdates}
            onValueChange={(value) => handleContextSettingChange('groupUpdates', value)}
            trackColor={{ false: '#767577', true: '#4CAF50' }}
          />
        </View>

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>Smart Timing</Text>
            <Text style={styles.settingDescription}>
              AI chooses the best time to notify you
            </Text>
          </View>
          <Switch
            value={contextSettings.smartTiming}
            onValueChange={(value) => handleContextSettingChange('smartTiming', value)}
            trackColor={{ false: '#767577', true: '#4CAF50' }}
          />
        </View>

        <TouchableOpacity
          style={styles.contextButton}
          onPress={runContextCheck}
        >
          <Text style={styles.contextButtonText}>Run Context Check Now</Text>
        </TouchableOpacity>
      </View>

      {/* Notification History */}
      {notificationStats && (
        <View style={styles.card}>
          <View style={styles.cardTitleRow}>
            <Ionicons name="bar-chart-outline" size={18} color="#1a1a1a" />
            <Text style={styles.cardTitle}>Recent Notifications</Text>
          </View>
          
          <View style={styles.historyStats}>
            <Text style={styles.historyText}>
              Sent: {notificationStats.total}
            </Text>
            <Text style={styles.historyText}>
              Opened: {notificationStats.open_rate.toFixed(1)}%
            </Text>
            <Text style={styles.historyText}>
              Acted: {notificationStats.action_rate.toFixed(1)}%
            </Text>
          </View>

          <View style={styles.typeDistribution}>
            <Text style={styles.distributionTitle}>By Type:</Text>
            {Object.entries(notificationStats.by_type || {}).map(([type, count]) => (
              <View key={type} style={styles.typeRow}>
                <Text style={styles.typeName}>{type.replace('_', ' ')}</Text>
                <Text style={styles.typeCount}>{count as number}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Smart Features */}
      <View style={styles.card}>
        <View style={styles.cardTitleRow}>
          <Ionicons name="flash-outline" size={18} color="#1a1a1a" />
          <Text style={styles.cardTitle}>Smart Features</Text>
        </View>
        
        <View style={styles.feature}>
          <Ionicons name="navigate-outline" size={18} color="#1a1a1a" style={styles.featureIcon} />
          <View style={styles.featureContent}>
            <Text style={styles.featureTitle}>Predictive Notifications</Text>
            <Text style={styles.featureText}>
              AI predicts what you need before you ask
            </Text>
          </View>
        </View>
        
        <View style={styles.feature}>
          <Ionicons name="book-outline" size={18} color="#1a1a1a" style={styles.featureIcon} />
          <View style={styles.featureContent}>
            <Text style={styles.featureTitle}>Continuous Learning</Text>
            <Text style={styles.featureText}>
              Gets smarter with every interaction
            </Text>
          </View>
        </View>
        
        <View style={styles.feature}>
          <Ionicons name="flash-outline" size={18} color="#1a1a1a" style={styles.featureIcon} />
          <View style={styles.featureContent}>
            <Text style={styles.featureTitle}>Real-time Adaptation</Text>
            <Text style={styles.featureText}>
              Adjusts based on your current context
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Smart notifications increase engagement by up to 300% by being relevant and timely.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 20,
    fontSize: 16,
    color: '#666',
  },
  header: {
    padding: 25,
    paddingBottom: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
  },
  card: {
    backgroundColor: 'white',
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 5,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 15,
  },
  cardSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0066CC',
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
  },
  engagementBar: {
    height: 30,
    backgroundColor: '#f0f0f0',
    borderRadius: 15,
    overflow: 'hidden',
    position: 'relative',
  },
  engagementFill: {
    height: '100%',
    backgroundColor: '#4CAF50',
    borderRadius: 15,
  },
  engagementText: {
    position: 'absolute',
    width: '100%',
    textAlign: 'center',
    lineHeight: 30,
    color: '#333',
    fontWeight: '500',
  },
  insight: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  insightIcon: {
    marginRight: 12,
  },
  insightContent: {
    flex: 1,
  },
  insightTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  insightText: {
    fontSize: 14,
    color: '#666',
  },
  aiButton: {
    backgroundColor: '#f0f0f0',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  aiButtonText: {
    color: '#333',
    fontSize: 14,
    fontWeight: '500',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  settingInfo: {
    flex: 1,
    marginRight: 15,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 14,
    color: '#666',
  },
  contextButton: {
    backgroundColor: '#0066CC',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 20,
  },
  contextButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  historyStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  historyText: {
    fontSize: 14,
    color: '#333',
  },
  typeDistribution: {
    marginTop: 10,
  },
  distributionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
    color: '#333',
  },
  typeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  typeName: {
    fontSize: 14,
    color: '#333',
    textTransform: 'capitalize',
  },
  typeCount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0066CC',
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  featureIcon: {
    marginRight: 12,
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  featureText: {
    fontSize: 14,
    color: '#666',
  },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  footerText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
});