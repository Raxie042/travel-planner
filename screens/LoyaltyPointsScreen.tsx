import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme, ThemeColors } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';

const STORAGE_KEY = '@tg_loyalty';

const PROGRAMS = [
  { id: 'ba_avios', name: 'British Airways Avios', type: 'airline', color: '#1B3670', tier: ['Blue', 'Bronze', 'Silver', 'Gold'] },
  { id: 'emirates_skywards', name: 'Emirates Skywards', type: 'airline', color: '#C8102E', tier: ['Blue', 'Silver', 'Gold', 'Platinum'] },
  { id: 'united_mileage', name: 'United MileagePlus', type: 'airline', color: '#003580', tier: ['Member', 'Silver', 'Gold', 'Platinum', '1K'] },
  { id: 'delta_skymiles', name: 'Delta SkyMiles', type: 'airline', color: '#E01933', tier: ['Member', 'Silver', 'Gold', 'Platinum', 'Diamond'] },
  { id: 'marriott_bonvoy', name: 'Marriott Bonvoy', type: 'hotel', color: '#8B0000', tier: ['Member', 'Silver', 'Gold', 'Platinum', 'Titanium', 'Ambassador'] },
  { id: 'hilton_honors', name: 'Hilton Honors', type: 'hotel', color: '#023D6B', tier: ['Member', 'Silver', 'Gold', 'Diamond'] },
  { id: 'ihg_one', name: 'IHG One Rewards', type: 'hotel', color: '#004B87', tier: ['Club', 'Silver', 'Gold', 'Platinum', 'Diamond'] },
  { id: 'world_of_hyatt', name: 'World of Hyatt', type: 'hotel', color: '#7B2D8B', tier: ['Member', 'Discoverist', 'Explorist', 'Globalist'] },
];

interface LoyaltyEntry {
  programId: string; points: number; tier: string; memberNumber: string;
}

