import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme, ThemeColors } from '../contexts/ThemeContext';
import { useMemo } from 'react';

const DOCS = [
  {
    id: 'terms',
    icon: 'document-text-outline' as const,
    title: 'Terms of Service',
    subtitle: 'Usage rules and your agreement with TravelGenius',
    color: '#0066CC',
    bg: '#EFF6FF',
  },
  {
    id: 'privacy',
    icon: 'shield-checkmark-outline' as const,
    title: 'Privacy Policy',
    subtitle: 'How we collect, use and protect your data',
    color: '#7C3AED',
    bg: '#F5F3FF',
  },
  {
    id: 'refund',
    icon: 'card-outline' as const,
    title: 'Refund Policy',
    subtitle: 'Subscription and booking refund terms',
    color: '#059669',
    bg: '#ECFDF5',
  },
  {
    id: 'disclaimer',
    icon: 'alert-circle-outline' as const,
    title: 'Disclaimer',
    subtitle: 'Accuracy of prices and third-party content',
    color: '#D97706',
    bg: '#FFFBEB',
  },
  {
    id: 'ip',
    icon: 'copy-outline' as const,
    title: 'Intellectual Property',
    subtitle: 'Ownership of content, branding and code',
    color: '#DC2626',
    bg: '#FEF2F2',
  },
  {
    id: 'governing',
    icon: 'globe-outline' as const,
    title: 'Governing Law',
    subtitle: 'Jurisdiction and dispute resolution',
    color: '#0891B2',
    bg: '#ECFEFF',
  },
  {
    id: 'cookies',
    icon: 'browsers-outline' as const,
    title: 'Cookie Policy',
    subtitle: 'What cookies we set and how to control them',
    color: '#B45309',
    bg: '#FFFBEB',
  },
  {
    id: 'aup',
    icon: 'hand-left-outline' as const,
    title: 'Acceptable Use Policy',
    subtitle: 'Prohibited activities and enforcement',
    color: '#BE185D',
    bg: '#FDF2F8',
  },
  {
    id: 'dpa',
    icon: 'lock-closed-outline' as const,
    title: 'Data Processing Agreement',
    subtitle: 'How we act as your data processor under UK GDPR',
    color: '#1D4ED8',
    bg: '#EFF6FF',
  },
];

export default function LegalScreen() {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Legal</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        <Text style={styles.intro}>
          Please read these documents carefully. They govern your use of TravelGenius and explain your rights and our responsibilities.
        </Text>

        {DOCS.map(doc => (
          <TouchableOpacity
            key={doc.id}
            style={styles.row}
            activeOpacity={0.7}
            onPress={() => navigation.navigate('LegalDoc', { docId: doc.id, title: doc.title })}
          >
            <View style={[styles.iconWrap, { backgroundColor: doc.bg }]}>
              <Ionicons name={doc.icon} size={22} color={doc.color} />
            </View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>{doc.title}</Text>
              <Text style={styles.rowSub}>{doc.subtitle}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
          </TouchableOpacity>
        ))}

        <Text style={styles.footer}>© 2026 TravelGenius Ltd · Last updated June 2026</Text>
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(t: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: t.background },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: t.border,
    },
    backBtn: { width: 40, height: 40, justifyContent: 'center' },
    headerTitle: { fontSize: 17, fontWeight: '700', color: t.text },
    list: { padding: 16 },
    intro: {
      fontSize: 13,
      color: t.textSub,
      lineHeight: 20,
      marginBottom: 20,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: t.card,
      borderRadius: 14,
      padding: 16,
      marginBottom: 10,
      gap: 14,
    },
    iconWrap: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
    },
    rowText: { flex: 1 },
    rowTitle: { fontSize: 15, fontWeight: '600', color: t.text, marginBottom: 2 },
    rowSub: { fontSize: 12, color: t.textSub },
    footer: {
      fontSize: 11,
      color: t.textSub,
      textAlign: 'center',
      marginTop: 12,
    },
  });
}
