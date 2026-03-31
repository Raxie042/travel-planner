import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AuthService } from '../services/authService';
import { NotificationService } from '../services/notificationService';

export default function NotificationSettingsScreen() {
  const [settings, setSettings] = useState({
    notificationsEnabled: true,
    tripReminders: true,
    priceAlerts: true,
    marketingEmails: false,
  });
  const [loading, setLoading] = useState(false);
  const [pushToken, setPushToken] = useState('');

  useEffect(() => {
    loadUserSettings();
  }, []);

  const loadUserSettings = async () => {
    const user = await AuthService.getUser();
    if (!user) return;

    // Mock settings for now
    setSettings({
      notificationsEnabled: true,
      tripReminders: true,
      priceAlerts: true,
      marketingEmails: false,
    });
    setPushToken('Mock token registered');
  };

  const handleSettingChange = async (key: string, value: boolean) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);

    const user = await AuthService.getUser();
    if (!user) return;

    // Settings saved in-memory for now
    console.log('Mock: Saving settings', newSettings);
  };

  const handleEnableNotifications = async () => {
    setLoading(true);
    try {
      const token = await NotificationService.registerForPushNotifications();
      if (token) {
        setPushToken(token.substring(0, 20) + '...');
        Alert.alert('Success', 'Push notifications enabled!');
      } else {
        Alert.alert('Error', 'Could not enable notifications. Check app permissions.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to enable notifications');
    } finally {
      setLoading(false);
    }
  };

  const handleTestNotification = async () => {
    await NotificationService.sendBookingConfirmation({
      id: 'test',
      property_title: 'Test Hotel',
      check_in: 'Today',
    });
    Alert.alert('Test Sent', 'Check for a test notification!');
  };

  const handleClearNotifications = async () => {
    await NotificationService.cancelAllNotifications();
    Alert.alert('Cleared', 'All scheduled notifications cleared');
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Ionicons name="notifications-outline" size={22} color="#1a1a1a" />
          <Text style={styles.title}>Notifications</Text>
        </View>
        <Text style={styles.subtitle}>Manage your notification preferences</Text>
      </View>

      {/* Enable Notifications */}
      <View style={styles.card}>
        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>Push Notifications</Text>
            <Text style={styles.settingDescription}>
              Receive updates about your trips, deals, and more
            </Text>
            <Text style={styles.tokenText}>
              Token: {pushToken || 'Not registered'}
            </Text>
          </View>
          <Switch
            value={settings.notificationsEnabled}
            onValueChange={(value) => handleSettingChange('notificationsEnabled', value)}
            trackColor={{ false: '#767577', true: '#0066CC' }}
            thumbColor={settings.notificationsEnabled ? '#f4f3f4' : '#f4f3f4'}
          />
        </View>

        {!pushToken && settings.notificationsEnabled && (
          <TouchableOpacity
            style={styles.enableButton}
            onPress={handleEnableNotifications}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.enableButtonText}>Enable Push Notifications</Text>
            )}
          </TouchableOpacity>
        )}
      </View>

      {/* Notification Types */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Notification Types</Text>
        
        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>Trip Reminders</Text>
            <Text style={styles.settingDescription}>
              Get reminders before your trips start
            </Text>
          </View>
          <Switch
            value={settings.tripReminders && settings.notificationsEnabled}
            onValueChange={(value) => handleSettingChange('tripReminders', value)}
            disabled={!settings.notificationsEnabled}
            trackColor={{ false: '#767577', true: '#0066CC' }}
          />
        </View>

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>Price Drop Alerts</Text>
            <Text style={styles.settingDescription}>
              Get notified when prices drop on saved properties
            </Text>
          </View>
          <Switch
            value={settings.priceAlerts && settings.notificationsEnabled}
            onValueChange={(value) => handleSettingChange('priceAlerts', value)}
            disabled={!settings.notificationsEnabled}
            trackColor={{ false: '#767577', true: '#0066CC' }}
          />
        </View>

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>Marketing Emails</Text>
            <Text style={styles.settingDescription}>
              Receive travel tips and promotional offers
            </Text>
          </View>
          <Switch
            value={settings.marketingEmails}
            onValueChange={(value) => handleSettingChange('marketingEmails', value)}
            trackColor={{ false: '#767577', true: '#0066CC' }}
          />
        </View>
      </View>

      {/* Test Section */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Test & Tools</Text>
        
        <TouchableOpacity
          style={styles.testButton}
          onPress={handleTestNotification}
        >
          <Text style={styles.testButtonText}>Send Test Notification</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.testButton, styles.clearButton]}
          onPress={handleClearNotifications}
        >
          <Text style={styles.clearButtonText}>Clear All Scheduled Notifications</Text>
        </TouchableOpacity>

        <Text style={styles.note}>
          Note: Test notifications only work when the app is in background or closed
        </Text>
      </View>

      {/* Notification Examples */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>What to Expect</Text>
        
        <View style={styles.example}>
          <Ionicons name="airplane-outline" size={18} color="#1a1a1a" style={styles.exampleIcon} />
          <View style={styles.exampleContent}>
            <Text style={styles.exampleTitle}>Trip Reminders</Text>
            <Text style={styles.exampleText}>
              "Your trip to Paris starts tomorrow! Check the weather and pack your bags."
            </Text>
          </View>
        </View>

        <View style={styles.example}>
          <Ionicons name="flame-outline" size={18} color="#1a1a1a" style={styles.exampleIcon} />
          <View style={styles.exampleContent}>
            <Text style={styles.exampleTitle}>Deal Alerts</Text>
            <Text style={styles.exampleText}>
              "Hot Deal! The villa in Bali you saved is now 30% off. Book now!"
            </Text>
          </View>
        </View>

        <View style={styles.example}>
          <Ionicons name="checkmark-circle-outline" size={18} color="#1a1a1a" style={styles.exampleIcon} />
          <View style={styles.exampleContent}>
            <Text style={styles.exampleTitle}>Booking Confirmations</Text>
            <Text style={styles.exampleText}>
              "Your booking at Luxury Resort is confirmed. Check-in at 3 PM."
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Notifications help you stay updated with your travel plans and never miss a deal.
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
  tokenText: {
    fontSize: 12,
    color: '#999',
    marginTop: 5,
    fontFamily: 'monospace',
  },
  enableButton: {
    backgroundColor: '#0066CC',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  enableButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 15,
  },
  testButton: {
    backgroundColor: '#f0f0f0',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
  },
  testButtonText: {
    color: '#333',
    fontSize: 16,
    fontWeight: '500',
  },
  clearButton: {
    backgroundColor: '#FFEBEE',
  },
  clearButtonText: {
    color: '#FF5A5F',
    fontSize: 16,
    fontWeight: '500',
  },
  note: {
    fontSize: 12,
    color: '#999',
    marginTop: 10,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  example: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  exampleIcon: {
    marginRight: 15,
  },
  exampleContent: {
    flex: 1,
  },
  exampleTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  exampleText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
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