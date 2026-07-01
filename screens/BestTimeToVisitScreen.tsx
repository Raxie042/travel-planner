import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme, ThemeColors } from '../contexts/ThemeContext';

interface MonthData {
  month: string; short: string;
  temp: number; rain: number; crowd: number; price: number;
  weather: string; icon: string;
}

const DESTINATIONS: Record<string, { title: string; country: string; description: string; best: string; avoid: string; months: MonthData[] }> = {
  bali: {
    title: 'Bali', country: 'Indonesia', best: 'Apr–Oct', avoid: 'Nov–Mar',
    description: 'Tropical paradise with temples, rice terraces, and beaches.',
    months: [
      { month: 'January', short: 'Jan', temp: 28, rain: 85, crowd: 55, price: 70, weather: 'Rainy', icon: 'rainy-outline' },
      { month: 'February', short: 'Feb', temp: 28, rain: 88, crowd: 50, price: 65, weather: 'Rainy', icon: 'rainy-outline' },
      { month: 'March', short: 'Mar', temp: 29, rain: 75, crowd: 55, price: 70, weather: 'Rainy', icon: 'rainy-outline' },
      { month: 'April', short: 'Apr', temp: 30, rain: 40, crowd: 65, price: 80, weather: 'Partly cloudy', icon: 'partly-sunny-outline' },
      { month: 'May', short: 'May', temp: 30, rain: 20, crowd: 70, price: 85, weather: 'Sunny', icon: 'sunny-outline' },
      { month: 'June', short: 'Jun', temp: 29, rain: 15, crowd: 85, price: 100, weather: 'Sunny', icon: 'sunny-outline' },
      { month: 'July', short: 'Jul', temp: 28, rain: 10, crowd: 100, price: 120, weather: 'Sunny & Dry', icon: 'sunny-outline' },
      { month: 'August', short: 'Aug', temp: 28, rain: 12, crowd: 100, price: 125, weather: 'Sunny & Dry', icon: 'sunny-outline' },
      { month: 'September', short: 'Sep', temp: 29, rain: 18, crowd: 75, price: 90, weather: 'Sunny', icon: 'sunny-outline' },
      { month: 'October', short: 'Oct', temp: 30, rain: 35, crowd: 65, price: 80, weather: 'Partly cloudy', icon: 'partly-sunny-outline' },
      { month: 'November', short: 'Nov', temp: 29, rain: 65, crowd: 50, price: 65, weather: 'Rainy', icon: 'rainy-outline' },
      { month: 'December', short: 'Dec', temp: 28, rain: 80, crowd: 75, price: 100, weather: 'Rainy', icon: 'rainy-outline' },
    ],
  },
  tokyo: {
    title: 'Tokyo', country: 'Japan', best: 'Mar–May, Sep–Nov', avoid: 'Jul–Aug',
    description: 'Futuristic megacity with ancient temples, great food, and cherry blossoms.',
    months: [
      { month: 'January', short: 'Jan', temp: 6, rain: 20, crowd: 55, price: 75, weather: 'Cold & dry', icon: 'snow-outline' },
      { month: 'February', short: 'Feb', temp: 7, rain: 25, crowd: 55, price: 75, weather: 'Cold', icon: 'snow-outline' },
      { month: 'March', short: 'Mar', temp: 11, rain: 40, crowd: 85, price: 110, weather: 'Cherry blossoms!', icon: 'flower-outline' },
      { month: 'April', short: 'Apr', temp: 16, rain: 45, crowd: 90, price: 120, weather: 'Mild & lovely', icon: 'sunny-outline' },
      { month: 'May', short: 'May', temp: 21, rain: 50, crowd: 80, price: 100, weather: 'Warm', icon: 'partly-sunny-outline' },
      { month: 'June', short: 'Jun', temp: 24, rain: 80, crowd: 65, price: 80, weather: 'Rainy season', icon: 'rainy-outline' },
      { month: 'July', short: 'Jul', temp: 28, rain: 70, crowd: 70, price: 95, weather: 'Hot & humid', icon: 'thermometer-outline' },
      { month: 'August', short: 'Aug', temp: 30, rain: 75, crowd: 75, price: 100, weather: 'Very hot', icon: 'thermometer-outline' },
      { month: 'September', short: 'Sep', temp: 25, rain: 60, crowd: 70, price: 90, weather: 'Warm', icon: 'partly-sunny-outline' },
      { month: 'October', short: 'Oct', temp: 19, rain: 40, crowd: 85, price: 110, weather: 'Autumn colours', icon: 'leaf-outline' },
      { month: 'November', short: 'Nov', temp: 13, rain: 30, crowd: 80, price: 100, weather: 'Crisp', icon: 'partly-sunny-outline' },
      { month: 'December', short: 'Dec', temp: 8, rain: 22, crowd: 70, price: 90, weather: 'Cold & festive', icon: 'snow-outline' },
    ],
  },
  paris: {
    title: 'Paris', country: 'France', best: 'Apr–Jun, Sep–Oct', avoid: 'Jul–Aug',
    description: 'City of light — art, fashion, food, and the Eiffel Tower.',
    months: [
      { month: 'January', short: 'Jan', temp: 5, rain: 45, crowd: 40, price: 60, weather: 'Cold', icon: 'snow-outline' },
      { month: 'February', short: 'Feb', temp: 6, rain: 42, crowd: 45, price: 65, weather: 'Cold', icon: 'snow-outline' },
      { month: 'March', short: 'Mar', temp: 10, rain: 50, crowd: 60, price: 80, weather: 'Cool', icon: 'partly-sunny-outline' },
      { month: 'April', short: 'Apr', temp: 14, rain: 48, crowd: 75, price: 95, weather: 'Mild & lovely', icon: 'sunny-outline' },
      { month: 'May', short: 'May', temp: 18, rain: 52, crowd: 80, price: 100, weather: 'Warm', icon: 'sunny-outline' },
      { month: 'June', short: 'Jun', temp: 22, rain: 45, crowd: 90, price: 115, weather: 'Warm & sunny', icon: 'sunny-outline' },
      { month: 'July', short: 'Jul', temp: 25, rain: 38, crowd: 100, price: 130, weather: 'Hot & crowded', icon: 'thermometer-outline' },
      { month: 'August', short: 'Aug', temp: 25, rain: 36, crowd: 100, price: 125, weather: 'Hot, locals away', icon: 'thermometer-outline' },
      { month: 'September', short: 'Sep', temp: 20, rain: 42, crowd: 80, price: 105, weather: 'Ideal', icon: 'sunny-outline' },
      { month: 'October', short: 'Oct', temp: 14, rain: 55, crowd: 65, price: 85, weather: 'Cool, colourful', icon: 'leaf-outline' },
      { month: 'November', short: 'Nov', temp: 8, rain: 50, crowd: 50, price: 70, weather: 'Grey & cool', icon: 'cloudy-outline' },
      { month: 'December', short: 'Dec', temp: 5, rain: 48, crowd: 70, price: 95, weather: 'Cold & festive', icon: 'snow-outline' },
    ],
  },
};

