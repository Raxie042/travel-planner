import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme, ThemeColors } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';

const KEY = '@tg_expenses';

interface Expense { id: string; description: string; amount: number; paidBy: string; splitAmong: string[]; category: string; date: string; }
interface Settlement { from: string; to: string; amount: number; }

const CATEGORIES = [
  { id: 'food', icon: 'restaurant-outline', label: 'Food' },
  { id: 'hotel', icon: 'bed-outline', label: 'Hotel' },
  { id: 'transport', icon: 'car-outline', label: 'Transport' },
  { id: 'activity', icon: 'ticket-outline', label: 'Activity' },
  { id: 'shopping', icon: 'bag-outline', label: 'Shopping' },
  { id: 'other', icon: 'ellipsis-horizontal-outline', label: 'Other' },
] as const;

function calcSettlements(expenses: Expense[], members: string[]): Settlement[] {
  const balances: Record<string, number> = {};
  members.forEach(m => (balances[m] = 0));
  expenses.forEach(e => {
    const share = e.amount / e.splitAmong.length;
    balances[e.paidBy] = (balances[e.paidBy] || 0) + e.amount;
    e.splitAmong.forEach(m => { balances[m] = (balances[m] || 0) - share; });
  });
  const creditors = Object.entries(balances).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const debtors = Object.entries(balances).filter(([, v]) => v < 0).sort((a, b) => a[1] - b[1]);
  const settlements: Settlement[] = [];
  let i = 0, j = 0;
  while (i < creditors.length && j < debtors.length) {
    const [cName, cAmt] = creditors[i];
    const [dName, dAmt] = debtors[j];
    const amount = Math.min(cAmt, -dAmt);
    if (amount > 0.01) settlements.push({ from: dName, to: cName, amount: Math.round(amount * 100) / 100 });
    creditors[i][1] -= amount; debtors[j][1] += amount;
    if (Math.abs(creditors[i][1]) < 0.01) i++;
    if (Math.abs(debtors[j][1]) < 0.01) j++;
  }
  return settlements;
}

