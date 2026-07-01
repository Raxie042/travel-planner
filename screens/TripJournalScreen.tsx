import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../lib/api';
import DatePicker from '../components/DatePicker';

const MOODS = [
  { key: 'amazing',  icon: 'star-outline',          label: 'Amazing',  color: '#F59E0B' },
  { key: 'happy',    icon: 'thumbs-up-outline',      label: 'Happy',    color: '#10B981' },
  { key: 'okay',     icon: 'remove-circle-outline',  label: 'Okay',     color: '#3B82F6' },
  { key: 'tired',    icon: 'moon-outline',           label: 'Tired',    color: '#8B5CF6' },
  { key: 'stressed', icon: 'warning-outline',        label: 'Stressed', color: '#EF4444' },
];

export default function TripJournalScreen({ route, navigation }: any) {
  const { tripId, tripName } = route.params || {};
  const [entries, setEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [addModal, setAddModal] = useState(false);
  const [viewModal, setViewModal] = useState(false);
  const [selected, setSelected] = useState<any>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState('happy');
  const [entryDate, setEntryDate] = useState(new Date().toISOString().split('T')[0]);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get(`/api/trips/${tripId}/journal`);
      setEntries(res.data?.data?.entries || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [tripId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const saveEntry = async () => {
    if (!content.trim()) { Alert.alert('Error', 'Please write something'); return; }
    setSaving(true);
    try {
      const res = await api.post(`/api/trips/${tripId}/journal`, { title: title.trim() || null, content: content.trim(), mood, entry_date: entryDate });
      if (res.data?.data?.entry) {
        setEntries(prev => [res.data.data.entry, ...prev]);
        setAddModal(false);
        setTitle(''); setContent(''); setMood('happy');
      }
    } catch { Alert.alert('Error', 'Could not save entry'); }
    finally { setSaving(false); }
  };

  const deleteEntry = (id: string) => {
    Alert.alert('Delete Entry', 'Delete this journal entry?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await api.delete(`/api/trips/${tripId}/journal/${id}`).catch(() => {});
        setEntries(prev => prev.filter(e => e.id !== id));
        setViewModal(false);
      }},
    ]);
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#0066CC" /></View>;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="chevron-back" size={22} color="#0066CC" /></TouchableOpacity>
        <Text style={styles.headerTitle}>Travel Journal</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setAddModal(true)}>
          <Ionicons name="add" size={22} color="white" />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {entries.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="book-outline" size={64} color="#CBD5E1" />
            <Text style={styles.emptyTitle}>Start your travel diary</Text>
            <Text style={styles.emptySub}>Document your adventures, memories, and moments from {tripName}</Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => setAddModal(true)}>
              <Ionicons name="add" size={18} color="white" />
              <Text style={styles.emptyBtnText}>Write First Entry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.list}>
            {entries.map((entry: any) => {
              const moodData = MOODS.find(m => m.key === entry.mood) || MOODS[1];
              return (
                <TouchableOpacity key={entry.id} style={styles.entryCard} onPress={() => { setSelected(entry); setViewModal(true); }}>
                  <View style={styles.entryTop}>
                    <Text style={styles.entryDate}>{new Date(entry.entry_date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</Text>
                    <View style={[styles.moodBadge, { backgroundColor: moodData.color + '20' }]}>
                      <Ionicons name={moodData.icon as any} size={13} color={moodData.color} />
                      <Text style={[styles.moodLabel, { color: moodData.color }]}>{moodData.label}</Text>
                    </View>
                  </View>
                  {entry.title && <Text style={styles.entryTitle}>{entry.title}</Text>}
                  <Text style={styles.entryPreview} numberOfLines={3}>{entry.content}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
        <View style={{ height: 30 }} />
      </ScrollView>

      {/* Add modal */}
      <Modal visible={addModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setAddModal(false)}><Text style={styles.cancel}>Cancel</Text></TouchableOpacity>
            <Text style={styles.modalTitle}>New Entry</Text>
            <TouchableOpacity onPress={saveEntry} disabled={saving}>
              {saving ? <ActivityIndicator size="small" color="#0066CC" /> : <Text style={styles.save}>Save</Text>}
            </TouchableOpacity>
          </View>
          <ScrollView style={{ padding: 20 }}>
            <Text style={styles.fieldLabel}>How was your day?</Text>
            <View style={styles.moodRow}>
              {MOODS.map(m => (
                <TouchableOpacity key={m.key} style={[styles.moodOption, mood === m.key && { backgroundColor: m.color }]}
                  onPress={() => setMood(m.key)}>
                  <Ionicons name={m.icon as any} size={16} color={mood === m.key ? 'white' : m.color} />
                  <Text style={[styles.moodOptionText, mood === m.key && { color: 'white' }]}>{m.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <DatePicker
              label="Date"
              value={entryDate}
              onChange={setEntryDate}
              placeholder="Select entry date"
            />
            <Text style={styles.fieldLabel}>Title (optional)</Text>
            <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder="e.g. An unforgettable sunset..." placeholderTextColor="#9CA3AF" />
            <Text style={styles.fieldLabel}>Your entry</Text>
            <TextInput style={[styles.input, { height: 200, textAlignVertical: 'top' }]} value={content} onChangeText={setContent}
              placeholder="Write about your day, what you saw, ate, felt..." placeholderTextColor="#9CA3AF" multiline />
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* View modal */}
      {selected && (
        <Modal visible={viewModal} animationType="slide" presentationStyle="pageSheet">
          <SafeAreaView style={styles.modal}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setViewModal(false)}><Text style={styles.cancel}>Close</Text></TouchableOpacity>
              <Text style={styles.modalTitle}>{new Date(selected.entry_date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</Text>
              <TouchableOpacity onPress={() => deleteEntry(selected.id)}><Ionicons name="trash-outline" size={20} color="#EF4444" /></TouchableOpacity>
            </View>
            <ScrollView style={{ padding: 20 }}>
              {(() => { const moodData = MOODS.find(m => m.key === selected.mood) || MOODS[1]; return (
                <View style={[styles.moodBadge, { backgroundColor: moodData.color + '20', alignSelf: 'flex-start', marginBottom: 16 }]}>
                  <Ionicons name={moodData.icon as any} size={13} color={moodData.color} />
                  <Text style={[styles.moodLabel, { color: moodData.color }]}>{moodData.label}</Text>
                </View>
              ); })()}
              {selected.title && <Text style={styles.viewTitle}>{selected.title}</Text>}
              <Text style={styles.viewContent}>{selected.content}</Text>
            </ScrollView>
          </SafeAreaView>
        </Modal>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#1E293B' },
  addBtn: { backgroundColor: '#0066CC', borderRadius: 20, padding: 6 },
  list: { padding: 16, gap: 12 },
  entryCard: { backgroundColor: 'white', borderRadius: 16, padding: 16, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  entryTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  entryDate: { fontSize: 12, fontWeight: '600', color: '#0066CC' },
  moodBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
  moodEmoji: { fontSize: 14 },
  moodLabel: { fontSize: 11, fontWeight: '600' },
  entryTitle: { fontSize: 15, fontWeight: 'bold', color: '#1E293B', marginBottom: 6 },
  entryPreview: { fontSize: 14, color: '#475569', lineHeight: 20 },
  empty: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 40, gap: 12 },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', color: '#94A3B8' },
  emptySub: { fontSize: 14, color: '#CBD5E1', textAlign: 'center', lineHeight: 20 },
  emptyBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#0066CC', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, marginTop: 8 },
  emptyBtnText: { color: 'white', fontWeight: 'bold', fontSize: 15 },
  modal: { flex: 1, backgroundColor: '#F8FAFC' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#E2E8F0', backgroundColor: 'white' },
  modalTitle: { fontSize: 17, fontWeight: 'bold', color: '#1E293B' },
  cancel: { fontSize: 16, color: '#64748B' },
  save: { fontSize: 16, color: '#0066CC', fontWeight: '700' },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#475569', marginBottom: 8, marginTop: 4 },
  moodRow: { flexDirection: 'row', gap: 8, marginBottom: 16, flexWrap: 'wrap' },
  moodOption: { flex: 1, minWidth: 60, alignItems: 'center', paddingVertical: 10, borderRadius: 12, backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: '#E2E8F0' },
  moodOptionEmoji: { fontSize: 20 },
  moodOptionText: { fontSize: 11, fontWeight: '600', color: '#475569', marginTop: 3 },
  input: { backgroundColor: 'white', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, padding: 12, fontSize: 15, color: '#1E293B', marginBottom: 16 },
  viewTitle: { fontSize: 22, fontWeight: 'bold', color: '#1E293B', marginBottom: 12 },
  viewContent: { fontSize: 16, color: '#374151', lineHeight: 26 },
});
