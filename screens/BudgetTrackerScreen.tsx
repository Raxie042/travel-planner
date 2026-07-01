import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../lib/api';
import DatePicker from '../components/DatePicker';
import AnimatedProgressBar from '../components/AnimatedProgressBar';

const CATEGORIES = [
  { key: 'accommodation', label: 'Hotel', icon: 'home-outline', color: '#3B82F6' },
  { key: 'flights', label: 'Flights', icon: 'airplane-outline', color: '#8B5CF6' },
  { key: 'food', label: 'Food', icon: 'restaurant-outline', color: '#F59E0B' },
  { key: 'activities', label: 'Activities', icon: 'ticket-outline', color: '#10B981' },
  { key: 'transport', label: 'Transport', icon: 'car-outline', color: '#EF4444' },
  { key: 'shopping', label: 'Shopping', icon: 'bag-outline', color: '#EC4899' },
  { key: 'other', label: 'Other', icon: 'ellipsis-horizontal-outline', color: '#6B7280' },
];

export default function BudgetTrackerScreen({ route, navigation }: any) {
  const { tripId, tripName, tripBudget } = route.params || {};
  const budget = parseFloat(tripBudget || 0);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [byCategory, setByCategory] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [addModal, setAddModal] = useState(false);
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('other');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!tripId) { setLoading(false); return; }
    try {
      const res = await api.get(`/api/trips/${tripId}/expenses`);
      setExpenses(res.data?.data?.expenses || []);
      setTotal(res.data?.data?.total || 0);
      setByCategory(res.data?.data?.by_category || {});
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [tripId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const addExpense = async () => {
    if (!desc.trim() || !amount) { Alert.alert('Error', 'Description and amount are required'); return; }
    setSaving(true);
    try {
      const res = await api.post(`/api/trips/${tripId}/expenses`, { category, description: desc.trim(), amount: parseFloat(amount), date });
      if (res.data?.data?.expense) {
        load();
        setAddModal(false);
        setDesc(''); setAmount(''); setCategory('other');
      }
    } catch { Alert.alert('Error', 'Could not save expense'); }
    finally { setSaving(false); }
  };

  const deleteExpense = async (id: string) => {
    Alert.alert('Delete Expense', 'Remove this expense?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await api.delete(`/api/trips/${tripId}/expenses/${id}`).catch(() => {});
        load();
      }},
    ]);
  };

  const remaining = budget - total;
  const pct = budget > 0 ? Math.min((total / budget) * 100, 100) : 0;
  const overBudget = budget > 0 && total > budget;

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#0066CC" /></View>;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="chevron-back" size={22} color="#0066CC" /></TouchableOpacity>
        <Text style={styles.headerTitle}>Budget</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setAddModal(true)}>
          <Ionicons name="add" size={22} color="white" />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Budget overview */}
        <View style={[styles.overviewCard, overBudget && styles.overBudgetCard]}>
          <Text style={styles.tripName}>{tripName || 'Trip Budget'}</Text>
          {budget > 0 ? (
            <>
              <View style={styles.budgetNumbers}>
                <View style={styles.budgetBlock}>
                  <Text style={styles.budgetAmount}>${total.toFixed(0)}</Text>
                  <Text style={styles.budgetLabel}>Spent</Text>
                </View>
                <View style={styles.budgetDivider} />
                <View style={styles.budgetBlock}>
                  <Text style={[styles.budgetAmount, overBudget ? styles.overText : styles.underText]}>${Math.abs(remaining).toFixed(0)}</Text>
                  <Text style={styles.budgetLabel}>{overBudget ? 'Over' : 'Remaining'}</Text>
                </View>
                <View style={styles.budgetDivider} />
                <View style={styles.budgetBlock}>
                  <Text style={styles.budgetAmount}>${budget.toFixed(0)}</Text>
                  <Text style={styles.budgetLabel}>Budget</Text>
                </View>
              </View>
              <AnimatedProgressBar
                progress={pct}
                color={overBudget ? '#EF4444' : '#10B981'}
                trackColor="rgba(255,255,255,0.3)"
                height={8}
                style={{ marginBottom: 8 }}
              />
              <Text style={styles.pctText}>{pct.toFixed(0)}% used</Text>
            </>
          ) : (
            <Text style={styles.noBudget}>No budget set — go to Trip Details to add one</Text>
          )}
        </View>

        {/* By category */}
        {Object.keys(byCategory).length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>By Category</Text>
            {CATEGORIES.filter(c => byCategory[c.key]).map(c => (
              <View key={c.key} style={styles.catRow}>
                <View style={[styles.catIcon, { backgroundColor: c.color + '20' }]}>
                  <Ionicons name={c.icon as any} size={16} color={c.color} />
                </View>
                <Text style={styles.catLabel}>{c.label}</Text>
                <View style={styles.catBarWrap}>
                  <View style={[styles.catBar, { width: `${Math.round((byCategory[c.key] / (total || 1)) * 100)}%` as any, backgroundColor: c.color }]} />
                </View>
                <Text style={styles.catAmount}>${(byCategory[c.key] || 0).toFixed(0)}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Expense list */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Expenses ({expenses.length})</Text>
          {expenses.length === 0 ? (
            <TouchableOpacity style={styles.addFirstBtn} onPress={() => setAddModal(true)}>
              <Ionicons name="add-circle-outline" size={24} color="#0066CC" />
              <Text style={styles.addFirstText}>Log your first expense</Text>
            </TouchableOpacity>
          ) : expenses.map((e: any) => {
            const cat = CATEGORIES.find(c => c.key === e.category) || CATEGORIES[CATEGORIES.length - 1];
            return (
              <View key={e.id} style={styles.expenseRow}>
                <View style={[styles.expIcon, { backgroundColor: cat.color + '20' }]}>
                  <Ionicons name={cat.icon as any} size={16} color={cat.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.expDesc}>{e.description}</Text>
                  <Text style={styles.expDate}>{e.date} · {cat.label}</Text>
                </View>
                <Text style={styles.expAmount}>${parseFloat(e.amount).toFixed(2)}</Text>
                <TouchableOpacity onPress={() => deleteExpense(e.id)} style={{ padding: 4 }}>
                  <Ionicons name="trash-outline" size={16} color="#EF4444" />
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
        <View style={{ height: 30 }} />
      </ScrollView>

      <Modal visible={addModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setAddModal(false)}><Text style={styles.cancel}>Cancel</Text></TouchableOpacity>
            <Text style={styles.modalTitle}>Add Expense</Text>
            <TouchableOpacity onPress={addExpense} disabled={saving}>
              {saving ? <ActivityIndicator size="small" color="#0066CC" /> : <Text style={styles.save}>Save</Text>}
            </TouchableOpacity>
          </View>
          <ScrollView style={{ padding: 20 }}>
            <Text style={styles.fieldLabel}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
              {CATEGORIES.map(c => (
                <TouchableOpacity key={c.key} style={[styles.catChip, { borderColor: c.color }, category === c.key && { backgroundColor: c.color }]} onPress={() => setCategory(c.key)}>
                  <Ionicons name={c.icon as any} size={14} color={category === c.key ? 'white' : c.color} />
                  <Text style={[styles.catChipText, category === c.key && { color: 'white' }]}>{c.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            {[
              { label: 'Description', value: desc, setter: setDesc, placeholder: 'e.g. Dinner at restaurant' },
              { label: 'Amount ($)', value: amount, setter: setAmount, placeholder: '0.00', keyboard: 'decimal-pad' as const },
            ].map(f => (
              <View key={f.label} style={{ marginBottom: 16 }}>
                <Text style={styles.fieldLabel}>{f.label}</Text>
                <TextInput style={styles.input} value={f.value} onChangeText={f.setter} placeholder={f.placeholder} placeholderTextColor="#9CA3AF" keyboardType={f.keyboard || 'default'} />
              </View>
            ))}
            <DatePicker
              label="Date"
              value={date}
              onChange={setDate}
              placeholder="Select expense date"
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#1E293B' },
  addBtn: { backgroundColor: '#0066CC', borderRadius: 20, padding: 6 },
  overviewCard: { backgroundColor: '#0066CC', margin: 16, borderRadius: 20, padding: 20 },
  overBudgetCard: { backgroundColor: '#EF4444' },
  tripName: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginBottom: 16 },
  budgetNumbers: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  budgetBlock: { flex: 1, alignItems: 'center' },
  budgetAmount: { fontSize: 22, fontWeight: 'bold', color: 'white' },
  budgetLabel: { fontSize: 11, color: 'rgba(255,255,255,0.7)', marginTop: 4 },
  budgetDivider: { width: 1, height: 40, backgroundColor: 'rgba(255,255,255,0.3)' },
  overText: { color: '#FCA5A5' },
  underText: { color: '#86EFAC' },
  progressBar: { height: 8, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 4, overflow: 'hidden', marginBottom: 8 },
  progressFill: { height: '100%', borderRadius: 4 },
  pctText: { fontSize: 12, color: 'rgba(255,255,255,0.8)' },
  noBudget: { fontSize: 13, color: 'rgba(255,255,255,0.7)', textAlign: 'center' },
  section: { backgroundColor: 'white', marginHorizontal: 16, marginBottom: 12, borderRadius: 16, padding: 18, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#1E293B', marginBottom: 14 },
  catRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  catIcon: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  catLabel: { fontSize: 13, color: '#475569', width: 70 },
  catBarWrap: { flex: 1, height: 6, backgroundColor: '#F1F5F9', borderRadius: 3, overflow: 'hidden' },
  catBar: { height: '100%', borderRadius: 3 },
  catAmount: { fontSize: 13, fontWeight: '600', color: '#1E293B', width: 50, textAlign: 'right' },
  addFirstBtn: { alignItems: 'center', paddingVertical: 24, gap: 8 },
  addFirstText: { fontSize: 15, color: '#0066CC', fontWeight: '600' },
  expenseRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  expIcon: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  expDesc: { fontSize: 14, fontWeight: '600', color: '#1E293B' },
  expDate: { fontSize: 12, color: '#94A3B8', marginTop: 2 },
  expAmount: { fontSize: 15, fontWeight: 'bold', color: '#1E293B' },
  modal: { flex: 1, backgroundColor: '#F8FAFC' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#E2E8F0', backgroundColor: 'white' },
  modalTitle: { fontSize: 17, fontWeight: 'bold', color: '#1E293B' },
  cancel: { fontSize: 16, color: '#64748B' },
  save: { fontSize: 16, color: '#0066CC', fontWeight: '700' },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#475569', marginBottom: 8 },
  input: { backgroundColor: 'white', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, padding: 12, fontSize: 15, color: '#1E293B' },
  catChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1.5, backgroundColor: 'white' },
  catChipText: { fontSize: 12, fontWeight: '600', color: '#475569' },
});