export default function ExpenseSplitScreen() {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const showToast = useToast();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const tripId = route.params?.tripId || 'default';
  const storageKey = `${KEY}_${tripId}`;

  const [members, setMembers] = useState<string[]>(['Me', 'Alice', 'Bob']);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [newMember, setNewMember] = useState('');
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState('Me');
  const [splitAmong, setSplitAmong] = useState<string[]>(['Me', 'Alice', 'Bob']);
  const [category, setCategory] = useState('food');
  const [activeTab, setActiveTab] = useState<'expenses' | 'settle'>('expenses');

  useEffect(() => {
    AsyncStorage.getItem(storageKey).then(v => {
      if (v) { const d = JSON.parse(v); setExpenses(d.expenses || []); setMembers(d.members || ['Me', 'Alice', 'Bob']); }
    });
  }, [storageKey]);

  const persist = async (exp: Expense[], mem: string[]) => {
    setExpenses(exp); setMembers(mem);
    await AsyncStorage.setItem(storageKey, JSON.stringify({ expenses: exp, members: mem }));
  };

  const addExpense = async () => {
    if (!desc.trim() || !amount.trim()) { showToast('Fill in description and amount', 'error'); return; }
    const exp: Expense = {
      id: Date.now().toString(), description: desc.trim(),
      amount: parseFloat(amount) || 0, paidBy, splitAmong,
      category, date: new Date().toISOString(),
    };
    await persist([...expenses, exp], members);
    setShowAdd(false); setDesc(''); setAmount('');
    showToast(`"${exp.description}" added`, 'success');
  };

  const removeExpense = async (id: string) => {
    await persist(expenses.filter(e => e.id !== id), members);
    showToast('Expense removed', 'info');
  };

  const addMember = async () => {
    const name = newMember.trim();
    if (!name || members.includes(name)) return;
    await persist(expenses, [...members, name]);
    setNewMember('');
    showToast(`${name} added`, 'success');
  };

  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const settlements = calcSettlements(expenses, members);
  const catIcon = (id: string) => CATEGORIES.find(c => c.id === id)?.icon || 'ellipsis-horizontal-outline';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Expense Split</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={() => setShowMembers(true)} style={styles.headerBtn}>
            <Ionicons name="people-outline" size={20} color="#0066CC" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => { setSplitAmong([...members]); setShowAdd(true); }} style={styles.headerBtn}>
            <Ionicons name="add" size={22} color="#0066CC" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Summary */}
      <View style={styles.summary}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryVal}>${total.toFixed(2)}</Text>
          <Text style={styles.summaryLabel}>Total spent</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryVal}>{members.length}</Text>
          <Text style={styles.summaryLabel}>People</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryVal}>${(total / Math.max(members.length, 1)).toFixed(2)}</Text>
          <Text style={styles.summaryLabel}>Per person</Text>
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        {(['expenses', 'settle'] as const).map(tab => (
          <TouchableOpacity key={tab} style={[styles.tab, activeTab === tab && styles.tabActive]} onPress={() => setActiveTab(tab)}>
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab === 'expenses' ? `Expenses (${expenses.length})` : `Settle Up (${settlements.length})`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {activeTab === 'expenses' ? (
          expenses.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="receipt-outline" size={52} color="#CBD5E1" />
              <Text style={styles.emptyTitle}>No expenses yet</Text>
              <Text style={styles.emptySub}>Tap + to add your first group expense</Text>
            </View>
          ) : expenses.map(e => (
            <View key={e.id} style={styles.expCard}>
              <View style={styles.expIcon}>
                <Ionicons name={catIcon(e.category) as any} size={20} color="#0066CC" />
              </View>
              <View style={styles.expBody}>
                <Text style={styles.expDesc}>{e.description}</Text>
                <Text style={styles.expMeta}>Paid by {e.paidBy} · Split {e.splitAmong.length} ways</Text>
              </View>
              <View style={styles.expRight}>
                <Text style={styles.expAmt}>${e.amount.toFixed(2)}</Text>
                <TouchableOpacity onPress={() => removeExpense(e.id)}>
                  <Ionicons name="close-circle" size={18} color={theme.textMuted} />
                </TouchableOpacity>
              </View>
            </View>
          ))
        ) : (
          settlements.length === 0 ? (
            <View style={styles.settled}>
              <Ionicons name="checkmark-circle" size={56} color="#10B981" />
              <Text style={styles.settledTitle}>All settled up!</Text>
              <Text style={styles.settledSub}>Everyone owes the same amount</Text>
            </View>
          ) : settlements.map((s, i) => (
            <View key={i} style={styles.settleCard}>
              <View style={styles.settleAvatar}><Text style={styles.settleAvatarText}>{s.from[0]}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.settleName}><Text style={{ fontWeight: '700' }}>{s.from}</Text> owes <Text style={{ fontWeight: '700' }}>{s.to}</Text></Text>
              </View>
              <Text style={styles.settleAmt}>${s.amount.toFixed(2)}</Text>
            </View>
          ))
        )}
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Add expense modal */}
      <Modal visible={showAdd} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowAdd(false)}><Text style={styles.modalCancel}>Cancel</Text></TouchableOpacity>
            <Text style={styles.modalTitle}>Add Expense</Text>
            <TouchableOpacity onPress={addExpense}><Text style={styles.modalSave}>Add</Text></TouchableOpacity>
          </View>
          <ScrollView style={{ padding: 20 }}>
            <Text style={styles.fieldLabel}>Description</Text>
            <TextInput style={styles.fieldInput} value={desc} onChangeText={setDesc} placeholder="e.g. Dinner at Nobu" placeholderTextColor={theme.placeholder} />
            <Text style={styles.fieldLabel}>Amount ($)</Text>
            <TextInput style={styles.fieldInput} value={amount} onChangeText={setAmount} placeholder="0.00" keyboardType="decimal-pad" placeholderTextColor={theme.placeholder} />
            <Text style={styles.fieldLabel}>Category</Text>
            <View style={styles.catRow}>
              {CATEGORIES.map(c => (
                <TouchableOpacity key={c.id} onPress={() => setCategory(c.id)} style={[styles.catChip, category === c.id && styles.catChipActive]}>
                  <Ionicons name={c.icon as any} size={16} color={category === c.id ? 'white' : theme.textSub} />
                  <Text style={[styles.catText, category === c.id && { color: 'white' }]}>{c.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.fieldLabel}>Paid by</Text>
            <View style={styles.memberRow}>
              {members.map(m => (
                <TouchableOpacity key={m} onPress={() => setPaidBy(m)} style={[styles.memberChip, paidBy === m && styles.memberChipActive]}>
                  <Text style={[styles.memberText, paidBy === m && { color: 'white' }]}>{m}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.fieldLabel}>Split among</Text>
            <View style={styles.memberRow}>
              {members.map(m => {
                const on = splitAmong.includes(m);
                return (
                  <TouchableOpacity key={m} onPress={() => setSplitAmong(on ? splitAmong.filter(x => x !== m) : [...splitAmong, m])} style={[styles.memberChip, on && styles.memberChipActive]}>
                    <Text style={[styles.memberText, on && { color: 'white' }]}>{m}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Members modal */}
      <Modal visible={showMembers} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <View style={{ width: 60 }} />
            <Text style={styles.modalTitle}>People</Text>
            <TouchableOpacity onPress={() => setShowMembers(false)}><Text style={styles.modalSave}>Done</Text></TouchableOpacity>
          </View>
          <View style={{ padding: 20 }}>
            {members.map(m => (
              <View key={m} style={styles.memberRow2}>
                <View style={styles.settleAvatar}><Text style={styles.settleAvatarText}>{m[0]}</Text></View>
                <Text style={styles.memberName}>{m}</Text>
              </View>
            ))}
            <View style={styles.addMemberRow}>
              <TextInput style={[styles.fieldInput, { flex: 1 }]} value={newMember} onChangeText={setNewMember} placeholder="Add person…" placeholderTextColor={theme.placeholder} />
              <TouchableOpacity style={styles.addMemberBtn} onPress={addMember}>
                <Ionicons name="add" size={20} color="white" />
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      </Modal>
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
    headerRight: { flexDirection: 'row', gap: 4 },
    headerBtn: { width: 36, height: 36, justifyContent: 'center', alignItems: 'center' },
    summary: { flexDirection: 'row', backgroundColor: t.card, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: t.border },
    summaryItem: { flex: 1, alignItems: 'center' },
    summaryVal: { fontSize: 18, fontWeight: '800', color: t.text },
    summaryLabel: { fontSize: 11, color: t.textSub, marginTop: 2 },
    summaryDivider: { width: 1, backgroundColor: t.border },
    tabRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: t.border },
    tab: { flex: 1, paddingVertical: 12, alignItems: 'center' },
    tabActive: { borderBottomWidth: 2, borderBottomColor: '#0066CC' },
    tabText: { fontSize: 14, fontWeight: '600', color: t.textSub },
    tabTextActive: { color: '#0066CC' },
    body: { padding: 16 },
    empty: { alignItems: 'center', paddingTop: 60 },
    emptyTitle: { fontSize: 18, fontWeight: '700', color: t.text, marginTop: 14, marginBottom: 6 },
    emptySub: { fontSize: 13, color: t.textSub, textAlign: 'center' },
    expCard: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      backgroundColor: t.card, borderRadius: 12, padding: 14, marginBottom: 8,
      borderWidth: 1, borderColor: t.border,
    },
    expIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#EFF6FF', justifyContent: 'center', alignItems: 'center' },
    expBody: { flex: 1 },
    expDesc: { fontSize: 14, fontWeight: '600', color: t.text },
    expMeta: { fontSize: 12, color: t.textSub, marginTop: 2 },
    expRight: { alignItems: 'flex-end', gap: 4 },
    expAmt: { fontSize: 15, fontWeight: '700', color: t.text },
    settled: { alignItems: 'center', paddingTop: 60 },
    settledTitle: { fontSize: 20, fontWeight: '700', color: '#10B981', marginTop: 14 },
    settledSub: { fontSize: 13, color: t.textSub, marginTop: 6 },
    settleCard: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      backgroundColor: t.card, borderRadius: 12, padding: 14, marginBottom: 8,
      borderWidth: 1, borderColor: t.border,
    },
    settleAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#0066CC', justifyContent: 'center', alignItems: 'center' },
    settleAvatarText: { color: 'white', fontWeight: '700', fontSize: 14 },
    settleName: { fontSize: 14, color: t.text },
    settleAmt: { fontSize: 16, fontWeight: '800', color: '#EF4444' },
    modal: { flex: 1, backgroundColor: t.background },
    modalHeader: {
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
      paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: t.border,
    },
    modalCancel: { fontSize: 16, color: t.textSub },
    modalTitle: { fontSize: 17, fontWeight: '700', color: t.text },
    modalSave: { fontSize: 16, color: '#0066CC', fontWeight: '700' },
    fieldLabel: { fontSize: 13, fontWeight: '600', color: t.textSub, marginBottom: 8, marginTop: 12 },
    fieldInput: {
      backgroundColor: t.card, borderWidth: 1, borderColor: t.border,
      borderRadius: 10, padding: 12, fontSize: 15, color: t.text,
    },
    catRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    catChip: {
      flexDirection: 'row', alignItems: 'center', gap: 6,
      paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20,
      backgroundColor: t.card, borderWidth: 1, borderColor: t.border,
    },
    catChipActive: { backgroundColor: '#0066CC', borderColor: '#0066CC' },
    catText: { fontSize: 12, fontWeight: '600', color: t.textSub },
    memberRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    memberChip: {
      paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
      backgroundColor: t.card, borderWidth: 1, borderColor: t.border,
    },
    memberChipActive: { backgroundColor: '#0066CC', borderColor: '#0066CC' },
    memberText: { fontSize: 13, fontWeight: '600', color: t.text },
    memberRow2: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
    memberName: { fontSize: 15, fontWeight: '600', color: t.text },
    addMemberRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
    addMemberBtn: {
      width: 44, height: 44, borderRadius: 22,
      backgroundColor: '#0066CC', justifyContent: 'center', alignItems: 'center',
    },
  });
}
