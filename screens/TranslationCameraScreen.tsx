import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, ActivityIndicator, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme, ThemeColors } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';

const LANGUAGES = [
  { code: 'ja', name: 'Japanese', flag: '🇯🇵' },
  { code: 'zh', name: 'Chinese', flag: '🇨🇳' },
  { code: 'ko', name: 'Korean', flag: '🇰🇷' },
  { code: 'ar', name: 'Arabic', flag: '🇸🇦' },
  { code: 'fr', name: 'French', flag: '🇫🇷' },
  { code: 'es', name: 'Spanish', flag: '🇪🇸' },
  { code: 'de', name: 'German', flag: '🇩🇪' },
  { code: 'it', name: 'Italian', flag: '🇮🇹' },
  { code: 'pt', name: 'Portuguese', flag: '🇧🇷' },
  { code: 'ru', name: 'Russian', flag: '🇷🇺' },
  { code: 'th', name: 'Thai', flag: '🇹🇭' },
  { code: 'vi', name: 'Vietnamese', flag: '🇻🇳' },
];

const MOCK_TRANSLATIONS: Record<string, Record<string, { original: string; translated: string; notes?: string }>> = {
  ja: {
    '出口': { original: '出口', translated: 'Exit', notes: 'Emergency exit sign' },
    '禁煙': { original: '禁煙', translated: 'No Smoking' },
    'メニュー': { original: 'メニュー', translated: 'Menu' },
    '営業時間': { original: '営業時間', translated: 'Business Hours' },
    'お手洗い': { original: 'お手洗い', translated: 'Restroom / Toilet' },
  },
  fr: {
    'Sortie': { original: 'Sortie', translated: 'Exit' },
    'Défense de fumer': { original: 'Défense de fumer', translated: 'No Smoking' },
    'Ouvert': { original: 'Ouvert', translated: 'Open' },
    'Fermé': { original: 'Fermé', translated: 'Closed' },
  },
  de: {
    'Ausgang': { original: 'Ausgang', translated: 'Exit' },
    'Kein Zutritt': { original: 'Kein Zutritt', translated: 'No Entry' },
    'Notausgang': { original: 'Notausgang', translated: 'Emergency Exit' },
  },
};

const EXAMPLE_SCANS = [
  { lang: 'ja', text: '出口', label: 'Japanese exit sign' },
  { lang: 'ja', text: '禁煙', label: 'No smoking sign' },
  { lang: 'fr', text: 'Sortie', label: 'French exit sign' },
  { lang: 'de', text: 'Ausgang', label: 'German exit sign' },
];

interface TranslationResult {
  original: string;
  translated: string;
  detectedLang: string;
  notes?: string;
}

