import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme, ThemeColors } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';

interface VaccineRequirement {
  name: string;
  required: boolean;
  recommended: boolean;
  notes?: string;
}

interface EntryRule {
  category: string;
  icon: string;
  status: 'open' | 'restricted' | 'conditional';
  description: string;
}

interface CountryHealth {
  country: string;
  flag: string;
  region: string;
  lastUpdated: string;
  overallRisk: 'Low' | 'Moderate' | 'High';
  entryRules: EntryRule[];
  vaccines: VaccineRequirement[];
  healthTips: string[];
  emergencyNumbers: { label: string; number: string }[];
}

const HEALTH_DATA: Record<string, CountryHealth> = {
  Japan: {
    country: 'Japan', flag: '🇯🇵', region: 'Asia', lastUpdated: '2026-05-15', overallRisk: 'Low',
    entryRules: [
      { category: 'Passport', icon: 'card-outline', status: 'open', description: 'Valid passport required. No visa for stays under 90 days for most nationalities.' },
      { category: 'Vaccination', icon: 'medkit-outline', status: 'open', description: 'No COVID-19 vaccination requirement. All restrictions lifted as of May 2023.' },
      { category: 'Health Forms', icon: 'document-text-outline', status: 'open', description: 'No health declaration forms required on arrival.' },
      { category: 'Insurance', icon: 'shield-checkmark-outline', status: 'conditional', description: 'Travel insurance recommended but not mandatory.' },
    ],
    vaccines: [
      { name: 'Hepatitis A', required: false, recommended: true, notes: 'Recommended for all travellers' },
      { name: 'Hepatitis B', required: false, recommended: true, notes: 'Recommended for long-term travellers' },
      { name: 'Japanese Encephalitis', required: false, recommended: true, notes: 'If visiting rural areas May–Sep' },
      { name: 'Tetanus/Diphtheria', required: false, recommended: true },
      { name: 'MMR (Measles)', required: false, recommended: true, notes: 'Ensure up to date' },
      { name: 'COVID-19', required: false, recommended: false, notes: 'No longer required' },
      { name: 'Rabies', required: false, recommended: false, notes: 'Only if handling animals' },
    ],
    healthTips: [
      'Tap water is safe to drink throughout Japan',
      'Japan has excellent medical facilities — most major hospitals have English-speaking staff',
      'Carry a Japanese phrasebook with medical terms as a backup',
      'Insect repellent recommended for rural and forested areas during summer',
      'Sun protection essential — UV index is very high Jun–Aug',
    ],
    emergencyNumbers: [
      { label: 'Emergency (Police)', number: '110' },
      { label: 'Emergency (Fire/Ambulance)', number: '119' },
      { label: 'Japan Helpline (English)', number: '0120-461-997' },
    ],
  },
  Thailand: {
    country: 'Thailand', flag: '🇹🇭', region: 'Asia', lastUpdated: '2026-05-20', overallRisk: 'Moderate',
    entryRules: [
      { category: 'Passport', icon: 'card-outline', status: 'open', description: 'Valid passport with 6+ months validity. Visa-on-arrival or visa exemption for most nationalities.' },
      { category: 'Vaccination', icon: 'medkit-outline', status: 'open', description: 'No COVID-19 vaccination requirement.' },
      { category: 'Health Forms', icon: 'document-text-outline', status: 'open', description: 'No health declaration forms required.' },
      { category: 'Insurance', icon: 'shield-checkmark-outline', status: 'conditional', description: 'Travel insurance strongly recommended given tropical disease risks.' },
    ],
    vaccines: [
      { name: 'Hepatitis A', required: false, recommended: true, notes: 'Highly recommended for all travellers' },
      { name: 'Hepatitis B', required: false, recommended: true },
      { name: 'Typhoid', required: false, recommended: true, notes: 'Especially if eating street food' },
      { name: 'Cholera', required: false, recommended: true, notes: 'Moderate risk in rural areas' },
      { name: 'Dengue Fever', required: false, recommended: true, notes: 'No vaccine — use DEET repellent' },
      { name: 'Malaria', required: false, recommended: true, notes: 'Prophylaxis if visiting northern border regions' },
      { name: 'Rabies', required: false, recommended: true, notes: 'Recommended if staying >1 month or handling animals' },
      { name: 'COVID-19', required: false, recommended: false, notes: 'No longer required' },
    ],
    healthTips: [
      'Avoid tap water — drink bottled water only',
      'Use DEET insect repellent, especially at dusk and dawn',
      'Street food is generally safe but choose busy stalls with high turnover',
      'Medical facilities in Bangkok and Phuket are excellent; rural areas have limited care',
      'Sun and heat stroke risk is very high — stay hydrated and seek shade midday',
      'Mosquito nets recommended if staying in budget accommodation',
    ],
    emergencyNumbers: [
      { label: 'Tourist Police', number: '1155' },
      { label: 'Emergency', number: '191' },
      { label: 'Ambulance', number: '1669' },
    ],
  },
  France: {
    country: 'France', flag: '🇫🇷', region: 'Europe', lastUpdated: '2026-04-10', overallRisk: 'Low',
    entryRules: [
      { category: 'Passport/ID', icon: 'card-outline', status: 'open', description: 'EU/EEA citizens: national ID card valid. Others: valid passport. No visa for stays under 90 days for most nationalities.' },
      { category: 'Vaccination', icon: 'medkit-outline', status: 'open', description: 'No vaccination requirements. All COVID-19 restrictions lifted.' },
      { category: 'Health Forms', icon: 'document-text-outline', status: 'open', description: 'No health forms required on entry.' },
      { category: 'Insurance', icon: 'shield-checkmark-outline', status: 'conditional', description: 'EHIC/GHIC card covers EU citizens. All others should have travel insurance.' },
    ],
    vaccines: [
      { name: 'Routine vaccines', required: false, recommended: true, notes: 'Ensure MMR, Tdap, flu are up to date' },
      { name: 'Hepatitis B', required: false, recommended: true },
      { name: 'COVID-19', required: false, recommended: false, notes: 'No longer required' },
    ],
    healthTips: [
      'Tap water is safe throughout France',
      'European Health Insurance Card (EHIC/GHIC) entitles EU/UK citizens to state healthcare',
      'Pharmacies (green cross) are excellent first point of contact for minor ailments',
      'Tick-borne encephalitis risk in forested areas, especially Alsace region — wear long sleeves',
      'Heat waves are increasingly common Jul–Aug; stay hydrated and cool',
    ],
    emergencyNumbers: [
      { label: 'Emergency (EU)', number: '112' },
      { label: 'Police', number: '17' },
      { label: 'SAMU (Ambulance)', number: '15' },
    ],
  },
  UAE: {
    country: 'UAE', flag: '🇦🇪', region: 'Middle East', lastUpdated: '2026-05-01', overallRisk: 'Low',
    entryRules: [
      { category: 'Passport', icon: 'card-outline', status: 'open', description: 'Valid passport with 6+ months validity. Visa-on-arrival for 90 days for most Western nationalities.' },
      { category: 'Vaccination', icon: 'medkit-outline', status: 'open', description: 'Yellow Fever certificate required if arriving from endemic countries.' },
      { category: 'Health Forms', icon: 'document-text-outline', status: 'open', description: 'No health declaration required.' },
      { category: 'Medications', icon: 'flask-outline', status: 'conditional', description: 'Certain medications (codeine, tramadol) require advance permit. Check MOH website.' },
    ],
    vaccines: [
      { name: 'Hepatitis A', required: false, recommended: true },
      { name: 'Hepatitis B', required: false, recommended: true },
      { name: 'Typhoid', required: false, recommended: true, notes: 'If eating outside tourist areas' },
      { name: 'Yellow Fever', required: true, recommended: true, notes: 'Required only if arriving from endemic country' },
      { name: 'COVID-19', required: false, recommended: false, notes: 'No longer required' },
    ],
    healthTips: [
      'Tap water is safe but bottled water is preferred',
      'Extreme heat (45°C+) in summer — limit outdoor activity 11am–4pm',
      'Excellent private hospitals in Dubai and Abu Dhabi',
      'Some prescription medications are banned — carry doctor\'s letter and original packaging',
      'Sand storms (haboob) can cause respiratory issues — carry antihistamines',
    ],
    emergencyNumbers: [
      { label: 'Emergency', number: '999' },
      { label: 'Ambulance', number: '998' },
      { label: 'Police', number: '999' },
    ],
  },
};

