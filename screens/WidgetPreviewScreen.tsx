import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme, ThemeColors } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';

export default function WidgetPreviewScreen() {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const showToast = useToast();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Home Screen Widgets</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <Text style={styles.intro}>
          Add TravelGenius widgets to your home screen for instant trip info without opening the app.
        </Text>

        {/* Widget previews */}
        <Text style={styles.sectionTitle}>Available Widgets</Text>

        {/* Next Trip widget */}
        <View style={styles.widgetSection}>
          <Text style={styles.widgetSizeLabel}>Medium — Next Trip</Text>
          <View style={[styles.widget, styles.widgetMedium, { backgroundColor: '#0066CC' }]}>
            <View style={styles.widgetTop}>
              <Text style={styles.widgetBrand}>TravelGenius</Text>
              <Ionicons name="airplane" size={14} color="rgba(255,255,255,0.6)" />
            </View>
            <Text style={styles.widgetTitle}>Tokyo, Japan</Text>
            <Text style={styles.widgetSub}>Departing in 12 days</Text>
            <View style={styles.widgetFooter}>
              <Text style={styles.widgetFooterText}>✈ BA247 · 10 Sep</Text>
              <Text style={styles.widgetFooterText}>🏨 Hyatt Shinjuku</Text>
            </View>
          </View>
        </View>

        {/* Flight status widget */}
        <View style={styles.widgetSection}>
          <Text style={styles.widgetSizeLabel}>Small — Live Flight</Text>
          <View style={[styles.widget, styles.widgetSmall, { backgroundColor: '#1E293B' }]}>
            <Text style={styles.widgetSmallFlight}>BA247</Text>
            <View style={[styles.widgetStatusDot, { backgroundColor: '#10B981' }]} />
            <Text style={styles.widgetSmallRoute}>LHR → NRT</Text>
            <Text style={styles.widgetSmallTime}>On Time · 10:30</Text>
          </View>
        </View>

        {/* Currency widget */}
        <View style={styles.widgetSection}>
          <Text style={styles.widgetSizeLabel}>Small — Currency</Text>
          <View style={[styles.widget, styles.widgetSmall, { backgroundColor: '#064E3B' }]}>
            <Ionicons name="cash-outline" size={18} color="rgba(255,255,255,0.7)" />
            <Text style={styles.widgetCurrencyPair}>GBP / JPY</Text>
            <Text style={styles.widgetCurrencyRate}>188.42</Text>
            <Text style={styles.widgetCurrencyChange}>+0.3% today</Text>
          </View>
        </View>

        {/* Budget widget */}
        <View style={styles.widgetSection}>
          <Text style={styles.widgetSizeLabel}>Medium — Trip Budget</Text>
          <View style={[styles.widget, styles.widgetMedium, { backgroundColor: '#3B0764' }]}>
            <View style={styles.widgetTop}>
              <Text style={styles.widgetBrand}>Budget Tracker</Text>
              <Ionicons name="wallet-outline" size={14} color="rgba(255,255,255,0.6)" />
            </View>
            <Text style={styles.widgetTitle}>Tokyo 2026</Text>
            <View style={styles.budgetBar}>
              <View style={[styles.budgetFill, { width: '62%' }]} />
            </View>
            <View style={styles.budgetRow}>
              <Text style={styles.budgetSpent}>$1,860 spent</Text>
              <Text style={styles.budgetLeft}>$1,140 left</Text>
            </View>
          </View>
        </View>

        {/* How to add */}
        <View style={styles.howToCard}>
          <Text style={styles.howToTitle}>How to add widgets</Text>
          {[
            { step: '1', text: 'Long press on your home screen until icons jiggle' },
            { step: '2', text: 'Tap the "+" button in the top left corner' },
            { step: '3', text: 'Search for "TravelGenius" in the widget gallery' },
            { step: '4', text: 'Choose a widget size and tap "Add Widget"' },
          ].map(s => (
            <View key={s.step} style={styles.howToRow}>
              <View style={styles.stepBubble}><Text style={styles.stepNum}>{s.step}</Text></View>
              <Text style={styles.stepText}>{s.text}</Text>
            </View>
          ))}
        </View>

        <View style={styles.platformNote}>
          <Ionicons name="information-circle-outline" size={16} color="#0066CC" />
          <Text style={styles.platformNoteText}>
            Widgets are available on iOS 14+ and Android 12+. Install the TravelGenius app from the App Store or Google Play to access widgets.
          </Text>
        </View>

        <TouchableOpacity style={styles.appStoreBtn} onPress={() => showToast('Opening App Store…', 'info')}>
          <Ionicons name="logo-apple" size={18} color="white" />
          <Text style={styles.appStoreBtnText}>Download on App Store</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.appStoreBtn, { backgroundColor: '#10B981', marginTop: 10 }]} onPress={() => showToast('Opening Google Play…', 'info')}>
          <Ionicons name="logo-google-playstore" size={18} color="white" />
          <Text style={styles.appStoreBtnText}>Get on Google Play</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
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
    body: { padding: 16 },
    intro: { fontSize: 14, color: t.textSub, lineHeight: 21, marginBottom: 20 },
    sectionTitle: { fontSize: 15, fontWeight: '700', color: t.text, marginBottom: 14 },
    widgetSection: { marginBottom: 20 },
    widgetSizeLabel: { fontSize: 12, fontWeight: '600', color: t.textSub, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.6 },
    widget: { borderRadius: 20, padding: 16, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 10, elevation: 4 },
    widgetMedium: { height: 148 },
    widgetSmall: { height: 148, width: 148, alignSelf: 'flex-start', justifyContent: 'center' },
    widgetTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
    widgetBrand: { fontSize: 11, color: 'rgba(255,255,255,0.6)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
    widgetTitle: { fontSize: 20, fontWeight: '800', color: 'white', marginBottom: 2 },
    widgetSub: { fontSize: 13, color: 'rgba(255,255,255,0.7)', marginBottom: 12 },
    widgetFooter: { gap: 3 },
    widgetFooterText: { fontSize: 11, color: 'rgba(255,255,255,0.8)' },
    widgetSmallFlight: { fontSize: 20, fontWeight: '800', color: 'white', textAlign: 'center', marginBottom: 4 },
    widgetStatusDot: { width: 8, height: 8, borderRadius: 4, alignSelf: 'center', marginBottom: 6 },
    widgetSmallRoute: { fontSize: 13, fontWeight: '700', color: 'white', textAlign: 'center' },
    widgetSmallTime: { fontSize: 11, color: 'rgba(255,255,255,0.7)', textAlign: 'center', marginTop: 2 },
    widgetCurrencyPair: { fontSize: 13, color: 'rgba(255,255,255,0.7)', textAlign: 'center', marginTop: 4 },
    widgetCurrencyRate: { fontSize: 22, fontWeight: '800', color: 'white', textAlign: 'center' },
    widgetCurrencyChange: { fontSize: 11, color: '#6EE7B7', textAlign: 'center', marginTop: 2 },
    budgetBar: { height: 4, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 2, marginBottom: 8, marginTop: 10 },
    budgetFill: { height: 4, backgroundColor: '#A78BFA', borderRadius: 2 },
    budgetRow: { flexDirection: 'row', justifyContent: 'space-between' },
    budgetSpent: { fontSize: 12, color: 'rgba(255,255,255,0.8)' },
    budgetLeft: { fontSize: 12, color: '#A78BFA', fontWeight: '600' },
    howToCard: { backgroundColor: t.card, borderRadius: 14, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: t.border },
    howToTitle: { fontSize: 15, fontWeight: '700', color: t.text, marginBottom: 14 },
    howToRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 10 },
    stepBubble: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#0066CC', justifyContent: 'center', alignItems: 'center' },
    stepNum: { fontSize: 12, fontWeight: '700', color: 'white' },
    stepText: { flex: 1, fontSize: 13, color: t.text, lineHeight: 20 },
    platformNote: {
      flexDirection: 'row', gap: 10, backgroundColor: '#EFF6FF',
      borderRadius: 12, padding: 14, marginBottom: 16, alignItems: 'flex-start',
    },
    platformNoteText: { flex: 1, fontSize: 13, color: '#1E3A5F', lineHeight: 19 },
    appStoreBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
      gap: 8, backgroundColor: '#1E293B', borderRadius: 14, padding: 14,
    },
    appStoreBtnText: { color: 'white', fontWeight: '700', fontSize: 15 },
  });
}