export default function TranslationCameraScreen() {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const showToast = useToast();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [targetLang, setTargetLang] = useState('ja');
  const [manualText, setManualText] = useState('');
  const [translating, setTranslating] = useState(false);
  const [result, setResult] = useState<TranslationResult | null>(null);
  const [history, setHistory] = useState<TranslationResult[]>([]);
  const [tab, setTab] = useState<'camera' | 'type' | 'history'>('camera');

  const selectedLang = LANGUAGES.find(l => l.code === targetLang)!;

  const translateMock = async (text: string, langCode: string) => {
    setTranslating(true);
    await new Promise(r => setTimeout(r, 1200));
    const langTranslations = MOCK_TRANSLATIONS[langCode] || {};
    const found = langTranslations[text.trim()];
    const res: TranslationResult = found
      ? { ...found, detectedLang: LANGUAGES.find(l => l.code === langCode)?.name || langCode }
      : {
          original: text,
          translated: `[Translation of "${text}" from ${LANGUAGES.find(l => l.code === langCode)?.name}]`,
          detectedLang: LANGUAGES.find(l => l.code === langCode)?.name || langCode,
        };
    setResult(res);
    setHistory(prev => [res, ...prev.slice(0, 19)]);
    setTranslating(false);
  };

  const simulateScan = async (scan: typeof EXAMPLE_SCANS[0]) => {
    setTargetLang(scan.lang);
    await translateMock(scan.text, scan.lang);
    setTab('camera');
  };

  const submitManual = () => {
    if (!manualText.trim()) { showToast('Enter text to translate', 'error'); return; }
    translateMock(manualText.trim(), targetLang);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Translation Camera</Text>
        <View style={{ width: 36 }} />
      </View>

      {/* Tab bar */}
      <View style={styles.tabRow}>
        {([
          { key: 'camera', label: 'Camera', icon: 'camera-outline' },
          { key: 'type',   label: 'Type',   icon: 'create-outline' },
          { key: 'history',label: 'History', icon: 'time-outline' },
        ] as const).map(t => (
          <TouchableOpacity key={t.key} style={[styles.tabBtn, tab === t.key && styles.tabBtnActive]} onPress={() => setTab(t.key)}>
            <Ionicons name={t.icon} size={16} color={tab === t.key ? '#0066CC' : theme.textSub} />
            <Text style={[styles.tabText, tab === t.key && styles.tabTextActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {/* Language selector */}
        <View style={styles.langSection}>
          <Text style={styles.langLabel}>Translate from</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.langScroll}>
            {LANGUAGES.map(l => (
              <TouchableOpacity
                key={l.code}
                style={[styles.langChip, targetLang === l.code && styles.langChipActive]}
                onPress={() => setTargetLang(l.code)}
              >
                <Text style={styles.langFlag}>{l.flag}</Text>
                <Text style={[styles.langName, targetLang === l.code && styles.langNameActive]}>{l.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {tab === 'camera' && (
          <>
            {/* Camera viewfinder simulation */}
            {Platform.OS === 'web' ? (
              <View style={styles.cameraWeb}>
                <Ionicons name="camera-outline" size={48} color="rgba(255,255,255,0.5)" />
                <Text style={styles.cameraWebText}>Camera available on iOS & Android</Text>
                <Text style={styles.cameraWebSub}>Use "Type Text" tab or try an example scan below</Text>
              </View>
            ) : (
              <View style={styles.cameraViewfinder}>
                <View style={[styles.corner, styles.cornerTopLeft]} />
                <View style={[styles.corner, styles.cornerTopRight]} />
                <View style={[styles.corner, styles.cornerBottomLeft]} />
                <View style={[styles.corner, styles.cornerBottomRight]} />
                <View style={styles.scanLine} />
                <Text style={styles.viewfinderText}>Point camera at text to translate</Text>
                <TouchableOpacity style={styles.captureBtn} onPress={() => showToast('Camera capture requires a physical device', 'info')}>
                  <View style={styles.captureBtnInner} />
                </TouchableOpacity>
              </View>
            )}

            {/* Example scans */}
            <Text style={styles.sectionTitle}>Try an Example Scan</Text>
            <View style={styles.exampleGrid}>
              {EXAMPLE_SCANS.map((scan, i) => (
                <TouchableOpacity key={i} style={styles.exampleCard} onPress={() => simulateScan(scan)}>
                  <Text style={styles.exampleText}>{scan.text}</Text>
                  <Text style={styles.exampleLabel}>{scan.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Result */}
            {translating && <ActivityIndicator color="#0066CC" style={{ marginTop: 20 }} />}
            {result && !translating && (
              <View style={styles.resultCard}>
                <View style={styles.resultHeader}>
                  <Text style={styles.resultLang}>{result.detectedLang} → English</Text>
                  <TouchableOpacity onPress={() => showToast('Copied to clipboard', 'success')}>
                    <Ionicons name="copy-outline" size={18} color="#0066CC" />
                  </TouchableOpacity>
                </View>
                <Text style={styles.resultOriginal}>{result.original}</Text>
                <View style={styles.resultDivider} />
                <Text style={styles.resultTranslated}>{result.translated}</Text>
                {result.notes && <Text style={styles.resultNotes}>{result.notes}</Text>}
              </View>
            )}
          </>
        )}

        {tab === 'type' && (
          <>
            <Text style={styles.fieldLabel}>Text to translate ({selectedLang.flag} {selectedLang.name})</Text>
            <TextInput
              style={styles.typeInput}
              value={manualText}
              onChangeText={setManualText}
              placeholder={`Enter ${selectedLang.name} text…`}
              placeholderTextColor={theme.placeholder}
              multiline
              numberOfLines={4}
            />
            <TouchableOpacity style={styles.translateBtn} onPress={submitManual} disabled={translating}>
              {translating
                ? <ActivityIndicator color="white" size="small" />
                : <>
                    <Ionicons name="language-outline" size={18} color="white" />
                    <Text style={styles.translateBtnText}>Translate</Text>
                  </>
              }
            </TouchableOpacity>

            {result && !translating && (
              <View style={styles.resultCard}>
                <View style={styles.resultHeader}>
                  <Text style={styles.resultLang}>{result.detectedLang} → English</Text>
                  <TouchableOpacity onPress={() => showToast('Copied!', 'success')}>
                    <Ionicons name="copy-outline" size={18} color="#0066CC" />
                  </TouchableOpacity>
                </View>
                <Text style={styles.resultOriginal}>{result.original}</Text>
                <View style={styles.resultDivider} />
                <Text style={styles.resultTranslated}>{result.translated}</Text>
              </View>
            )}

            <View style={styles.tipBox}>
              <Ionicons name="bulb-outline" size={16} color="#F59E0B" />
              <Text style={styles.tipText}>
                Tip: On a physical device, point the camera at a menu, sign, or label — TravelGenius will instantly overlay the translation using AR.
              </Text>
            </View>
          </>
        )}

        {tab === 'history' && (
          <>
            {history.length === 0 ? (
              <View style={styles.empty}>
                <Ionicons name="time-outline" size={48} color={theme.textMuted} />
                <Text style={styles.emptyTitle}>No translations yet</Text>
                <Text style={styles.emptySub}>Translated text will appear here for quick reference.</Text>
              </View>
            ) : (
              history.map((h, i) => (
                <View key={i} style={styles.historyCard}>
                  <View style={styles.historyTop}>
                    <Text style={styles.historyLang}>{h.detectedLang}</Text>
                    <TouchableOpacity onPress={() => showToast('Copied!', 'success')}>
                      <Ionicons name="copy-outline" size={15} color={theme.textSub} />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.historyOriginal}>{h.original}</Text>
                  <Text style={styles.historyTranslated}>{h.translated}</Text>
                </View>
              ))
            )}
          </>
        )}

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
    tabRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: t.border },
    tabBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 5 },
    tabBtnActive: { borderBottomWidth: 2, borderBottomColor: '#0066CC' },
    tabText: { fontSize: 13, fontWeight: '600', color: t.textSub },
    tabTextActive: { color: '#0066CC' },
    body: { padding: 16 },
    langSection: { marginBottom: 16 },
    langLabel: { fontSize: 13, fontWeight: '600', color: t.textSub, marginBottom: 8 },
    langScroll: {},
    langChip: {
      flexDirection: 'row', alignItems: 'center', gap: 6,
      paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20,
      backgroundColor: t.card, borderWidth: 1, borderColor: t.border, marginRight: 8,
    },
    langChipActive: { backgroundColor: '#0066CC', borderColor: '#0066CC' },
    langFlag: { fontSize: 16 },
    langName: { fontSize: 13, fontWeight: '600', color: t.textSub },
    langNameActive: { color: 'white' },
    cameraWeb: {
      height: 200, backgroundColor: '#1E293B', borderRadius: 16,
      justifyContent: 'center', alignItems: 'center', marginBottom: 20, gap: 8,
    },
    cameraWebText: { fontSize: 15, fontWeight: '700', color: 'white' },
    cameraWebSub: { fontSize: 12, color: 'rgba(255,255,255,0.6)', textAlign: 'center', paddingHorizontal: 20 },
    cameraViewfinder: {
      height: 240, backgroundColor: '#000', borderRadius: 16,
      justifyContent: 'center', alignItems: 'center', marginBottom: 20, overflow: 'hidden',
    },
    corner: { position: 'absolute', width: 24, height: 24, borderColor: 'white' },
    cornerTopLeft: { top: 16, left: 16, borderTopWidth: 2, borderLeftWidth: 2 },
    cornerTopRight: { top: 16, right: 16, borderTopWidth: 2, borderRightWidth: 2 },
    cornerBottomLeft: { bottom: 16, left: 16, borderBottomWidth: 2, borderLeftWidth: 2 },
    cornerBottomRight: { bottom: 16, right: 16, borderBottomWidth: 2, borderRightWidth: 2 },
    scanLine: {
      position: 'absolute', width: '80%', height: 2,
      backgroundColor: '#0066CC', opacity: 0.8,
    },
    viewfinderText: { color: 'rgba(255,255,255,0.7)', fontSize: 13, marginBottom: 20 },
    captureBtn: {
      width: 64, height: 64, borderRadius: 32,
      borderWidth: 3, borderColor: 'white', justifyContent: 'center', alignItems: 'center',
    },
    captureBtnInner: { width: 52, height: 52, borderRadius: 26, backgroundColor: 'white' },
    sectionTitle: { fontSize: 14, fontWeight: '700', color: t.text, marginBottom: 12 },
    exampleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
    exampleCard: {
      backgroundColor: t.card, borderRadius: 12, borderWidth: 1, borderColor: t.border,
      paddingHorizontal: 14, paddingVertical: 10, alignItems: 'center',
    },
    exampleText: { fontSize: 18, fontWeight: '700', color: t.text },
    exampleLabel: { fontSize: 11, color: t.textSub, marginTop: 3 },
    resultCard: {
      backgroundColor: t.card, borderRadius: 14, padding: 16,
      borderWidth: 1, borderColor: t.border, marginTop: 8,
    },
    resultHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
    resultLang: { fontSize: 12, color: t.textSub, fontWeight: '600' },
    resultOriginal: { fontSize: 22, fontWeight: '700', color: t.text, marginBottom: 10 },
    resultDivider: { height: 1, backgroundColor: t.border, marginBottom: 10 },
    resultTranslated: { fontSize: 20, fontWeight: '700', color: '#0066CC' },
    resultNotes: { fontSize: 12, color: t.textSub, marginTop: 6 },
    fieldLabel: { fontSize: 13, fontWeight: '600', color: t.textSub, marginBottom: 8 },
    typeInput: {
      backgroundColor: t.card, borderRadius: 12, borderWidth: 1, borderColor: t.border,
      padding: 14, fontSize: 16, color: t.text, minHeight: 100, textAlignVertical: 'top', marginBottom: 14,
    },
    translateBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
      gap: 8, backgroundColor: '#0066CC', borderRadius: 12, padding: 14, marginBottom: 16,
    },
    translateBtnText: { color: 'white', fontWeight: '700', fontSize: 15 },
    tipBox: {
      flexDirection: 'row', gap: 10, backgroundColor: '#FFFBEB',
      borderRadius: 12, padding: 14, marginTop: 8, alignItems: 'flex-start',
    },
    tipText: { flex: 1, fontSize: 13, color: '#92400E', lineHeight: 19 },
    empty: { alignItems: 'center', paddingTop: 48 },
    emptyTitle: { fontSize: 18, fontWeight: '700', color: t.text, marginTop: 14, marginBottom: 8 },
    emptySub: { fontSize: 13, color: t.textSub, textAlign: 'center' },
    historyCard: {
      backgroundColor: t.card, borderRadius: 12, padding: 14, marginBottom: 10,
      borderWidth: 1, borderColor: t.border,
    },
    historyTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
    historyLang: { fontSize: 11, color: t.textSub, fontWeight: '600' },
    historyOriginal: { fontSize: 16, fontWeight: '700', color: t.text, marginBottom: 4 },
    historyTranslated: { fontSize: 15, color: '#0066CC', fontWeight: '600' },
  });
}
