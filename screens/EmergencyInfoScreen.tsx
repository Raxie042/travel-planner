import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking, Alert, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const EMERGENCY_DB: Record<string, any> = {
  'united states': { police: '911', ambulance: '911', fire: '911', tourist_police: '1-888-407-4747', country: 'United States' },
  'france': { police: '17', ambulance: '15', fire: '18', tourist_police: '3117', country: 'France' },
  'united kingdom': { police: '999', ambulance: '999', fire: '999', tourist_police: '101', country: 'United Kingdom' },
  'germany': { police: '110', ambulance: '112', fire: '112', tourist_police: '110', country: 'Germany' },
  'japan': { police: '110', ambulance: '119', fire: '119', tourist_police: '+81-3-3501-0110', country: 'Japan' },
  'australia': { police: '000', ambulance: '000', fire: '000', tourist_police: '131 444', country: 'Australia' },
  'italy': { police: '113', ambulance: '118', fire: '115', tourist_police: '06-4686', country: 'Italy' },
  'spain': { police: '091', ambulance: '112', fire: '080', tourist_police: '902-102-112', country: 'Spain' },
  'thailand': { police: '191', ambulance: '1669', fire: '199', tourist_police: '1155', country: 'Thailand' },
  'dubai': { police: '999', ambulance: '998', fire: '997', tourist_police: '800-4438', country: 'UAE / Dubai' },
  'nigeria': { police: '112', ambulance: '112', fire: '112', tourist_police: '0800-235-6264', country: 'Nigeria' },
  'india': { police: '100', ambulance: '108', fire: '101', tourist_police: '1363', country: 'India' },
  'brazil': { police: '190', ambulance: '192', fire: '193', tourist_police: '0800-023-5678', country: 'Brazil' },
  'canada': { police: '911', ambulance: '911', fire: '911', tourist_police: '1-800-668-6868', country: 'Canada' },
  'china': { police: '110', ambulance: '120', fire: '119', tourist_police: '12301', country: 'China' },
  'south africa': { police: '10111', ambulance: '10177', fire: '10177', tourist_police: '083-123-2345', country: 'South Africa' },
};

const SAFETY_TIPS = [
  { icon: 'copy-outline', text: 'Keep digital copies of passport, visa, and insurance in cloud storage' },
  { icon: 'location-outline', text: 'Share your itinerary with someone you trust before traveling' },
  { icon: 'card-outline', text: 'Keep emergency cash ($100-200) separate from your wallet' },
  { icon: 'medical-outline', text: 'Carry travel insurance with 24/7 emergency assistance' },
  { icon: 'phone-portrait-outline', text: 'Save local emergency numbers as phone contacts' },
  { icon: 'map-outline', text: 'Download offline maps before traveling to remote areas' },
  { icon: 'shield-outline', text: 'Register with your country\'s embassy when traveling abroad' },
];

