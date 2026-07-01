import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../lib/api';
import AnimatedProgressBar from '../components/AnimatedProgressBar';

const DEFAULT_ITEMS = [
  { category: 'Documents', items: ['Valid passport', 'Visa (if required)', 'Travel insurance', 'Flight tickets', 'Hotel confirmation', 'Emergency contacts'] },
  { category: 'Health', items: ['Prescription medicines', 'Travel vaccinations', 'First aid kit', 'Travel clinic consultation'] },
  { category: 'Money', items: ['Notify bank of travel', 'Local currency', 'Backup credit card', 'Budget planned'] },
  { category: 'Tech', items: ['Phone charger + adapter', 'Power bank', 'Download offline maps', 'Travel apps installed'] },
  { category: 'Luggage', items: ['Bag packed & weighed', 'Padlocks on bags', 'Valuables in carry-on', 'Liquids in clear bag'] },
  { category: 'Home', items: ['House secured', 'Pets arranged', 'Mail held', 'Plants watered'] },
];

const CAT_COLORS: Record<string, string> = {
  Documents: '#3B82F6', Health: '#10B981', Money: '#F59E0B',
  Tech: '#8B5CF6', Luggage: '#EF4444', Home: '#EC4899', general: '#6B7280',
};

export default function TripChecklistScreen({ route, navigation }: any) {
  const { tripId, tripName, destination } = route.params || {};
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newItem, setNewItem] = useState('');
  const [newCategory, setNewCategory] = useState('general');
  const [adding, setAdding] = useState(false);
  const [showAdd, setShowAdd] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get(`/api/trips/${tripId}/checklist`);
      const loaded = res.data?.data?.items || [];
      if (loaded.length === 0) {
        // Seed with defaults
        const defaults = DEFAULT_ITEMS.flatMap(cat => cat.items.map(item => ({ item, category: cat.category })));
        const bulkRes = await api.post(`/api/trips/${tripId}/checklist/bulk`, { items: defaults });
        setItems(bulkRes.data?.data?.items || []);
      } else {
        setItems(loaded);
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [tripId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const toggle = async (item: any) => {
    const updated = items.map(i => i.id === item.id ? { ...i, is_done: !i.is_done } : i);
    setItems(updated);
    await api.patch(`/api/trips/${tripId}/checklist/${item.id}`, { is_done: !item.is_done }).catch(() => {});
  };

  const addItem = async () => {
    if (!newItem.trim()) return;
    setAdding(true);
    try {
      const res = await api.post(`/api/trips/${tripId}/checklist`, { item: newItem.trim(), category: newCategory });
      if (res.data?.data?.item) setItems(prev => [...prev, res.data.data.item]);
      setNewItem(''); setShowAdd(false);
    } catch { Alert.alert('Error', 'Could not add item'); }
    finally { setAdding(false); }
  };

  const removeItem = (id: string) => {
    Alert.alert('Remove', 'Remove this item?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => {
        await api.delete(`/api/trips/${tripId}/checklist/${id}`).catch(() => {});
        setItems(prev => prev.filter(i => i.id !== id));
      }},
    ]);
  };

  const grouped = items.reduce((acc: any, item: any) => {
    const cat = item.category || 'general';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(item);
    return acc;
  }, {});

  const total = items.length;
  const done = items.filter(i => i.is_done).length;
  const pct = total > 0 ? (done / total) * 100 : 0;

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#0066CC" /></View>;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="chevron-back" size={22} color="#0066CC" /></TouchableOpacity>
        <Text style={styles.headerTitle}>Pre-trip Checklist</Text>
        <TouchableOpacity onPress={() => setShowAdd(!showAdd)}>
          <Ionicons name={showAdd ? 'close' : 'add'} size={24} color="#0066CC" />
        </TouchableOpacity>
      </View>

      {/* Progress */}
      <View style={styles.progressBar}>
        <View style={styles.progressTop}>
          <Text style={styles.progressTitle}>{tripName || destination || 'Your Trip'}</Text>
          <Text style={styles.progressCount}>{done}/{total} done</Text>
        </View>
        <AnimatedProgressBar
          progress={pct}
          color={pct === 100 ? '#10B981' : '#0066CC'}
          trackColor="#F1F5F9"
          height={8}
          style={{ marginBottom: 4 }}
        />
        {pct === 100 && <Text style={styles.allDone}>All done — you're ready to go!</Text>}
      </View>

      {/* Add item */}
      {showAdd && (
        <View style={styles.addRow}>
          <TextInput style={styles.addInput} value={newItem} onChangeText={setNewItem} placeholder="Add custom item..." placeholderTextColor="#9CA3AF" />
          <TouchableOpacity style={styles.addBtn} onPress={addItem} disabled={adding}>
            {adding ? <ActivityIndicator size="small" color="white" /> : <Ionicons name="add" size={20} color="white" />}
          </TouchableOpacity>
        </View>
      )}

      <ScrollView showsVerticalScrollIndicator={false}>
        {Object.entries(grouped).map(([cat, catItems]: [string, any]) => {
          const color = CAT_COLORS[cat] || '#6B7280';
          const catDone = catItems.filter((i: any) => i.is_done).length;
          return (
            <View key={cat} style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={[styles.sectionDot, { backgroundColor: color }]} />
                <Text style={styles.sectionTitle}>{cat}</Text>
                <Text style={styles.sectionCount}>{catDone}/{catItems.length}</Text>
              </View>
              {catItems.map((item: any) => (
                <View key={item.id} style={styles.itemRow}>
                  <TouchableOpacity style={[styles.checkbox, item.is_done && { backgroundColor: color, borderColor: color }]} onPress={() => toggle(item)}>
                    {item.is_done && <Ionicons name="checkmark" size={13} color="white" />}
                  </TouchableOpacity>
                  <Text style={[styles.itemText, item.is_done && styles.itemDone]}>{item.item}</Text>
                  <TouchableOpacity onPress={() => removeItem(item.id)} style={styles.removeBtn}>
                    <Ionicons name="close-circle-outline" size={16} color="#CBD5E1" />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          );
        })}
        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#1E293B' },
  progressBar: { backgroundColor: 'white', padding: 16, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  progressTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  progressTitle: { fontSize: 14, fontWeight: '600', color: '#1E293B' },
  progressCount: { fontSize: 14, color: '#64748B' },
  bar: { height: 8, backgroundColor: '#F1F5F9', borderRadius: 4, overflow: 'hidden', marginBottom: 4 },
  barFill: { height: '100%', borderRadius: 4 },
  allDone: { fontSize: 13, color: '#10B981', fontWeight: '600', marginTop: 4 },
  addRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#EFF6FF' },
  addInput: { flex: 1, backgroundColor: 'white', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: '#1E293B', borderWidth: 1, borderColor: '#E2E8F0' },
  addBtn: { backgroundColor: '#0066CC', borderRadius: 10, paddingHorizontal: 14, justifyContent: 'center' },
  section: { backgroundColor: 'white', marginHorizontal: 16, marginTop: 12, borderRadius: 14, padding: 16, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  sectionDot: { width: 10, height: 10, borderRadius: 5 },
  sectionTitle: { flex: 1, fontSize: 14, fontWeight: 'bold', color: '#1E293B' },
  sectionCount: { fontSize: 12, color: '#94A3B8' },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#F8FAFC' },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: '#CBD5E1', justifyContent: 'center', alignItems: 'center' },
  itemText: { flex: 1, fontSize: 14, color: '#374151' },
  itemDone: { color: '#9CA3AF', textDecorationLine: 'line-through' },
  removeBtn: { padding: 2 },
});
