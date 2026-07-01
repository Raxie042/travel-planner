import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { api } from '../lib/api';

const POPULAR = ['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF', 'CNY', 'INR', 'NGN', 'AED', 'SGD', 'MXN', 'BRL', 'ZAR'];

const CC: Record<string, string> = {
  // Major / Global
  USD: 'us', EUR: 'eu', GBP: 'gb', JPY: 'jp', CHF: 'ch', CAD: 'ca', AUD: 'au', NZD: 'nz',
  // Asia-Pacific
  CNY: 'cn', HKD: 'hk', SGD: 'sg', KRW: 'kr', INR: 'in', THB: 'th', MYR: 'my', IDR: 'id',
  PHP: 'ph', VND: 'vn', BDT: 'bd', PKR: 'pk', LKR: 'lk', NPR: 'np', MMK: 'mm', TWD: 'tw',
  // Middle East & Africa
  AED: 'ae', SAR: 'sa', QAR: 'qa', KWD: 'kw', BHD: 'bh', OMR: 'om', JOD: 'jo', ILS: 'il',
  TRY: 'tr', EGP: 'eg', NGN: 'ng', GHS: 'gh', KES: 'ke', ZAR: 'za', MAD: 'ma', TZS: 'tz',
  ETB: 'et', UGX: 'ug', XOF: 'sn',
  // Europe (non-Euro)
  SEK: 'se', NOK: 'no', DKK: 'dk', PLN: 'pl', CZK: 'cz', HUF: 'hu', RON: 'ro', BGN: 'bg',
  HRK: 'hr', RSD: 'rs', ISK: 'is',
  // Americas
  MXN: 'mx', BRL: 'br', ARS: 'ar', CLP: 'cl', COP: 'co', PEN: 'pe', UYU: 'uy', BOB: 'bo',
  PYG: 'py', CRC: 'cr', DOP: 'do', JMD: 'jm', TTD: 'tt', BBD: 'bb',
  // Central Asia & Russia
  RUB: 'ru', UAH: 'ua', KZT: 'kz', UZS: 'uz', GEL: 'ge', AMD: 'am', AZN: 'az',
};

const flagUrl = (code: string) => `https://flagcdn.com/w40/${CC[code] || 'un'}.png`;

const NAMES: Record<string, string> = {
  // Major / Global
  USD: 'US Dollar', EUR: 'Euro', GBP: 'British Pound', JPY: 'Japanese Yen',
  CHF: 'Swiss Franc', CAD: 'Canadian Dollar', AUD: 'Australian Dollar', NZD: 'New Zealand Dollar',
  // Asia-Pacific
  CNY: 'Chinese Yuan', HKD: 'Hong Kong Dollar', SGD: 'Singapore Dollar', KRW: 'South Korean Won',
  INR: 'Indian Rupee', THB: 'Thai Baht', MYR: 'Malaysian Ringgit', IDR: 'Indonesian Rupiah',
  PHP: 'Philippine Peso', VND: 'Vietnamese Dong', BDT: 'Bangladeshi Taka', PKR: 'Pakistani Rupee',
  LKR: 'Sri Lankan Rupee', NPR: 'Nepalese Rupee', MMK: 'Myanmar Kyat', TWD: 'Taiwan Dollar',
  // Middle East & Africa
  AED: 'UAE Dirham', SAR: 'Saudi Riyal', QAR: 'Qatari Riyal', KWD: 'Kuwaiti Dinar',
  BHD: 'Bahraini Dinar', OMR: 'Omani Rial', JOD: 'Jordanian Dinar', ILS: 'Israeli Shekel',
  TRY: 'Turkish Lira', EGP: 'Egyptian Pound', NGN: 'Nigerian Naira', GHS: 'Ghanaian Cedi',
  KES: 'Kenyan Shilling', ZAR: 'South African Rand', MAD: 'Moroccan Dirham', TZS: 'Tanzanian Shilling',
  ETB: 'Ethiopian Birr', UGX: 'Ugandan Shilling', XOF: 'West African CFA Franc',
  // Europe (non-Euro)
  SEK: 'Swedish Krona', NOK: 'Norwegian Krone', DKK: 'Danish Krone', PLN: 'Polish Zloty',
  CZK: 'Czech Koruna', HUF: 'Hungarian Forint', RON: 'Romanian Leu', BGN: 'Bulgarian Lev',
  HRK: 'Croatian Kuna', RSD: 'Serbian Dinar', ISK: 'Icelandic Króna',
  // Americas
  MXN: 'Mexican Peso', BRL: 'Brazilian Real', ARS: 'Argentine Peso', CLP: 'Chilean Peso',
  COP: 'Colombian Peso', PEN: 'Peruvian Sol', UYU: 'Uruguayan Peso', BOB: 'Bolivian Boliviano',
  PYG: 'Paraguayan Guaraní', CRC: 'Costa Rican Colón', DOP: 'Dominican Peso',
  JMD: 'Jamaican Dollar', TTD: 'Trinidad Dollar', BBD: 'Barbadian Dollar',
  // Central Asia & Russia
  RUB: 'Russian Ruble', UAH: 'Ukrainian Hryvnia', KZT: 'Kazakhstani Tenge',
  UZS: 'Uzbekistani Som', GEL: 'Georgian Lari', AMD: 'Armenian Dram', AZN: 'Azerbaijani Manat',
};

