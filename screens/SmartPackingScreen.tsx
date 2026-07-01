import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../lib/api';
import AnimatedProgressBar from '../components/AnimatedProgressBar';

const TRIP_TYPES = ['vacation', 'beach', 'business', 'adventure', 'city', 'hiking', 'skiing', 'cruise'];

export default function SmartPackingScreen({ route, navigation }: any) {
  const { tripId, tripName, destination: prefillDest, duration: prefillDur, tripType: prefillType } = route.params || {};
  const [destination, setDestination] = useState(prefillDest || '');
  const [duration, setDuration] = useState(String(prefillDur || '7'));
  const [tripType, setTripType] = useState(prefillType || 'vacation');
  const [categories, setCategories] = useState<any[]>([]);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(false);
  const [generated, setGenerated] = useState(false);
  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>({});

  const generate = async () => {
    if (!destination.trim()) { Alert.alert('Please enter a destination'); return; }
    setLoading(true);
    try {
      const res = await api.post('/api/ai/packing-list', { destination, duration: parseInt(duration), trip_type: tripType });
      const cats = res.data?.data?.categories || [];
      setCategories(cats);
      const expanded: Record<string, boolean> = {};
      cats.forEach((c: any) => { expanded[c.name] = true; });
      setExpandedCats(expanded);
      setGenerated(true);
    } catch (e) { console.error(e); Alert.alert('Error', 'Could not generate packing list'); }
    finally { setLoading(false); }
  };

  const toggleItem = (catName: string, item: string) => {
    const key = `${catName}:${item}`;
    setChecked(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const totalItems = categories.reduce((n, c) => n + c.items.length, 0);
  const packedItems = Object.values(checked).filter(Boolean).length;

  const shareList = () => {
    const lines = [`Packing list for ${destination} (${duration} nights - ${tripType})`, ''];
    categories.forEach(cat => {
      lines.push(`## ${cat.name}`);
      cat.items.forEach((item: string) => {
        const key = `${cat.name}:${item}`;
        lines.push(`${checked[key] ? '[x]' : '[ ]'} ${item}`);
      });
      lines.push('');
    });
    const text = lines.join('\n');
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => Alert.alert('Copied!', 'Packing list copied to clipboard'));
    } else {
      Alert.alert('Packing List', 'Copy this list:\n\n' + text.slice(0, 500) + (text.length > 500 ? '...' : ''));
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="chevron-back" size={22} color="#0066CC" /></TouchableOpacity>
        <Text style={styles.headerTitle}>{tripName ? `Pack for ${tripName}` : 'Smart Packing'}</Text>
        {generated
          ? <TouchableOpacity onPress={shareList}><Ionicons name="share-outline" size={22} color="#0066CC" /></TouchableOpacity>
          : <View style={{ width: 32 }} />
        }
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Form */}
        {!generated && (
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>AI Packing List Generator</Text>
            <Text style={styles.formSub}>Get a personalized packing list based on your destination, duration and trip type</Text>

            <Text style={styles.fieldLabel}>Destination</Text>
            <TextInput style={styles.input} value={destination} onChangeText={setDestination} placeholder="e.g. Tokyo, Japan" placeholderTextColor="#9CA3AF" />

            <Text style={styles.fieldLabel}>Duration (nights)</Text>
            <TextInput style={styles.input} value={duration} onChangeText={setDuration} keyboardType="number-pad" placeholder="7" placeholderTextColor="#9CA3AF" />

            <Text style={styles.fieldLabel}>Trip Type</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
              {TRIP_TYPES.map(t => (
                <TouchableOpacity key={t} style={[styles.typeChip, tripType === t && styles.typeChipActive]} onPress={() => setTripType(t)}>
                  <Text style={[styles.typeChipText, tripType === t && styles.typeChipTextActive]}>{t.charAt(0).toUpperCase() + t.slice(1)}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TouchableOpacity style={styles.generateBtn} onPress={generate} disabled={loading}>
              {loading ? <ActivityIndicator color="white" /> : (
                <><Ionicons name="sparkles-outline" size={18} color="white" /><Text style={styles.generateBtnText}>Generate Packing List</Text></>
              )}
            </TouchableOpacity>
          </View>
        )}

        {loading && !generated && <View style={styles.loader}><ActivityIndicator size="large" color="#0066CC" /></View>}

        {generated && categories.length > 0 && (
          <>
            {/* Progress */}
            <View style={styles.progressCard}>
              <View style={styles.progressTop}>
                <Text style={styles.progressTitle}>{destination} · {duration} nights</Text>
                <TouchableOpacity onPress={() => { setGenerated(false); setChecked({}); }}>
                  <Text style={styles.resetText}>Regenerate</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.progressCount}>{packedItems} / {totalItems} items packed</Text>
              <AnimatedProgressBar
                progress={totalItems > 0 ? (packedItems / totalItems) * 100 : 0}
                color="#86EFAC"
                trackColor="rgba(255,255,255,0.3)"
                height={8}
              />
              {packedItems === totalItems && totalItems > 0 && (
                <Text style={styles.allPacked}>All packed! You're ready to go!</Text>
              )}
            </View>

            {/* Categories */}
            {categories.map((cat: any) => {
              const isExpanded = expandedCats[cat.name] !== false;
              const catPacked = cat.items.filter((item: string) => checked[`${cat.name}:${item}`]).length;
              return (
                <View key={cat.name} style={styles.catCard}>
                  <TouchableOpacity style={styles.catHeader} onPress={() => setExpandedCats(prev => ({ ...prev, [cat.name]: !isExpanded }))}>
                    <View style={[styles.catIconBg, { backgroundColor: (cat.color || '#3B82F6') + '20' }]}>
                      <Ionicons name={(cat.icon || 'cube-outline') as any} size={18} color={cat.color || '#3B82F6'} />
                    </View>
                    <Text style={styles.catName}>{cat.name}</Text>
                    <Text style={styles.catCount}>{catPacked}/{cat.items.length}</Text>
                    <Ionicons name={isExpanded ? 'chevron-up' : 'chevron-down'} size={16} color="#94A3B8" />
                  </TouchableOpacity>
                  {isExpanded && cat.items.map((item: string) => {
                    const key = `${cat.name}:${item}`;
                    const done = !!checked[key];
                    return (
                      <TouchableOpacity key={item} style={styles.itemRow} onPress={() => toggleItem(cat.name, item)}>
                        <View style={[styles.checkbox, done && { backgroundColor: cat.color || '#3B82F6', borderColor: cat.color || '#3B82F6' }]}>
                          {done && <Ionicons name="checkmark" size={12} color="white" />}
                        </View>
                        <Text style={[styles.itemText, done && styles.itemTextDone]}>{item}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              );
            })}
          </>
        )}
        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  headerTitle: { fontSize: 17, fontWeight: 'bold', color: '#1E293B' },
  formCard: { backgroundColor: 'white', margin: 16, borderRadius: 20, padding: 20, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  formTitle: { fontSize: 18, fontWeight: 'bold', color: '#1E293B', marginBottom: 6 },
  formSub: { fontSize: 13, color: '#64748B', lineHeight: 18, marginBottom: 20 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#475569', marginBottom: 8 },
  input: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, padding: 12, fontSize: 15, color: '#1E293B', marginBottom: 16 },
  typeChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: '#E2E8F0' },
  typeChipActive: { backgroundColor: '#0066CC', borderColor: '#0066CC' },
  typeChipText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  typeChipTextActive: { color: 'white' },
  generateBtn: { backgroundColor: '#0066CC', borderRadius: 14, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  generateBtnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  loader: { paddingTop: 60, alignItems: 'center' },
  progressCard: { backgroundColor: '#0066CC', marginHorizontal: 16, marginTop: 16, borderRadius: 16, padding: 20, marginBottom: 12 },
  progressTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  progressTitle: { fontSize: 15, fontWeight: '600', color: 'white' },
  resetText: { fontSize: 13, color: 'rgba(255,255,255,0.7)' },
  progressCount: { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginBottom: 10 },
  progressBar: { height: 8, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#86EFAC', borderRadius: 4 },
  allPacked: { fontSize: 14, color: 'white', fontWeight: '600', marginTop: 10, textAlign: 'center' },
  catCard: { backgroundColor: 'white', marginHorizontal: 16, marginBottom: 10, borderRadius: 14, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  catHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 },
  catIconBg: { width: 34, height: 34, borderRadius: 17, justifyContent: 'center', alignItems: 'center' },
  catName: { flex: 1, fontSize: 14, fontWeight: '700', color: '#1E293B' },
  catCount: { fontSize: 12, color: '#94A3B8', marginRight: 4 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 11, borderTopWidth: 1, borderTopColor: '#F8FAFC' },
  checkbox: { width: 20, height: 20, borderRadius: 6, borderWidth: 2, borderColor: '#CBD5E1', justifyContent: 'center', alignItems: 'center' },
  itemText: { flex: 1, fontSize: 14, color: '#374151' },
  itemTextDone: { color: '#94A3B8', textDecorationLine: 'line-through' },
});
