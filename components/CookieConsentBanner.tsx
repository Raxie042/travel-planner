import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Animated, Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CONSENT_KEY = '@travelgenius_cookie_consent';

export type ConsentState = 'accepted' | 'declined' | null;

interface Props {
  onNavigateLegal?: () => void;
}

export default function CookieConsentBanner({ onNavigateLegal }: Props) {
  const [visible, setVisible] = useState(false);
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    AsyncStorage.getItem(CONSENT_KEY).then(val => {
      if (!val) {
        setVisible(true);
        Animated.timing(opacity, { toValue: 1, duration: 400, useNativeDriver: true }).start();
      }
    });
  }, []);

  const save = async (choice: 'accepted' | 'declined') => {
    await AsyncStorage.setItem(CONSENT_KEY, JSON.stringify({ choice, date: new Date().toISOString() }));
    Animated.timing(opacity, { toValue: 0, duration: 250, useNativeDriver: true }).start(() => setVisible(false));
  };

  if (!visible) return null;

  return (
    <Animated.View style={[styles.container, { opacity }]}>
      <View style={styles.card}>
        <Text style={styles.title}>We use cookies</Text>
        <Text style={styles.body}>
          TravelGenius uses essential cookies to keep you signed in and optional analytics to improve the app.
          {onNavigateLegal ? (
            <>
              {' '}You can read our{' '}
              <Text style={styles.link} onPress={onNavigateLegal}>Cookie Policy</Text>.
            </>
          ) : null}
        </Text>
        <View style={styles.row}>
          <TouchableOpacity style={[styles.btn, styles.declineBtn]} onPress={() => save('declined')}>
            <Text style={styles.declineText}>Essential only</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.btn, styles.acceptBtn]} onPress={() => save('accepted')}>
            <Text style={styles.acceptText}>Accept all</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 90 : 70,
    left: 12,
    right: 12,
    zIndex: 9999,
  },
  card: {
    backgroundColor: '#1A2744',
    borderRadius: 16,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10,
  },
  title: { fontSize: 15, fontWeight: '700', color: '#fff', marginBottom: 8 },
  body: { fontSize: 13, color: '#94A3B8', lineHeight: 19, marginBottom: 14 },
  link: { color: '#60A5FA', textDecorationLine: 'underline' },
  row: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  declineBtn: { backgroundColor: '#2D3F5A' },
  declineText: { color: '#94A3B8', fontWeight: '600', fontSize: 13 },
  acceptBtn: { backgroundColor: '#2563EB' },
  acceptText: { color: '#fff', fontWeight: '700', fontSize: 13 },
});
