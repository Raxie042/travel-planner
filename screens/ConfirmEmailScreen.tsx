import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { supabase } from '../lib/supabase';
import { Ionicons } from '@expo/vector-icons';

export default function ConfirmEmailScreen({ navigation, route }: any) {
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const email = route?.params?.email || '';

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleResendEmail = async () => {
    if (countdown > 0) return;
    
    setLoading(true);
    try {
      // Resend is not available in mock supabase, show message
      Alert.alert('Info', 'Email verification resend is not available in demo mode. Check your email for the original verification link.');
      setCountdown(60);
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
    setLoading(false);
  };

  const handleCheckStatus = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    
    if (user) {
      Alert.alert('Success', 'Email verified! You can now log in.');
      navigation.replace('Login');
    } else {
      Alert.alert('Not Yet', 'Please check your email and click the verification link.');
    }
    setLoading(false);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <View style={styles.iconContainer}>
          <Ionicons name="mail-outline" size={72} color="#0A84FF" />
        </View>

        <Text style={styles.title}>Confirm your email</Text>
        <Text style={styles.subtitle}>
          We sent a verification link to
          <Text style={styles.email}> {email}</Text>
        </Text>

        <View style={styles.instructionsContainer}>
          <View style={styles.instructionRow}>
            <Ionicons name="checkmark-circle" size={22} color="#34C759" />
            <Text style={styles.instructionText}>Open the email and tap the link</Text>
          </View>
          <View style={styles.instructionRow}>
            <Ionicons name="checkmark-circle" size={22} color="#34C759" />
            <Text style={styles.instructionText}>Return here to continue</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.checkButton} onPress={handleCheckStatus} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>I've verified</Text>}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.resendButton, countdown > 0 && styles.disabledButton]}
          onPress={handleResendEmail}
          disabled={countdown > 0 || loading}
        >
          <Text style={[styles.resendText, countdown > 0 && styles.disabledText]}>
            {countdown > 0 ? `Resend in ${countdown}s` : 'Resend verification email'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>Back to sign up</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FB',
  },
  content: {
    padding: 24,
    justifyContent: 'center',
  },
  card: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
    color: '#000',
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    color: '#666',
    marginBottom: 24,
    lineHeight: 22,
  },
  email: {
    fontWeight: 'bold',
    color: '#0A84FF',
  },
  instructionsContainer: {
    backgroundColor: '#F8FAFC',
    padding: 16,
    borderRadius: 14,
    marginBottom: 20,
  },
  instructionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  instructionText: {
    marginLeft: 12,
    fontSize: 14,
    color: '#333',
  },
  checkButton: {
    backgroundColor: '#0A84FF',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 10,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  resendButton: {
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 2,
    borderColor: '#0A84FF',
  },
  disabledButton: {
    borderColor: '#CCC',
  },
  resendText: {
    color: '#0A84FF',
    fontSize: 14,
    fontWeight: '600',
  },
  disabledText: {
    color: '#999',
  },
  backButton: {
    padding: 12,
    alignItems: 'center',
  },
  backText: {
    color: '#6B7280',
    fontSize: 13,
  },
});