export default function CurrencyConverterScreen({ navigation }: any) {
  const [amount, setAmount] = useState('100');
  const [from, setFrom] = useState('USD');
  const [to, setTo] = useState('EUR');
  const [rates, setRates] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState('');
  const [selectMode, setSelectMode] = useState<'from' | 'to' | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');
  const [days, setDays] = useState('7');
  const [dailyBudget, setDailyBudget] = useState('100');

  useEffect(() => {
    loadRates();
  }, [from]);

  const loadRates = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/api/utility/currency?base=${from}`);
      if (res.data?.data?.rates) {
        setRates(res.data.data.rates);
        setLastUpdated(res.data.data.updated);
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const converted = rates[to] ? (parseFloat(amount || '0') * rates[to]).toFixed(2) : '—';
  const rate = rates[to]?.toFixed(4) || '—';

  const swap = () => { const tmp = from; setFrom(to); setTo(tmp); };

  if (selectMode) {
    const ALL_CODES = Object.keys(NAMES).sort();
    const q = pickerSearch.trim().toUpperCase();
    const filtered = q
      ? ALL_CODES.filter(c => c.includes(q) || NAMES[c].toUpperCase().includes(q))
      : ALL_CODES;
    const popularFiltered = filtered.filter(c => POPULAR.includes(c));
    const otherFiltered = filtered.filter(c => !POPULAR.includes(c));
    const selected = selectMode === 'from' ? from : to;

    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => { setSelectMode(null); setPickerSearch(''); }}>
            <Ionicons name="chevron-back" size={22} color="#0066CC" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Select {selectMode === 'from' ? 'Base' : 'Target'} Currency</Text>
          <View style={{ width: 32 }} />
        </View>
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color="#94A3B8" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search currencies…"
            placeholderTextColor="#94A3B8"
            value={pickerSearch}
            onChangeText={setPickerSearch}
            autoCapitalize="characters"
            autoCorrect={false}
          />
          {pickerSearch.length > 0 && (
            <TouchableOpacity onPress={() => setPickerSearch('')}>
              <Ionicons name="close-circle" size={18} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>
        <ScrollView keyboardShouldPersistTaps="handled">
          {popularFiltered.length > 0 && (
            <>
              <Text style={styles.pickerSectionLabel}>Popular</Text>
              {popularFiltered.map(code => (
                <TouchableOpacity key={code} style={[styles.currencyRow, selected === code && styles.currencyRowActive]}
                  onPress={() => { selectMode === 'from' ? setFrom(code) : setTo(code); setSelectMode(null); setPickerSearch(''); }}>
                  <Image source={{ uri: flagUrl(code) }} style={styles.flagSmall} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.currencyCode}>{code}</Text>
                    <Text style={styles.currencyName}>{NAMES[code]}</Text>
                  </View>
                  {selected === code && <Ionicons name="checkmark-circle" size={20} color="#0066CC" />}
                </TouchableOpacity>
              ))}
            </>
          )}
          {otherFiltered.length > 0 && (
            <>
              <Text style={styles.pickerSectionLabel}>{q ? 'Results' : 'All Currencies'}</Text>
              {otherFiltered.map(code => (
                <TouchableOpacity key={code} style={[styles.currencyRow, selected === code && styles.currencyRowActive]}
                  onPress={() => { selectMode === 'from' ? setFrom(code) : setTo(code); setSelectMode(null); setPickerSearch(''); }}>
                  <Image source={{ uri: flagUrl(code) }} style={styles.flagSmall} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.currencyCode}>{code}</Text>
                    <Text style={styles.currencyName}>{NAMES[code]}</Text>
                  </View>
                  {selected === code && <Ionicons name="checkmark-circle" size={20} color="#0066CC" />}
                </TouchableOpacity>
              ))}
            </>
          )}
          {filtered.length === 0 && (
            <View style={{ alignItems: 'center', paddingTop: 48 }}>
              <Ionicons name="search-outline" size={40} color="#CBD5E1" />
              <Text style={{ marginTop: 12, color: '#94A3B8', fontSize: 15 }}>No currencies match "{pickerSearch}"</Text>
            </View>
          )}
          <View style={{ height: 30 }} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="chevron-back" size={22} color="#0066CC" /></TouchableOpacity>
        <Text style={styles.headerTitle}>Currency Converter</Text>
        <TouchableOpacity onPress={loadRates}><Ionicons name="refresh-outline" size={20} color="#0066CC" /></TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Converter card */}
        <View style={styles.converterCard}>
          {/* From */}
          <View style={styles.currencyBlock}>
            <TouchableOpacity style={styles.currencyPicker} onPress={() => setSelectMode('from')}>
              <Image source={{ uri: flagUrl(from) }} style={styles.flagLarge} />
              <View style={{ flex: 1 }}>
                <Text style={styles.pickerCode}>{from}</Text>
                <Text style={styles.pickerName}>{NAMES[from] || from}</Text>
              </View>
              <Ionicons name="chevron-down" size={16} color="#64748B" />
            </TouchableOpacity>
            <TextInput
              style={styles.amountInput}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor="#94A3B8"
            />
          </View>

          {/* Swap */}
          <TouchableOpacity style={styles.swapBtn} onPress={swap}>
            <MaterialIcons name="swap-vert" size={24} color="white" />
          </TouchableOpacity>

          {/* To */}
          <View style={styles.currencyBlock}>
            <TouchableOpacity style={styles.currencyPicker} onPress={() => setSelectMode('to')}>
              <Image source={{ uri: flagUrl(to) }} style={styles.flagLarge} />
              <View style={{ flex: 1 }}>
                <Text style={styles.pickerCode}>{to}</Text>
                <Text style={styles.pickerName}>{NAMES[to] || to}</Text>
              </View>
              <Ionicons name="chevron-down" size={16} color="#64748B" />
            </TouchableOpacity>
            {loading ? <ActivityIndicator color="#0066CC" style={{ padding: 16 }} /> : (
              <Text style={styles.convertedAmount}>{converted}</Text>
            )}
          </View>

          <View style={styles.rateRow}>
            <Ionicons name="information-circle-outline" size={14} color="#94A3B8" />
            <Text style={styles.rateText}>1 {from} = {rate} {to}</Text>
            {lastUpdated && <Text style={styles.updatedText}>· Updated {new Date(lastUpdated).toLocaleDateString()}</Text>}
          </View>
        </View>

        {/* Quick amounts */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Convert</Text>
          <View style={styles.quickGrid}>
            {[50, 100, 200, 500, 1000, 5000].map(val => (
              <TouchableOpacity key={val} style={[styles.quickBtn, amount === String(val) && styles.quickBtnActive]} onPress={() => setAmount(String(val))}>
                <Text style={[styles.quickBtnText, amount === String(val) && styles.quickBtnTextActive]}>{val}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Budget calculator */}
        {rates[to] && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>How Much Do I Need?</Text>
            <View style={styles.calcRow}>
              <View style={styles.calcField}>
                <Text style={styles.calcLabel}>Days</Text>
                <TextInput style={styles.calcInput} value={days} onChangeText={setDays} keyboardType="number-pad" placeholder="7" placeholderTextColor="#94A3B8" />
              </View>
              <Text style={styles.calcX}>×</Text>
              <View style={styles.calcField}>
                <Text style={styles.calcLabel}>Daily ({from})</Text>
                <TextInput style={styles.calcInput} value={dailyBudget} onChangeText={setDailyBudget} keyboardType="decimal-pad" placeholder="100" placeholderTextColor="#94A3B8" />
              </View>
              <Text style={styles.calcX}>=</Text>
              <View style={[styles.calcField, styles.calcResult]}>
                <Text style={styles.calcLabel}>{to} needed</Text>
                <Text style={styles.calcTotal}>
                  {isNaN(parseFloat(days) * parseFloat(dailyBudget) * rates[to]) ? '—' : Math.ceil(parseFloat(days) * parseFloat(dailyBudget) * rates[to]).toLocaleString()}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Travel tips */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Travel Money Tips</Text>
          {[
            { icon: 'close-circle-outline', color: '#EF4444', text: 'Avoid airport exchange booths — rates are typically 15–20% worse' },
            { icon: 'card-outline', color: '#3B82F6', text: 'Notify your bank before travelling to avoid card blocks' },
            { icon: 'cash-outline', color: '#10B981', text: 'Withdraw local cash on arrival at an ATM for best rates' },
            { icon: 'shield-outline', color: '#8B5CF6', text: 'Keep a small emergency stash ($50–100) separate from your wallet' },
            { icon: 'phone-portrait-outline', color: '#F59E0B', text: 'Wise, Revolut and similar apps offer near-interbank exchange rates' },
          ].map((tip, i) => (
            <View key={i} style={styles.tipRow}>
              <Ionicons name={tip.icon as any} size={18} color={tip.color} />
              <Text style={styles.tipText}>{tip.text}</Text>
            </View>
          ))}
        </View>

        {/* All popular rates */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>All Rates vs {from}</Text>
          {Object.keys(NAMES).filter(c => c !== from).sort().map(code => (
            <TouchableOpacity key={code} style={styles.rateListRow} onPress={() => setTo(code)}>
              <Image source={{ uri: flagUrl(code) }} style={styles.rateFlag} />
              <Text style={styles.rateCode}>{code}</Text>
              <Text style={styles.rateName}>{NAMES[code] || code}</Text>
              <Text style={styles.rateValue}>{rates[code]?.toFixed(4) || '—'}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#1E293B' },
  converterCard: { backgroundColor: 'white', margin: 16, borderRadius: 20, padding: 20, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  currencyBlock: { backgroundColor: '#F8FAFC', borderRadius: 14, padding: 14, marginBottom: 8 },
  currencyPicker: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  flagLarge: { width: 40, height: 28, borderRadius: 4 },
  pickerCode: { fontSize: 18, fontWeight: 'bold', color: '#1E293B' },
  pickerName: { fontSize: 12, color: '#64748B' },
  amountInput: { fontSize: 32, fontWeight: 'bold', color: '#0066CC', paddingTop: 4 },
  convertedAmount: { fontSize: 32, fontWeight: 'bold', color: '#10B981', paddingTop: 4 },
  swapBtn: { alignSelf: 'center', backgroundColor: '#0066CC', borderRadius: 24, padding: 10, marginVertical: 4 },
  rateRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
  rateText: { fontSize: 13, color: '#64748B' },
  updatedText: { fontSize: 11, color: '#94A3B8' },
  section: { backgroundColor: 'white', marginHorizontal: 16, marginBottom: 12, borderRadius: 16, padding: 18, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#1E293B', marginBottom: 14 },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  quickBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, backgroundColor: '#F1F5F9' },
  quickBtnActive: { backgroundColor: '#0066CC' },
  quickBtnText: { fontSize: 14, fontWeight: '600', color: '#475569' },
  quickBtnTextActive: { color: 'white' },
  rateListRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F8FAFC', gap: 10 },
  rateFlag: { width: 28, height: 20, borderRadius: 3 },
  rateCode: { fontSize: 14, fontWeight: 'bold', color: '#1E293B', width: 42 },
  rateName: { flex: 1, fontSize: 13, color: '#64748B' },
  rateValue: { fontSize: 14, fontWeight: '600', color: '#1E293B' },
  currencyRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F8FAFC' },
  currencyRowActive: { backgroundColor: '#EFF6FF' },
  flagSmall: { width: 32, height: 22, borderRadius: 3 },
  currencyCode: { fontSize: 15, fontWeight: 'bold', color: '#1E293B' },
  currencyName: { fontSize: 13, color: '#64748B' },
  calcRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  calcField: { flex: 1 },
  calcResult: { flex: 1.2 },
  calcLabel: { fontSize: 11, color: '#94A3B8', fontWeight: '600', marginBottom: 6 },
  calcInput: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 10, fontSize: 16, fontWeight: '700', color: '#1E293B', textAlign: 'center' },
  calcX: { fontSize: 18, color: '#94A3B8', fontWeight: '700', paddingBottom: 10 },
  calcTotal: { fontSize: 20, fontWeight: 'bold', color: '#0066CC' },
  tipRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 12 },
  tipText: { flex: 1, fontSize: 13, color: '#475569', lineHeight: 18 },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'white', marginHorizontal: 16, marginVertical: 10, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: '#E2E8F0' },
  searchInput: { flex: 1, fontSize: 15, color: '#1E293B' },
  pickerSectionLabel: { fontSize: 12, fontWeight: '700', color: '#94A3B8', letterSpacing: 0.8, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 6, textTransform: 'uppercase' },
});