function scoreBar(value: number, color: string, invert = false) {
  const pct = invert ? 100 - value : value;
  return { width: `${pct}%` as any, backgroundColor: color };
}

export default function BestTimeToVisitScreen() {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [query, setQuery] = useState('');
  const [data, setData] = useState<typeof DESTINATIONS.bali | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState<MonthData | null>(null);

  const search = async () => {
    const key = query.toLowerCase().trim();
    setLoading(true);
    await new Promise(r => setTimeout(r, 800));
    const found = DESTINATIONS[key];
    if (found) { setData(found); setSelectedMonth(null); }
    else setData(null);
    setLoading(false);
  };

  const bestMonths = data?.months.filter(m => m.rain < 40 && m.crowd < 80) || [];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Best Time to Visit</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.searchCard}>
          <TextInput
            style={styles.searchInput} value={query} onChangeText={setQuery}
            placeholder="Try: bali, tokyo, paris"
            placeholderTextColor={theme.placeholder}
            returnKeyType="search" onSubmitEditing={search}
          />
          <TouchableOpacity style={styles.searchBtn} onPress={search} disabled={loading}>
            {loading ? <ActivityIndicator size="small" color="white" /> : <Ionicons name="search" size={18} color="white" />}
          </TouchableOpacity>
        </View>

        {data ? (
          <>
            <View style={styles.destHeader}>
              <View>
                <Text style={styles.destName}>{data.title}</Text>
                <Text style={styles.destCountry}>{data.country}</Text>
                <Text style={styles.destDesc}>{data.description}</Text>
              </View>
            </View>

            <View style={styles.recRow}>
              <View style={[styles.recCard, { backgroundColor: '#ECFDF5' }]}>
                <Ionicons name="checkmark-circle" size={18} color="#10B981" />
                <View>
                  <Text style={styles.recLabel}>Best Time</Text>
                  <Text style={[styles.recVal, { color: '#10B981' }]}>{data.best}</Text>
                </View>
              </View>
              <View style={[styles.recCard, { backgroundColor: '#FEF2F2' }]}>
                <Ionicons name="close-circle" size={18} color="#EF4444" />
                <View>
                  <Text style={styles.recLabel}>Avoid</Text>
                  <Text style={[styles.recVal, { color: '#EF4444' }]}>{data.avoid}</Text>
                </View>
              </View>
            </View>

            {/* Month strip */}
            <Text style={styles.sectionTitle}>Month by Month</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.monthStrip}>
              {data.months.map(m => {
                const isGood = m.rain < 40 && m.crowd < 80;
                const isSelected = selectedMonth?.month === m.month;
                return (
                  <TouchableOpacity
                    key={m.month} style={[styles.monthCell, isSelected && styles.monthCellActive, isGood && !isSelected && styles.monthCellGood]}
                    onPress={() => setSelectedMonth(isSelected ? null : m)}
                  >
                    <Ionicons name={m.icon as any} size={16} color={isSelected ? 'white' : isGood ? '#10B981' : theme.textSub} />
                    <Text style={[styles.monthShort, isSelected && { color: 'white' }, isGood && !isSelected && { color: '#10B981' }]}>{m.short}</Text>
                    <Text style={[styles.monthTemp, isSelected && { color: 'white' }]}>{m.temp}°</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Detail panel */}
            {selectedMonth && (
              <View style={styles.detailPanel}>
                <Text style={styles.detailMonth}>{selectedMonth.month}</Text>
                <Text style={styles.detailWeather}>{selectedMonth.weather}</Text>
                {[
                  { label: 'Temperature', value: `${selectedMonth.temp}°C`, bar: (selectedMonth.temp / 40) * 100, color: '#F59E0B' },
                  { label: 'Rainfall', value: `${selectedMonth.rain}%`, bar: selectedMonth.rain, color: '#3B82F6', invert: true },
                  { label: 'Crowd Level', value: `${selectedMonth.crowd}%`, bar: selectedMonth.crowd, color: '#EF4444', invert: true },
                  { label: 'Price Index', value: `${selectedMonth.price}%`, bar: selectedMonth.price, color: '#8B5CF6', invert: true },
                ].map(row => (
                  <View key={row.label} style={styles.barRow}>
                    <Text style={styles.barLabel}>{row.label}</Text>
                    <View style={styles.barTrack}>
                      <View style={[styles.barFill, { width: `${row.invert ? 100 - row.bar : row.bar}%` as any, backgroundColor: row.color }]} />
                    </View>
                    <Text style={styles.barVal}>{row.value}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Overview bars */}
            <Text style={styles.sectionTitle}>Annual Overview</Text>
            {data.months.map(m => {
              const isGood = m.rain < 40 && m.crowd < 80;
              return (
                <View key={m.month} style={styles.overviewRow}>
                  <Text style={styles.overviewMonth}>{m.short}</Text>
                  <View style={styles.overviewBars}>
                    <View style={styles.overviewTrack}>
                      <View style={[styles.overviewFill, { width: `${m.temp * 2.5}%` as any, backgroundColor: '#F59E0B' }]} />
                    </View>
                    <View style={styles.overviewTrack}>
                      <View style={[styles.overviewFill, { width: `${m.rain}%` as any, backgroundColor: '#3B82F6' }]} />
                    </View>
                  </View>
                  {isGood && <View style={styles.goodBadge}><Text style={styles.goodText}>✓</Text></View>}
                </View>
              );
            })}
            <View style={styles.legend}>
              <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: '#F59E0B' }]} /><Text style={styles.legendText}>Temperature</Text></View>
              <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: '#3B82F6' }]} /><Text style={styles.legendText}>Rainfall</Text></View>
              <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: '#10B981' }]} /><Text style={styles.legendText}>Recommended</Text></View>
            </View>
          </>
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="calendar-outline" size={56} color="#CBD5E1" />
            <Text style={styles.emptyTitle}>When should you go?</Text>
            <Text style={styles.emptySub}>Search a destination to see month-by-month weather, crowds, and price trends</Text>
            <View style={styles.suggestions}>
              {Object.keys(DESTINATIONS).map(k => (
                <TouchableOpacity key={k} style={styles.suggestChip} onPress={() => { setQuery(k); }}>
                  <Text style={styles.suggestText}>{DESTINATIONS[k].title}</Text>
                </TouchableOpacity>
              ))}
            </View>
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
    searchCard: { flexDirection: 'row', gap: 10, marginBottom: 16 },
    searchInput: {
      flex: 1, backgroundColor: t.card, borderWidth: 1, borderColor: t.border,
      borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: t.text,
    },
    searchBtn: { width: 46, height: 46, borderRadius: 12, backgroundColor: '#0066CC', justifyContent: 'center', alignItems: 'center' },
    destHeader: { marginBottom: 16 },
    destName: { fontSize: 24, fontWeight: '800', color: t.text },
    destCountry: { fontSize: 14, color: t.textSub, marginTop: 2 },
    destDesc: { fontSize: 13, color: t.textSub, marginTop: 6, lineHeight: 19 },
    recRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
    recCard: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, padding: 12 },
    recLabel: { fontSize: 11, color: '#64748B', fontWeight: '600' },
    recVal: { fontSize: 14, fontWeight: '700' },
    sectionTitle: { fontSize: 15, fontWeight: '700', color: t.text, marginBottom: 12 },
    monthStrip: { marginBottom: 16 },
    monthCell: {
      alignItems: 'center', paddingHorizontal: 10, paddingVertical: 10,
      borderRadius: 12, backgroundColor: t.card, borderWidth: 1, borderColor: t.border,
      marginRight: 8, gap: 4, minWidth: 52,
    },
    monthCellActive: { backgroundColor: '#0066CC', borderColor: '#0066CC' },
    monthCellGood: { borderColor: '#10B981', borderWidth: 2 },
    monthShort: { fontSize: 12, fontWeight: '700', color: t.textSub },
    monthTemp: { fontSize: 12, color: t.textMuted },
    detailPanel: { backgroundColor: t.card, borderRadius: 14, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: t.border },
    detailMonth: { fontSize: 17, fontWeight: '700', color: t.text, marginBottom: 2 },
    detailWeather: { fontSize: 13, color: t.textSub, marginBottom: 14 },
    barRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
    barLabel: { width: 90, fontSize: 12, color: t.textSub },
    barTrack: { flex: 1, height: 6, backgroundColor: t.border, borderRadius: 3 },
    barFill: { height: 6, borderRadius: 3 },
    barVal: { width: 40, fontSize: 12, fontWeight: '600', color: t.text, textAlign: 'right' },
    overviewRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
    overviewMonth: { width: 28, fontSize: 12, fontWeight: '600', color: t.textSub },
    overviewBars: { flex: 1, gap: 3 },
    overviewTrack: { height: 4, backgroundColor: t.border, borderRadius: 2 },
    overviewFill: { height: 4, borderRadius: 2 },
    goodBadge: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#ECFDF5', justifyContent: 'center', alignItems: 'center' },
    goodText: { fontSize: 11, color: '#10B981', fontWeight: '700' },
    legend: { flexDirection: 'row', gap: 16, marginTop: 10, marginBottom: 20 },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    legendDot: { width: 10, height: 10, borderRadius: 5 },
    legendText: { fontSize: 12, color: t.textSub },
    emptyState: { alignItems: 'center', paddingTop: 40 },
    emptyTitle: { fontSize: 18, fontWeight: '700', color: t.text, marginTop: 16, marginBottom: 8 },
    emptySub: { fontSize: 13, color: t.textSub, textAlign: 'center', maxWidth: 260, lineHeight: 20 },
    suggestions: { flexDirection: 'row', gap: 8, marginTop: 20 },
    suggestChip: { backgroundColor: t.card, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, borderWidth: 1, borderColor: t.border },
    suggestText: { fontSize: 13, fontWeight: '600', color: '#0066CC' },
  });
}