export default function EmergencyInfoScreen({ navigation }: any) {
  const [search, setSearch] = useState('');
  const [emergency, setEmergency] = useState<any>(null);
  const [insuranceNumber, setInsuranceNumber] = useState('');
  const [editingInsurance, setEditingInsurance] = useState(false);

  const findCountry = (query: string) => {
    const lower = query.toLowerCase().trim();
    const match = Object.entries(EMERGENCY_DB).find(([key]) => key.includes(lower) || lower.includes(key));
    if (match) setEmergency(match[1]);
    else setEmergency({ police: '112', ambulance: '112', fire: '112', tourist_police: '112', country: query + ' (International: 112)' });
  };

  const call = (number: string) => {
    Alert.alert('Call', `Call ${number}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Call', onPress: () => Linking.openURL(`tel:${number.replace(/\s/g, '')}`) },
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="chevron-back" size={22} color="white" /></TouchableOpacity>
        <Text style={styles.headerTitle}>Emergency Info</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* International SOS */}
        <View style={styles.sosCard}>
          <Text style={styles.sosTitle}>International Emergency</Text>
          <Text style={styles.sosNumber}>112</Text>
          <Text style={styles.sosSub}>Works in most countries worldwide</Text>
          <TouchableOpacity style={styles.callBtn} onPress={() => call('112')}>
            <Ionicons name="call" size={20} color="white" />
            <Text style={styles.callBtnText}>Call 112 Now</Text>
          </TouchableOpacity>
        </View>

        {/* Country lookup */}
        <View style={styles.lookupCard}>
          <Text style={styles.lookupTitle}>Find Emergency Numbers</Text>
          <View style={styles.searchRow}>
            <TextInput style={styles.searchInput} value={search} onChangeText={setSearch}
              placeholder="Enter country (e.g. Japan, France)" placeholderTextColor="#9CA3AF"
              returnKeyType="search" onSubmitEditing={() => findCountry(search)} />
            <TouchableOpacity style={styles.searchBtn} onPress={() => findCountry(search)}>
              <Ionicons name="search" size={18} color="white" />
            </TouchableOpacity>
          </View>
        </View>

        {emergency && (
          <View style={styles.emergencyCard}>
            <Text style={styles.countryName}>{emergency.country}</Text>
            {[
              { icon: 'shield-checkmark', label: 'Police', number: emergency.police, color: '#3B82F6' },
              { icon: 'medical', label: 'Ambulance', number: emergency.ambulance, color: '#EF4444' },
              { icon: 'flame', label: 'Fire Brigade', number: emergency.fire, color: '#F59E0B' },
              { icon: 'person-circle', label: 'Tourist Police', number: emergency.tourist_police, color: '#10B981' },
            ].map(svc => (
              <TouchableOpacity key={svc.label} style={styles.serviceRow} onPress={() => call(svc.number)}>
                <View style={[styles.serviceIcon, { backgroundColor: svc.color + '20' }]}>
                  <Ionicons name={svc.icon as any} size={20} color={svc.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.serviceLabel}>{svc.label}</Text>
                  <Text style={styles.serviceNumber}>{svc.number}</Text>
                </View>
                <View style={[styles.callBadge, { backgroundColor: svc.color }]}>
                  <Ionicons name="call-outline" size={14} color="white" />
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Travel Insurance */}
        <View style={styles.insuranceCard}>
          <View style={styles.insuranceHeader}>
            <Ionicons name="shield-checkmark-outline" size={20} color="#10B981" />
            <Text style={styles.insuranceTitle}>Travel Insurance Hotline</Text>
            <TouchableOpacity onPress={() => setEditingInsurance(!editingInsurance)}>
              <Ionicons name={editingInsurance ? 'checkmark-circle' : 'create-outline'} size={20} color="#0066CC" />
            </TouchableOpacity>
          </View>
          {editingInsurance ? (
            <TextInput
              style={styles.insuranceInput}
              value={insuranceNumber}
              onChangeText={setInsuranceNumber}
              placeholder="Enter your insurer's 24/7 hotline"
              placeholderTextColor="#9CA3AF"
              keyboardType="phone-pad"
              onSubmitEditing={() => setEditingInsurance(false)}
            />
          ) : insuranceNumber ? (
            <TouchableOpacity style={styles.insuranceCallRow} onPress={() => call(insuranceNumber)}>
              <Text style={styles.insuranceNumber}>{insuranceNumber}</Text>
              <View style={styles.callBadge}>
                <Ionicons name="call-outline" size={14} color="white" />
              </View>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.insuranceEmpty} onPress={() => setEditingInsurance(true)}>
              <Text style={styles.insuranceEmptyText}>+ Add your insurer's emergency number</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Nearby Hospital */}
        {emergency && (
          <TouchableOpacity
            style={styles.hospitalBtn}
            onPress={() => Linking.openURL(`https://maps.google.com/?q=hospital+near+me`)}
          >
            <Ionicons name="medical" size={20} color="#EF4444" />
            <Text style={styles.hospitalBtnText}>Find Nearest Hospital</Text>
            <Ionicons name="open-outline" size={16} color="#EF4444" />
          </TouchableOpacity>
        )}

        {/* Preset quick countries */}
        <View style={styles.quickCard}>
          <Text style={styles.quickTitle}>Popular Destinations</Text>
          <View style={styles.quickGrid}>
            {['France', 'Japan', 'Thailand', 'USA', 'UK', 'UAE', 'Australia', 'India'].map(c => (
              <TouchableOpacity key={c} style={styles.quickChip} onPress={() => { setSearch(c); findCountry(c); }}>
                <Text style={styles.quickChipText}>{c}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Safety tips */}
        <View style={styles.tipsCard}>
          <Text style={styles.tipsTitle}>Travel Safety Tips</Text>
          {SAFETY_TIPS.map((tip, i) => (
            <View key={i} style={styles.tipRow}>
              <View style={styles.tipIconBg}>
                <Ionicons name={tip.icon as any} size={16} color="#0066CC" />
              </View>
              <Text style={styles.tipText}>{tip.text}</Text>
            </View>
          ))}
        </View>

        {/* Embassy link */}
        <TouchableOpacity style={styles.embassyBtn} onPress={() => Linking.openURL('https://travel.state.gov/content/travel/en/international-travel.html')}>
          <Ionicons name="globe-outline" size={18} color="#0066CC" />
          <Text style={styles.embassyText}>US State Dept Travel Advisories</Text>
          <Ionicons name="open-outline" size={14} color="#0066CC" />
        </TouchableOpacity>

        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, backgroundColor: '#DC2626' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: 'white' },
  sosCard: { backgroundColor: '#DC2626', marginHorizontal: 16, marginTop: 16, borderRadius: 20, padding: 24, alignItems: 'center' },
  sosTitle: { fontSize: 14, color: 'rgba(255,255,255,0.8)', fontWeight: '600', marginBottom: 8 },
  sosNumber: { fontSize: 64, fontWeight: 'bold', color: 'white', letterSpacing: 4 },
  sosSub: { fontSize: 13, color: 'rgba(255,255,255,0.7)', marginBottom: 16 },
  callBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 25, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.4)' },
  callBtnText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  lookupCard: { backgroundColor: 'white', marginHorizontal: 16, marginTop: 12, borderRadius: 16, padding: 18, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  lookupTitle: { fontSize: 15, fontWeight: 'bold', color: '#1E293B', marginBottom: 12 },
  searchRow: { flexDirection: 'row', gap: 10 },
  searchInput: { flex: 1, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14, color: '#1E293B' },
  searchBtn: { backgroundColor: '#0066CC', borderRadius: 10, paddingHorizontal: 14, justifyContent: 'center' },
  emergencyCard: { backgroundColor: 'white', marginHorizontal: 16, marginTop: 12, borderRadius: 16, padding: 18, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  countryName: { fontSize: 17, fontWeight: 'bold', color: '#1E293B', marginBottom: 14 },
  serviceRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F8FAFC' },
  serviceIcon: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  serviceLabel: { fontSize: 14, fontWeight: '600', color: '#1E293B' },
  serviceNumber: { fontSize: 20, fontWeight: 'bold', color: '#0066CC', marginTop: 2 },
  callBadge: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  quickCard: { backgroundColor: 'white', marginHorizontal: 16, marginTop: 12, borderRadius: 16, padding: 18 },
  quickTitle: { fontSize: 15, fontWeight: 'bold', color: '#1E293B', marginBottom: 12 },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quickChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F1F5F9' },
  quickChipText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  tipsCard: { backgroundColor: 'white', marginHorizontal: 16, marginTop: 12, borderRadius: 16, padding: 18 },
  tipsTitle: { fontSize: 15, fontWeight: 'bold', color: '#1E293B', marginBottom: 14 },
  tipRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 12 },
  tipIconBg: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#EFF6FF', justifyContent: 'center', alignItems: 'center', flexShrink: 0 },
  tipText: { flex: 1, fontSize: 13, color: '#475569', lineHeight: 18 },
  embassyBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'white', marginHorizontal: 16, marginTop: 12, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#E2E8F0' },
  embassyText: { flex: 1, fontSize: 14, color: '#0066CC', fontWeight: '600' },
  insuranceCard: { backgroundColor: 'white', marginHorizontal: 16, marginTop: 12, borderRadius: 16, padding: 18, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  insuranceHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  insuranceTitle: { flex: 1, fontSize: 15, fontWeight: 'bold', color: '#1E293B' },
  insuranceInput: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 11, fontSize: 15, color: '#1E293B' },
  insuranceCallRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  insuranceNumber: { fontSize: 22, fontWeight: 'bold', color: '#10B981' },
  insuranceEmpty: { backgroundColor: '#F0FDF4', borderRadius: 10, padding: 12, borderWidth: 1, borderColor: '#BBF7D0', borderStyle: 'dashed' },
  insuranceEmptyText: { fontSize: 14, color: '#16A34A', textAlign: 'center', fontWeight: '500' },
  hospitalBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FEF2F2', marginHorizontal: 16, marginTop: 12, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#FECACA' },
  hospitalBtnText: { flex: 1, fontSize: 14, color: '#EF4444', fontWeight: '700' },
});
