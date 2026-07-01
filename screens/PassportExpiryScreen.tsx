import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  TextInput, Modal, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme, ThemeColors } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';

const STORAGE_KEY = '@tg_documents';

interface TravelDoc {
  id: string;
  type: 'Passport' | 'Visa' | 'ID Card' | 'Travel Permit';
  country: string;
  docNumber: string;
  expiryDate: string;
  holder: string;
  addedAt: number;
}

function daysUntil(dateStr: string): number {
  const expiry = new Date(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.floor((expiry.getTime() - today.getTime()) / 86400000);
}

function urgencyLevel(days: number): 'expired' | 'critical' | 'warning' | 'ok' {
  if (days < 0) return 'expired';
  if (days <= 30) return 'critical';
  if (days <= 90) return 'warning';
  return 'ok';
}

const URGENCY_CONFIG = {
  expired: { color: '#EF4444', bg: '#FEF2F2', label: 'Expired', icon: 'close-circle' as const },
  critical: { color: '#EF4444', bg: '#FEF2F2', label: 'Expiring soon', icon: 'warning' as const },
  warning: { color: '#F59E0B', bg: '#FFFBEB', label: 'Expiring in 3 months', icon: 'alert-circle' as const },
  ok: { color: '#10B981', bg: '#F0FDF4', label: 'Valid', icon: 'checkmark-circle' as const },
};

const DOC_TYPES: TravelDoc['type'][] = ['Passport', 'Visa', 'ID Card', 'Travel Permit'];

const EMPTY: Omit<TravelDoc, 'id' | 'addedAt'> = {
  type: 'Passport', country: '', docNumber: '', expiryDate: '', holder: '',
};

export default function PassportExpiryScreen() {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const showToast = useToast();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [docs, setDocs] = useState<TravelDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [addModal, setAddModal] = useState(false);
  const [form, setForm] = useState({ ...EMPTY });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(raw => {
      if (raw) setDocs(JSON.parse(raw));
      setLoading(false);
    });
  }, []);

  const persist = async (updated: TravelDoc[]) => {
    setDocs(updated);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  const addDoc = async () => {
    if (!form.country || !form.docNumber || !form.expiryDate || !form.holder) {
      showToast('Please fill in all fields', 'error');
      return;
    }
    setSaving(true);
    const newDoc: TravelDoc = { ...form, id: Date.now().toString(), addedAt: Date.now() };
    await persist([...docs, newDoc]);
    setSaving(false);
    setAddModal(false);
    setForm({ ...EMPTY });
    showToast('Document added', 'success');
  };

  const removeDoc = async (id: string) => {
    await persist(docs.filter(d => d.id !== id));
    showToast('Document removed', 'info');
  };

  const sorted = [...docs].sort((a, b) => daysUntil(a.expiryDate) - daysUntil(b.expiryDate));
  const expiredCount = docs.filter(d => daysUntil(d.expiryDate) < 0).length;
  const criticalCount = docs.filter(d => { const d2 = daysUntil(d.expiryDate); return d2 >= 0 && d2 <= 30; }).length;
  const warningCount = docs.filter(d => { const d2 = daysUntil(d.expiryDate); return d2 > 30 && d2 <= 90; }).length;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Passport & Visa Tracker</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setAddModal(true)}>
          <Ionicons name="add" size={22} color="#0066CC" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {/* Summary */}
        {docs.length > 0 && (
          <View style={styles.summaryRow}>
            {expiredCount > 0 && (
              <View style={[styles.summaryCard, { backgroundColor: '#FEF2F2', borderColor: '#FCA5A5' }]}>
                <Text style={[styles.summaryNum, { color: '#EF4444' }]}>{expiredCount}</Text>
                <Text style={[styles.summaryLabel, { color: '#EF4444' }]}>Expired</Text>
              </View>
            )}
            {criticalCount > 0 && (
              <View style={[styles.summaryCard, { backgroundColor: '#FEF2F2', borderColor: '#FCA5A5' }]}>
                <Text style={[styles.summaryNum, { color: '#EF4444' }]}>{criticalCount}</Text>
                <Text style={[styles.summaryLabel, { color: '#EF4444' }]}>Critical</Text>
              </View>
            )}
            {warningCount > 0 && (
              <View style={[styles.summaryCard, { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }]}>
                <Text style={[styles.summaryNum, { color: '#F59E0B' }]}>{warningCount}</Text>
                <Text style={[styles.summaryLabel, { color: '#F59E0B' }]}>Expiring</Text>
              </View>
            )}
            <View style={[styles.summaryCard, { backgroundColor: '#F0FDF4', borderColor: '#6EE7B7' }]}>
              <Text style={[styles.summaryNum, { color: '#10B981' }]}>{docs.length}</Text>
              <Text style={[styles.summaryLabel, { color: '#10B981' }]}>Total</Text>
            </View>
          </View>
        )}

        {/* Travel tip */}
        <View style={styles.tipCard}>
          <Ionicons name="information-circle-outline" size={18} color="#0066CC" />
          <Text style={styles.tipText}>
            Most countries require your passport to be valid for at least 6 months beyond your travel dates. Renew early to avoid disruptions.
          </Text>
        </View>

        {loading ? (
          <ActivityIndicator color="#0066CC" style={{ marginTop: 40 }} />
        ) : docs.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="card-outline" size={56} color={theme.textMuted} />
            <Text style={styles.emptyTitle}>No documents yet</Text>
            <Text style={styles.emptySub}>Add your passport, visa, or ID card to track expiry dates.</Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => setAddModal(true)}>
              <Text style={styles.emptyBtnText}>Add Document</Text>
            </TouchableOpacity>
          </View>
        ) : (
          sorted.map(doc => {
            const days = daysUntil(doc.expiryDate);
            const urgency = urgencyLevel(days);
            const cfg = URGENCY_CONFIG[urgency];
            return (
              <View key={doc.id} style={[styles.docCard, { borderLeftColor: cfg.color, borderLeftWidth: 4 }]}>
                <View style={styles.docTop}>
                  <View style={styles.docLeft}>
                    <View style={styles.docTypeRow}>
                      <Ionicons name="card-outline" size={14} color={cfg.color} />
                      <Text style={[styles.docType, { color: cfg.color }]}>{doc.type}</Text>
                    </View>
                    <Text style={styles.docCountry}>{doc.country}</Text>
                    <Text style={styles.docHolder}>{doc.holder}</Text>
                    <Text style={styles.docNumber}>#{doc.docNumber}</Text>
                  </View>
                  <View style={styles.docRight}>
                    <View style={[styles.statusBadge, { backgroundColor: cfg.bg }]}>
                      <Ionicons name={cfg.icon} size={13} color={cfg.color} />
                      <Text style={[styles.statusText, { color: cfg.color }]}>{cfg.label}</Text>
                    </View>
                    <Text style={styles.expiryLabel}>Expires</Text>
                    <Text style={[styles.expiryDate, { color: cfg.color }]}>{doc.expiryDate}</Text>
                    <Text style={[styles.daysLeft, { color: cfg.color }]}>
                      {days < 0 ? `${Math.abs(days)} days ago` : days === 0 ? 'Today!' : `${days} days`}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity style={styles.removeBtn} onPress={() => removeDoc(doc.id)}>
                  <Ionicons name="trash-outline" size={14} color={theme.textSub} />
                  <Text style={styles.removeText}>Remove</Text>
                </TouchableOpacity>
              </View>
            );
          })
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Add Document Modal */}
      <Modal visible={addModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setAddModal(false)}>
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setAddModal(false)}>
              <Ionicons name="close" size={24} color={theme.text} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Add Document</Text>
            <View style={{ width: 24 }} />
          </View>

          <ScrollView contentContainerStyle={styles.modalBody}>
            <Text style={styles.fieldLabel}>Document Type</Text>
            <View style={styles.typeRow}>
              {DOC_TYPES.map(t => (
                <TouchableOpacity
                  key={t} style={[styles.typeChip, form.type === t && styles.typeChipActive]}
                  onPress={() => setForm(f => ({ ...f, type: t }))}
                >
                  <Text style={[styles.typeChipText, form.type === t && styles.typeChipTextActive]}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {[
              { label: 'Document Holder Name', key: 'holder' as const, placeholder: 'e.g. John Smith' },
              { label: 'Issuing Country', key: 'country' as const, placeholder: 'e.g. United Kingdom' },
              { label: 'Document Number', key: 'docNumber' as const, placeholder: 'e.g. 123456789' },
              { label: 'Expiry Date (YYYY-MM-DD)', key: 'expiryDate' as const, placeholder: 'e.g. 2028-06-15' },
            ].map(f => (
              <View key={f.key}>
                <Text style={styles.fieldLabel}>{f.label}</Text>
                <TextInput
                  style={styles.fieldInput}
                  value={form[f.key]}
                  onChangeText={v => setForm(prev => ({ ...prev, [f.key]: v }))}
                  placeholder={f.placeholder}
                  placeholderTextColor={theme.placeholder}
                />
              </View>
            ))}

            <TouchableOpacity style={styles.saveBtn} onPress={addDoc} disabled={saving}>
              {saving ? <ActivityIndicator color="white" size="small" /> : <Text style={styles.saveBtnText}>Save Document</Text>}
            </TouchableOpacity>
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
    addBtn: { width: 36, height: 36, justifyContent: 'center', alignItems: 'flex-end' },
    body: { padding: 16 },
    summaryRow: { flexDirection: 'row', gap: 10, marginBottom: 14, flexWrap: 'wrap' },
    summaryCard: { borderRadius: 12, borderWidth: 1, paddingVertical: 10, paddingHorizontal: 14, alignItems: 'center', minWidth: 70 },
    summaryNum: { fontSize: 22, fontWeight: '800' },
    summaryLabel: { fontSize: 11, fontWeight: '600', marginTop: 2 },
    tipCard: {
      flexDirection: 'row', gap: 10, backgroundColor: '#EFF6FF',
      borderRadius: 12, padding: 14, marginBottom: 16, alignItems: 'flex-start',
    },
    tipText: { flex: 1, fontSize: 13, color: '#1E3A5F', lineHeight: 19 },
    empty: { alignItems: 'center', paddingTop: 48 },
    emptyTitle: { fontSize: 18, fontWeight: '700', color: t.text, marginTop: 16, marginBottom: 8 },
    emptySub: { fontSize: 14, color: t.textSub, textAlign: 'center', lineHeight: 21, marginBottom: 24 },
    emptyBtn: { backgroundColor: '#0066CC', borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12 },
    emptyBtnText: { color: 'white', fontWeight: '700', fontSize: 15 },
    docCard: {
      backgroundColor: t.card, borderRadius: 14, padding: 14, marginBottom: 12,
      borderWidth: 1, borderColor: t.border,
    },
    docTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
    docLeft: { flex: 1, gap: 3 },
    docTypeRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 2 },
    docType: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
    docCountry: { fontSize: 16, fontWeight: '800', color: t.text },
    docHolder: { fontSize: 13, color: t.text },
    docNumber: { fontSize: 12, color: t.textSub },
    docRight: { alignItems: 'flex-end', gap: 4 },
    statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
    statusText: { fontSize: 11, fontWeight: '700' },
    expiryLabel: { fontSize: 11, color: t.textSub },
    expiryDate: { fontSize: 14, fontWeight: '700' },
    daysLeft: { fontSize: 12, fontWeight: '600' },
    removeBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' },
    removeText: { fontSize: 12, color: t.textSub },
    modal: { flex: 1, backgroundColor: t.background },
    modalHeader: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      padding: 16, borderBottomWidth: 1, borderBottomColor: t.border,
    },
    modalTitle: { fontSize: 17, fontWeight: '700', color: t.text },
    modalBody: { padding: 16 },
    fieldLabel: { fontSize: 13, fontWeight: '600', color: t.textSub, marginBottom: 6, marginTop: 14 },
    fieldInput: {
      backgroundColor: t.card, borderRadius: 12, borderWidth: 1, borderColor: t.border,
      paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: t.text,
    },
    typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    typeChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, backgroundColor: t.card, borderWidth: 1, borderColor: t.border },
    typeChipActive: { backgroundColor: '#0066CC', borderColor: '#0066CC' },
    typeChipText: { fontSize: 13, fontWeight: '600', color: t.textSub },
    typeChipTextActive: { color: 'white' },
    saveBtn: {
      backgroundColor: '#0066CC', borderRadius: 14, padding: 16,
      alignItems: 'center', marginTop: 28,
    },
    saveBtnText: { color: 'white', fontWeight: '700', fontSize: 16 },
  });
}