const COUNTRIES = Object.keys(HEALTH_DATA);

const RISK_CONFIG = {
  Low:      { color: '#10B981', bg: '#F0FDF4', icon: 'checkmark-circle' as const },
  Moderate: { color: '#F59E0B', bg: '#FFFBEB', icon: 'alert-circle' as const },
  High:     { color: '#EF4444', bg: '#FEF2F2', icon: 'warning' as const },
};

const STATUS_COLORS = { open: '#10B981', restricted: '#EF4444', conditional: '#F59E0B' };

export default function HealthRequirementsScreen() {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const showToast = useToast();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [selected, setSelected] = useState('Japan');
  const [search, setSearch] = useState('');
  const [expandedSection, setExpandedSection] = useState<string | null>('entry');

  const data = HEALTH_DATA[selected];
  const risk = RISK_CONFIG[data.overallRisk];

  const filteredCountries = COUNTRIES.filter(c => c.toLowerCase().includes(search.toLowerCase()));

  const toggle = (section: string) =>
    setExpandedSection(s => s === section ? null : section);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Health & Entry Rules</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {/* Country search */}
        <View style={styles.searchRow}>
          <Ionicons name="search-outline" size={15} color={theme.textSub} />
          <TextInput
            style={styles.searchInput} value={search} onChangeText={setSearch}
            placeholder="Search destination…" placeholderTextColor={theme.placeholder}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.countryScroll}>
          {filteredCountries.map(c => (
            <TouchableOpacity
              key={c}
              style={[styles.countryChip, selected === c && styles.countryChipActive]}
              onPress={() => setSelected(c)}
            >
              <Text style={styles.countryFlag}>{HEALTH_DATA[c].flag}</Text>
              <Text style={[styles.countryName, selected === c && styles.countryNameActive]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Risk overview */}
        <View style={[styles.riskCard, { backgroundColor: risk.bg, borderColor: risk.color + '40' }]}>
          <View style={styles.riskLeft}>
            <Ionicons name={risk.icon} size={28} color={risk.color} />
            <View>
              <Text style={[styles.riskLevel, { color: risk.color }]}>{data.overallRisk} Risk</Text>
              <Text style={styles.riskCountry}>{data.flag} {data.country}</Text>
            </View>
          </View>
          <Text style={styles.riskUpdated}>Updated {data.lastUpdated}</Text>
        </View>

        <View style={styles.disclaimer}>
          <Ionicons name="information-circle-outline" size={14} color="#F59E0B" />
          <Text style={styles.disclaimerText}>
            Requirements change frequently. Always verify with official government sources before travel.
          </Text>
        </View>

        {/* Entry Rules */}
        <TouchableOpacity style={styles.sectionHeader} onPress={() => toggle('entry')}>
          <Text style={styles.sectionTitle}>Entry Requirements</Text>
          <Ionicons name={expandedSection === 'entry' ? 'chevron-up' : 'chevron-down'} size={18} color={theme.textSub} />
        </TouchableOpacity>
        {expandedSection === 'entry' && (
          <View style={styles.sectionBody}>
            {data.entryRules.map((rule, i) => (
              <View key={i} style={styles.ruleCard}>
                <View style={styles.ruleLeft}>
                  <View style={[styles.ruleIcon, { backgroundColor: STATUS_COLORS[rule.status] + '15' }]}>
                    <Ionicons name={rule.icon as any} size={18} color={STATUS_COLORS[rule.status]} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.ruleTitleRow}>
                      <Text style={styles.ruleCategory}>{rule.category}</Text>
                      <View style={[styles.ruleStatus, { backgroundColor: STATUS_COLORS[rule.status] + '20' }]}>
                        <Text style={[styles.ruleStatusText, { color: STATUS_COLORS[rule.status] }]}>
                          {rule.status.charAt(0).toUpperCase() + rule.status.slice(1)}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.ruleDesc}>{rule.description}</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Vaccines */}
        <TouchableOpacity style={styles.sectionHeader} onPress={() => toggle('vaccines')}>
          <Text style={styles.sectionTitle}>Vaccinations</Text>
          <Ionicons name={expandedSection === 'vaccines' ? 'chevron-up' : 'chevron-down'} size={18} color={theme.textSub} />
        </TouchableOpacity>
        {expandedSection === 'vaccines' && (
          <View style={styles.sectionBody}>
            {data.vaccines.map((v, i) => (
              <View key={i} style={styles.vaccineRow}>
                <View style={styles.vaccineLeft}>
                  <Ionicons
                    name={v.required ? 'alert-circle' : v.recommended ? 'checkmark-circle-outline' : 'close-circle-outline'}
                    size={18}
                    color={v.required ? '#EF4444' : v.recommended ? '#10B981' : theme.textMuted}
                  />
                  <View>
                    <Text style={styles.vaccineName}>{v.name}</Text>
                    {v.notes && <Text style={styles.vaccineNotes}>{v.notes}</Text>}
                  </View>
                </View>
                <View style={[
                  styles.vaccineTag,
                  { backgroundColor: v.required ? '#FEF2F2' : v.recommended ? '#F0FDF4' : '#F1F5F9' }
                ]}>
                  <Text style={[
                    styles.vaccineTagText,
                    { color: v.required ? '#EF4444' : v.recommended ? '#10B981' : theme.textMuted }
                  ]}>
                    {v.required ? 'Required' : v.recommended ? 'Advised' : 'Optional'}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Health tips */}
        <TouchableOpacity style={styles.sectionHeader} onPress={() => toggle('tips')}>
          <Text style={styles.sectionTitle}>Health Tips</Text>
          <Ionicons name={expandedSection === 'tips' ? 'chevron-up' : 'chevron-down'} size={18} color={theme.textSub} />
        </TouchableOpacity>
        {expandedSection === 'tips' && (
          <View style={styles.sectionBody}>
            {data.healthTips.map((tip, i) => (
              <View key={i} style={styles.tipRow}>
                <Ionicons name="bulb-outline" size={15} color="#10B981" />
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Emergency numbers */}
        <TouchableOpacity style={styles.sectionHeader} onPress={() => toggle('emergency')}>
          <Text style={styles.sectionTitle}>Emergency Numbers</Text>
          <Ionicons name={expandedSection === 'emergency' ? 'chevron-up' : 'chevron-down'} size={18} color={theme.textSub} />
        </TouchableOpacity>
        {expandedSection === 'emergency' && (
          <View style={styles.sectionBody}>
            {data.emergencyNumbers.map((e, i) => (
              <TouchableOpacity key={i} style={styles.emergencyRow} onPress={() => showToast(`Calling ${e.number}…`, 'info')}>
                <Ionicons name="call-outline" size={18} color="#EF4444" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.emergencyLabel}>{e.label}</Text>
                </View>
                <Text style={styles.emergencyNumber}>{e.number}</Text>
                <Ionicons name="chevron-forward" size={14} color={theme.textSub} />
              </TouchableOpacity>
            ))}
          </View>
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
    body: { padding: 16 },
    searchRow: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      backgroundColor: t.card, borderRadius: 10, borderWidth: 1, borderColor: t.border,
      paddingHorizontal: 12, paddingVertical: 8, marginBottom: 12,
    },
    searchInput: { flex: 1, fontSize: 14, color: t.text },
    countryScroll: { marginBottom: 16 },
    countryChip: {
      flexDirection: 'row', alignItems: 'center', gap: 6,
      paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20,
      backgroundColor: t.card, borderWidth: 1, borderColor: t.border, marginRight: 8,
    },
    countryChipActive: { backgroundColor: '#0066CC', borderColor: '#0066CC' },
    countryFlag: { fontSize: 16 },
    countryName: { fontSize: 13, fontWeight: '600', color: t.textSub },
    countryNameActive: { color: 'white' },
    riskCard: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      borderRadius: 14, padding: 16, marginBottom: 12, borderWidth: 1,
    },
    riskLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    riskLevel: { fontSize: 18, fontWeight: '800' },
    riskCountry: { fontSize: 13, color: '#374151', marginTop: 2 },
    riskUpdated: { fontSize: 11, color: '#6B7280' },
    disclaimer: {
      flexDirection: 'row', gap: 8, alignItems: 'flex-start',
      backgroundColor: '#FFFBEB', borderRadius: 10, padding: 12, marginBottom: 16,
    },
    disclaimerText: { flex: 1, fontSize: 12, color: '#92400E', lineHeight: 18 },
    sectionHeader: {
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
      backgroundColor: t.card, borderRadius: 12, padding: 14, marginBottom: 2,
      borderWidth: 1, borderColor: t.border,
    },
    sectionTitle: { fontSize: 15, fontWeight: '700', color: t.text },
    sectionBody: { backgroundColor: t.card, borderRadius: 12, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: t.border, borderTopWidth: 0, borderTopLeftRadius: 0, borderTopRightRadius: 0 },
    ruleCard: { marginBottom: 14 },
    ruleLeft: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
    ruleIcon: { width: 38, height: 38, borderRadius: 19, justifyContent: 'center', alignItems: 'center' },
    ruleTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
    ruleCategory: { fontSize: 14, fontWeight: '700', color: t.text },
    ruleStatus: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
    ruleStatusText: { fontSize: 11, fontWeight: '700' },
    ruleDesc: { fontSize: 13, color: t.textSub, lineHeight: 19 },
    vaccineRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: t.border },
    vaccineLeft: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, flex: 1 },
    vaccineName: { fontSize: 14, fontWeight: '600', color: t.text },
    vaccineNotes: { fontSize: 12, color: t.textSub, marginTop: 2 },
    vaccineTag: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
    vaccineTagText: { fontSize: 11, fontWeight: '700' },
    tipRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginBottom: 10 },
    tipText: { flex: 1, fontSize: 13, color: t.text, lineHeight: 20 },
    emergencyRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: t.border },
    emergencyLabel: { fontSize: 14, color: t.text },
    emergencyNumber: { fontSize: 18, fontWeight: '800', color: '#EF4444' },
  });
}
