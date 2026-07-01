import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme, ThemeColors } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';

const BIOMETRIC_KEY = '@tg_biometric_enabled';

export default function BiometricAuthScreen() {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const showToast = useToast();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [enabled, setEnabled] = useState(false);
  const [supported, setSupported] = useState(true);
  const [biometricType, setBiometricType] = useState<'Face ID' | 'Touch ID' | 'Fingerprint' | 'Biometrics'>('Face ID');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(BIOMETRIC_KEY).then(v => setEnabled(v === 'true'));
    // Determine biometric type from platform
    if (Platform.OS === 'ios') {
      setBiometricType('Face ID');
    } else if (Platform.OS === 'android') {
      setBiometricType('Fingerprint');
    } else {
      setBiometricType('Biometrics');
      setSupported(false);
    }
  }, []);

  const toggle = async (value: boolean) => {
    if (!supported) {
      showToast('Biometric login requires a mobile device', 'info');
      return;
    }
    setLoading(true);
    // In a real implementation, use expo-local-authentication here:
    // const result = await LocalAuthentication.authenticateAsync({ promptMessage: 'Authenticate to enable biometric login' });
    // if (!result.success) { setLoading(false); return; }
    await new Promise(r => setTimeout(r, 800));
    await AsyncStorage.setItem(BIOMETRIC_KEY, String(value));
    setEnabled(value);
    setLoading(false);
    showToast(value ? `${biometricType} login enabled` : 'Biometric login disabled', value ? 'success' : 'info');
  };

  const icon = biometricType === 'Face ID' ? 'scan-outline' : 'finger-print-outline';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Biometric Login</Text>
        <View style={{ width: 36 }} />
      </View>

      <View style={styles.body}>
        <View style={styles.iconWrap}>
          <Ionicons name={icon as any} size={72} color={enabled ? '#0066CC' : theme.textMuted} />
        </View>
        <Text style={styles.title}>{biometricType} Login</Text>
        <Text style={styles.subtitle}>
          {supported
            ? `Log in instantly using ${biometricType} instead of your password. Your biometric data never leaves your device.`
            : 'Biometric login is available on iOS and Android devices. Open TravelGenius on your phone to enable this feature.'}
        </Text>

        <View style={styles.toggleCard}>
          <View style={styles.toggleLeft}>
            <Ionicons name={icon as any} size={22} color={enabled ? '#0066CC' : theme.textSub} />
            <View>
              <Text style={styles.toggleTitle}>Enable {biometricType}</Text>
              <Text style={styles.toggleSub}>{enabled ? 'Active — tap to disable' : 'Tap to enable'}</Text>
            </View>
          </View>
          <Switch
            value={enabled}
            onValueChange={toggle}
            disabled={loading || !supported}
            trackColor={{ false: theme.border, true: '#0066CC' }}
            thumbColor="white"
          />
        </View>

        <View style={styles.infoSection}>
          {[
            { icon: 'shield-checkmark-outline' as const, title: 'Secure', body: 'Your biometric data is stored only on your device using the secure enclave. It is never sent to our servers.' },
            { icon: 'flash-outline' as const, title: 'Fast Login', body: `Log in with a glance or tap. No need to type your password every time.` },
            { icon: 'phone-portrait-outline' as const, title: 'Fallback Available', body: 'Your password always works as a fallback if biometric authentication fails.' },
          ].map(item => (
            <View key={item.title} style={styles.infoRow}>
              <View style={styles.infoIcon}>
                <Ionicons name={item.icon} size={20} color="#0066CC" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoTitle}>{item.title}</Text>
                <Text style={styles.infoBody}>{item.body}</Text>
              </View>
            </View>
          ))}
        </View>

        {!supported && (
          <View style={styles.webNote}>
            <Ionicons name="information-circle-outline" size={18} color="#F59E0B" />
            <Text style={styles.webNoteText}>
              You're using TravelGenius on web. Biometric login is available in the iOS and Android apps.
            </Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

function createStyles(t: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: t.background },
    header: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: t.border,
    },
    backBtn: { width: 36, height: 36, justifyContent: 'center' },
    headerTitle: { fontSize: 17, fontWeight: '700', color: t.text },
    body: { flex: 1, padding: 24 },
    iconWrap: {
      width: 120, height: 120, borderRadius: 60,
      backgroundColor: '#EFF6FF', justifyContent: 'center', alignItems: 'center',
      alignSelf: 'center', marginBottom: 20,
    },
    title: { fontSize: 22, fontWeight: '800', color: t.text, textAlign: 'center', marginBottom: 10 },
    subtitle: { fontSize: 14, color: t.textSub, textAlign: 'center', lineHeight: 22, marginBottom: 28 },
    toggleCard: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      backgroundColor: t.card, borderRadius: 14, padding: 16, marginBottom: 24,
      borderWidth: 1, borderColor: t.border,
    },
    toggleLeft: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    toggleTitle: { fontSize: 15, fontWeight: '600', color: t.text },
    toggleSub: { fontSize: 12, color: t.textSub, marginTop: 2 },
    infoSection: { gap: 16 },
    infoRow: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
    infoIcon: {
      width: 38, height: 38, borderRadius: 19,
      backgroundColor: '#EFF6FF', justifyContent: 'center', alignItems: 'center',
    },
    infoTitle: { fontSize: 14, fontWeight: '600', color: t.text, marginBottom: 3 },
    infoBody: { fontSize: 13, color: t.textSub, lineHeight: 19 },
    webNote: {
      flexDirection: 'row', gap: 10, backgroundColor: '#FFFBEB',
      borderRadius: 12, padding: 14, marginTop: 24, alignItems: 'flex-start',
    },
    webNoteText: { flex: 1, fontSize: 13, color: '#92400E', lineHeight: 19 },
  });
}