export default function LoyaltyPointsScreen() {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const showToast = useToast();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [entries, setEntries] = useState<LoyaltyEntry[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [selectedProgram, setSelectedProgram] = useState(PROGRAMS[0]);
  const [points, setPoints] = useState('');
  const [memberNum, setMemberNum] = useState('');
  const [tierIdx, setTierIdx] = useState(0);
  const [filter, setFilter] = useState<'all' | 'airline' | 'hotel'>('all');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(v => v && setEntries(JSON.parse(v)));
  }, []);

  const save = async (updated: LoyaltyEntry[]) => {
    setEntries(updated);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  const addEntry = async () => {
    if (!points.trim()) { showToast('Enter points balance', 'error'); return; }
    const entry: LoyaltyEntry = {
      programId: selectedProgram.id,
      points: parseInt(points.replace(/,/g, '')) || 0,
      tier: selectedProgram.tier[tierIdx],
      memberNumber: memberNum.trim(),
    };
    const updated = [...entries.filter(e => e.programId !== selectedProgram.id), entry];
    await save(updated);
    setShowAdd(false); setPoints(''); setMemberNum(''); setTierIdx(0);
    showToast(`${selectedProgram.name} added`, 'success');
  };

  const removeEntry = async (id: string) => {
    await save(entries.filter(e => e.programId !== id));
    showToast('Program removed', 'info');
  };

  const getProg = (id: string) => PROGRAMS.find(p => p.id === id);

  const filtered = entries.filter(e => {
    if (filter === 'all') return true;
    const p = getProg(e.programId);
    return p?.type === filter;
  });

  const totalAirlinePoints = entries
    .filter(e => getProg(e.programId)?.type === 'airline')
    .reduce((s, e) => s + e.points, 0);
  const totalHotelPoints = entries
    .filter(e => getProg(e.programId)?.type === 'hotel')
    .reduce((s, e) => s + e.points, 0);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Loyalty Points</Text>
        <TouchableOpacity style={styles.addHeaderBtn} onPress={() => setShowAdd(true)}>
          <Ionicons name="add" size={22} color="#0066CC" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {/* Summary */}
        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, { backgroundColor: '#EFF6FF' }]}>
            <Ionicons name="airplane-outline" size={20} color="#0066CC" />
            <Text style={styles.summaryNum}>{totalAirlinePoints.toLocaleString()}</Text>
            <Text style={styles.summaryLabel}>Airline Miles</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: '#F5F3FF' }]}>
            <Ionicons name="bed-outline" size={20} color="#7C3AED" />
            <Text style={[styles.summaryNum, { color: '#7C3AED' }]}>{totalHotelPoints.toLocaleString()}</Text>
            <Text style={styles.summaryLabel}>Hotel Points</Text>
          </View>
        </View>

        {/* Filter */}
        <View style={styles.filterRow}>
          {(['all', 'airline', 'hotel'] as const).map(f => (
            <TouchableOpacity key={f} style={[styles.filterChip, filter === f && styles.filterChipActive]} onPress={() => setFilter(f)}>
              <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {filtered.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="card-outline" size={52} color="#CBD5E1" />
            <Text style={styles.emptyTitle}>No programs yet</Text>
            <Text style={styles.emptySub}>Tap + to add your airline miles and hotel points</Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => setShowAdd(true)}>
              <Text style={styles.emptyBtnText}>Add Program</Text>
            </TouchableOpacity>
          </View>
        ) : (
          filtered.map(entry => {
            const prog = getProg(entry.programId);
            if (!prog) return null;
            const isAirline = prog.type === 'airline';
            return (
              <View key={entry.programId} style={styles.card}>
                <View style={[styles.cardStripe, { backgroundColor: prog.color }]} />
                <View style={styles.cardBody}>
                  <View style={styles.cardTop}>
                    <View>
                      <Text style={styles.progName}>{prog.name}</Text>
                      {entry.memberNumber ? <Text style={styles.membNum}>#{entry.memberNumber}</Text> : null}
                    </View>
                    <View style={[styles.tierBadge, { backgroundColor: prog.color + '20' }]}>
                      <Text style={[styles.tierText, { color: prog.color }]}>{entry.tier}</Text>
                    </View>
                  </View>
                  <Text style={styles.pointsNum}>{entry.points.toLocaleString()}</Text>
                  <Text style={styles.pointsUnit}>{isAirline ? 'miles / Avios' : 'points'}</Text>
                  <Text style={styles.estValue}>
                    Est. value: ${(entry.points * (isAirline ? 0.012 : 0.005)).toFixed(0)}
                  </Text>
                </View>
                <TouchableOpacity style={styles.removeBtn} onPress={() => removeEntry(entry.programId)}>
                  <Ionicons name="trash-outline" size={16} color={theme.textMuted} />
                </TouchableOpacity>
              </View>
            );
          })
        )}
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Add modal */}
      <Modal visible={showAdd} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowAdd(false)}>
              <Text style={styles.modalCancel}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Add Program</Text>
            <TouchableOpacity onPress={addEntry}>
              <Text style={styles.modalSave}>Save</Text>
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalBody}>
            <Text style={styles.fieldLabel}>Program</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
              {PROGRAMS.map(p => (
                <TouchableOpacity
                  key={p.id} onPress={() => { setSelectedProgram(p); setTierIdx(0); }}
                  style={[styles.progChip, selectedProgram.id === p.id && { backgroundColor: p.color }]}
                >
                  <Text style={[styles.progChipText, selectedProgram.id === p.id && { color: 'white' }]} numberOfLines={1}>
                    {p.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.fieldLabel}>Points / Miles Balance</Text>
            <TextInput
              style={styles.fieldInput} value={points} onChangeText={setPoints}
              placeholder="e.g. 50000" placeholderTextColor={theme.placeholder}
              keyboardType="number-pad"
            />

            <Text style={styles.fieldLabel}>Member Number (optional)</Text>
            <TextInput
              style={styles.fieldInput} value={memberNum} onChangeText={setMemberNum}
              placeholder="Your membership number" placeholderTextColor={theme.placeholder}
            />

            <Text style={styles.fieldLabel}>Tier Status</Text>
            <View style={styles.tierRow}>
              {selectedProgram.tier.map((t, i) => (
                <TouchableOpacity
                  key={t} onPress={() => setTierIdx(i)}
                  style={[styles.tierChip, tierIdx === i && { backgroundColor: selectedProgram.color }]}
                >
                  <Text style={[styles.tierChipText, tierIdx === i && { color: 'white' }]}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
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
    addHeaderBtn: { width: 36, height: 36, justifyContent: 'center', alignItems: 'flex-end' },
    body: { padding: 16 },
    summaryRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
    summaryCard: { flex: 1, borderRadius: 14, padding: 16, alignItems: 'center', gap: 4 },
    summaryNum: { fontSize: 22, fontWeight: '800', color: '#0066CC' },
    summaryLabel: { fontSize: 12, color: '#64748B' },
    filterRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
    filterChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: t.card, borderWidth: 1, borderColor: t.border },
    filterChipActive: { backgroundColor: '#0066CC', borderColor: '#0066CC' },
    filterText: { fontSize: 13, fontWeight: '600', color: t.textSub },
    filterTextActive: { color: 'white' },
    card: {
      flexDirection: 'row', backgroundColor: t.card, borderRadius: 14,
      marginBottom: 12, overflow: 'hidden', borderWidth: 1, borderColor: t.border,
    },
    cardStripe: { width: 5 },
    cardBody: { flex: 1, padding: 14 },
    cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
    progName: { fontSize: 14, fontWeight: '700', color: t.text, maxWidth: 200 },
    membNum: { fontSize: 11, color: t.textSub, marginTop: 2 },
    tierBadge: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
    tierText: { fontSize: 12, fontWeight: '700' },
    pointsNum: { fontSize: 28, fontWeight: '800', color: t.text },
    pointsUnit: { fontSize: 12, color: t.textSub },
    estValue: { fontSize: 12, color: '#10B981', marginTop: 4, fontWeight: '600' },
    removeBtn: { padding: 14, justifyContent: 'flex-start' },
    emptyState: { alignItems: 'center', paddingTop: 48 },
    emptyTitle: { fontSize: 18, fontWeight: '700', color: t.text, marginTop: 14, marginBottom: 6 },
    emptySub: { fontSize: 13, color: t.textSub, textAlign: 'center', maxWidth: 240 },
    emptyBtn: { marginTop: 20, backgroundColor: '#0066CC', borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12 },
    emptyBtnText: { color: 'white', fontWeight: '700', fontSize: 15 },
    modal: { flex: 1, backgroundColor: t.background },
    modalHeader: {
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
      paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: t.border,
    },
    modalCancel: { fontSize: 16, color: t.textSub },
    modalTitle: { fontSize: 17, fontWeight: '700', color: t.text },
    modalSave: { fontSize: 16, color: '#0066CC', fontWeight: '700' },
    modalBody: { padding: 20 },
    fieldLabel: { fontSize: 13, fontWeight: '600', color: t.textSub, marginBottom: 8, marginTop: 4 },
    fieldInput: {
      backgroundColor: t.card, borderWidth: 1, borderColor: t.border,
      borderRadius: 10, padding: 12, fontSize: 15, color: t.text, marginBottom: 16,
    },
    progChip: {
      borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8,
      backgroundColor: t.card, borderWidth: 1, borderColor: t.border, marginRight: 8,
    },
    progChipText: { fontSize: 13, fontWeight: '600', color: t.text, maxWidth: 140 },
    tierRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    tierChip: {
      paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
      backgroundColor: t.card, borderWidth: 1, borderColor: t.border,
    },
    tierChipText: { fontSize: 13, fontWeight: '600', color: t.text },
  });
}
