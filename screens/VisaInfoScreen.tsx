import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../lib/api';

const COUNTRIES = [
  'Afghanistan','Albania','Algeria','Argentina','Australia','Austria','Bangladesh','Belgium','Brazil','Canada',
  'Chile','China','Colombia','Croatia','Czech Republic','Denmark','Egypt','Ethiopia','Finland','France',
  'Germany','Ghana','Greece','Hungary','India','Indonesia','Iran','Iraq','Ireland','Israel',
  'Italy','Japan','Jordan','Kenya','Malaysia','Mexico','Morocco','Netherlands','New Zealand','Nigeria',
  'Norway','Pakistan','Philippines','Poland','Portugal','Romania','Russia','Saudi Arabia','Singapore','South Africa',
  'South Korea','Spain','Sweden','Switzerland','Thailand','Turkey','UAE','Ukraine','United Kingdom','United States','Vietnam'
];

export default function VisaInfoScreen({ navigation }: any) {
  const [from, setFrom] = useState('Nigeria');
  const [to, setTo] = useState('France');
  const [visaInfo, setVisaInfo] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [selectMode, setSelectMode] = useState<'from' | 'to' | null>(null);

  const search = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/api/utility/visa?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
      setVisaInfo(res.data?.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  if (selectMode) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => setSelectMode(null)}><Ionicons name="chevron-back" size={22} color="#0066CC" /></TouchableOpacity>
          <Text style={styles.headerTitle}>{selectMode === 'from' ? 'Your Nationality' : 'Destination'}</Text>
          <View style={{ width: 32 }} />
        </View>
        <ScrollView>
          {COUNTRIES.map(c => (
            <TouchableOpacity key={c} style={[styles.countryRow, (selectMode === 'from' ? from : to) === c && styles.countryRowActive]}
              onPress={() => { selectMode === 'from' ? setFrom(c) : setTo(c); setSelectMode(null); }}>
              <Text style={styles.countryName}>{c}</Text>
              {(selectMode === 'from' ? from : to) === c && <Ionicons name="checkmark-circle" size={20} color="#0066CC" />}
            </TouchableOpacity>
          ))}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="chevron-back" size={22} color="#0066CC" /></TouchableOpacity>
        <Text style={styles.headerTitle}>Visa Requirements</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.searchCard}>
          <TouchableOpacity style={styles.countryPicker} onPress={() => setSelectMode('from')}>
            <Text style={styles.pickerLabel}>YOUR PASSPORT</Text>
            <View style={styles.pickerRow}>
              <Ionicons name="person-outline" size={18} color="#0066CC" />
              <Text style={styles.pickerValue}>{from}</Text>
              <Ionicons name="chevron-down" size={16} color="#94A3B8" style={{ marginLeft: 'auto' }} />
            </View>
          </TouchableOpacity>

          <View style={styles.arrowRow}>
            <View style={styles.arrowLine} />
            <Ionicons name="arrow-down" size={20} color="#0066CC" />
            <View style={styles.arrowLine} />
          </View>

          <TouchableOpacity style={styles.countryPicker} onPress={() => setSelectMode('to')}>
            <Text style={styles.pickerLabel}>DESTINATION</Text>
            <View style={styles.pickerRow}>
              <Ionicons name="location-outline" size={18} color="#EF4444" />
              <Text style={styles.pickerValue}>{to}</Text>
              <Ionicons name="chevron-down" size={16} color="#94A3B8" style={{ marginLeft: 'auto' }} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.checkBtn} onPress={search} disabled={loading}>
            {loading ? <ActivityIndicator color="white" /> : (
              <>
                <Ionicons name="search-outline" size={18} color="white" />
                <Text style={styles.checkBtnText}>Check Requirements</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {visaInfo && (
          <View style={styles.resultCard}>
            {/* Status banner */}
            <View style={[styles.statusBanner, !visaInfo.visa_required ? styles.greenBanner : styles.orangeBanner]}>
              <Ionicons name={!visaInfo.visa_required ? 'checkmark-circle' : 'alert-circle'} size={24} color="white" />
              <View style={{ flex: 1 }}>
                <Text style={styles.statusTitle}>{visaInfo.visa_type}</Text>
                <Text style={styles.statusSub}>{from} → {to}</Text>
              </View>
            </View>

            {/* Key facts */}
            <View style={styles.factsGrid}>
              {[
                { icon: 'calendar-outline', label: 'Max Stay', value: `${visaInfo.max_stay_days} days`, color: '#3B82F6' },
                { icon: 'time-outline', label: 'Processing', value: visaInfo.processing_days === 0 ? 'Instant' : `${visaInfo.processing_days} days`, color: '#10B981' },
                { icon: 'cash-outline', label: 'Visa Fee', value: visaInfo.fee_usd === 0 ? 'Free' : `$${visaInfo.fee_usd}`, color: '#F59E0B' },
              ].map(fact => (
                <View key={fact.label} style={styles.factCard}>
                  <View style={[styles.factIcon, { backgroundColor: fact.color + '20' }]}>
                    <Ionicons name={fact.icon as any} size={18} color={fact.color} />
                  </View>
                  <Text style={styles.factValue}>{fact.value}</Text>
                  <Text style={styles.factLabel}>{fact.label}</Text>
                </View>
              ))}
            </View>

            {/* Requirements */}
            <View style={styles.reqSection}>
              <Text style={styles.reqTitle}>Requirements</Text>
              {visaInfo.requirements?.map((req: string, i: number) => (
                <View key={i} style={styles.reqRow}>
                  <Ionicons name="checkmark-circle-outline" size={16} color="#10B981" />
                  <Text style={styles.reqText}>{req}</Text>
                </View>
              ))}
            </View>

            {/* Notes */}
            {visaInfo.notes && (
              <View style={styles.notesBox}>
                <Ionicons name="information-circle-outline" size={16} color="#3B82F6" />
                <Text style={styles.notesText}>{visaInfo.notes}</Text>
              </View>
            )}

            {/* Embassy link */}
            <TouchableOpacity style={styles.embassyBtn} onPress={() => Linking.openURL(visaInfo.embassy_url)}>
              <Ionicons name="globe-outline" size={16} color="#0066CC" />
              <Text style={styles.embassyBtnText}>Check Official Embassy Website</Text>
              <Ionicons name="open-outline" size={14} color="#0066CC" />
            </TouchableOpacity>

            <Text style={styles.disclaimer}>Always verify entry requirements with official embassy or consulate before travel. Requirements can change.</Text>
          </View>
        )}

        {!visaInfo && !loading && (
          <View style={styles.promo}>
            <Ionicons name="document-text-outline" size={52} color="#CBD5E1" />
            <Text style={styles.promoTitle}>Visa Requirements</Text>
            <Text style={styles.promoSub}>Select your passport nationality and destination to check visa requirements, processing time and fees</Text>
          </View>
        )}
        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#1E293B' },
  searchCard: { backgroundColor: 'white', margin: 16, borderRadius: 20, padding: 20, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  countryPicker: { backgroundColor: '#F8FAFC', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: '#E2E8F0' },
  pickerLabel: { fontSize: 10, fontWeight: '700', color: '#94A3B8', letterSpacing: 1, marginBottom: 8 },
  pickerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pickerValue: { fontSize: 18, fontWeight: '600', color: '#1E293B', flex: 1 },
  arrowRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginVertical: 8 },
  arrowLine: { flex: 1, height: 1, backgroundColor: '#E2E8F0' },
  checkBtn: { backgroundColor: '#0066CC', borderRadius: 14, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 16 },
  checkBtnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  resultCard: { backgroundColor: 'white', marginHorizontal: 16, borderRadius: 20, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 3, marginBottom: 16 },
  statusBanner: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 20 },
  greenBanner: { backgroundColor: '#10B981' },
  orangeBanner: { backgroundColor: '#F59E0B' },
  statusTitle: { fontSize: 16, fontWeight: 'bold', color: 'white' },
  statusSub: { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  factsGrid: { flexDirection: 'row', padding: 16, gap: 12 },
  factCard: { flex: 1, alignItems: 'center', gap: 6 },
  factIcon: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  factValue: { fontSize: 15, fontWeight: 'bold', color: '#1E293B' },
  factLabel: { fontSize: 11, color: '#64748B' },
  reqSection: { padding: 16, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  reqTitle: { fontSize: 15, fontWeight: 'bold', color: '#1E293B', marginBottom: 12 },
  reqRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 10 },
  reqText: { flex: 1, fontSize: 14, color: '#475569', lineHeight: 20 },
  notesBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: '#EFF6FF', marginHorizontal: 16, borderRadius: 12, padding: 14, marginBottom: 12 },
  notesText: { flex: 1, fontSize: 13, color: '#1E40AF', lineHeight: 18 },
  embassyBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16, marginBottom: 12, backgroundColor: '#F8FAFC', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#E2E8F0' },
  embassyBtnText: { flex: 1, fontSize: 14, color: '#0066CC', fontWeight: '600' },
  disclaimer: { fontSize: 12, color: '#94A3B8', padding: 16, lineHeight: 18 },
  promo: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 40, gap: 12 },
  promoTitle: { fontSize: 20, fontWeight: 'bold', color: '#94A3B8' },
  promoSub: { fontSize: 14, color: '#CBD5E1', textAlign: 'center', lineHeight: 20 },
  countryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F8FAFC' },
  countryRowActive: { backgroundColor: '#EFF6FF' },
  countryName: { fontSize: 15, color: '#1E293B' },
});
