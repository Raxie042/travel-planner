import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../lib/api';
import DatePicker from '../components/DatePicker';
import SwipeableRow from '../components/SwipeableRow';
import { useToast } from '../contexts/ToastContext';

const DOC_TYPES = [
  { key: 'passport', label: 'Passport', icon: 'card-outline', color: '#3B82F6' },
  { key: 'visa', label: 'Visa', icon: 'document-text-outline', color: '#8B5CF6' },
  { key: 'ticket', label: 'Ticket', icon: 'airplane-outline', color: '#10B981' },
  { key: 'insurance', label: 'Insurance', icon: 'shield-checkmark-outline', color: '#F59E0B' },
  { key: 'hotel', label: 'Hotel', icon: 'home-outline', color: '#EF4444' },
  { key: 'id', label: 'ID Card', icon: 'person-outline', color: '#EC4899' },
  { key: 'other', label: 'Other', icon: 'folder-outline', color: '#6B7280' },
];

export default function DocumentsScreen({ navigation }: any) {
  const showToast = useToast();
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [addModal, setAddModal] = useState(false);
  const [viewModal, setViewModal] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<any>(null);
  const [type, setType] = useState('passport');
  const [name, setName] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/api/documents');
      setDocuments(res.data?.data?.documents || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const addDocument = async () => {
    if (!name.trim()) { showToast('Document name is required', 'error'); return; }
    setSaving(true);
    try {
      const res = await api.post('/api/documents', { type, name: name.trim(), content: notes.trim() || null, expires_at: expiresAt || null });
      if (res.data?.data?.document) {
        setDocuments(prev => [res.data.data.document, ...prev]);
        setAddModal(false);
        setName(''); setNotes(''); setExpiresAt(''); setType('passport');
        showToast(`"${name.trim()}" saved`, 'success');
      }
    } catch { showToast('Could not save document', 'error'); }
    finally { setSaving(false); }
  };

  const deleteDocument = async (id: string, docName: string) => {
    await api.delete(`/api/documents/${id}`).catch(() => {});
    setDocuments(prev => prev.filter(d => d.id !== id));
    setViewModal(false);
    showToast(`"${docName}" deleted`, 'success');
  };

  const openDoc = (doc: any) => {
    setSelectedDoc(doc);
    setViewModal(true);
  };

  const isExpiringSoon = (expiresAt: string) => {
    if (!expiresAt) return false;
    const days = (new Date(expiresAt).getTime() - Date.now()) / 86400000;
    return days < 90;
  };

  const isExpired = (expiresAt: string) => {
    if (!expiresAt) return false;
    return new Date(expiresAt) < new Date();
  };

  const daysUntilExpiry = (expiresAt: string) => {
    if (!expiresAt) return null;
    return Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 86400000);
  };

  const expiringSoonDocs = documents.filter(d => d.expires_at && !isExpired(d.expires_at) && isExpiringSoon(d.expires_at));
  const expiredDocs = documents.filter(d => d.expires_at && isExpired(d.expires_at));

  const grouped = DOC_TYPES.reduce((acc, t) => {
    const docs = documents.filter(d => d.type === t.key);
    if (docs.length > 0) acc[t.key] = docs;
    return acc;
  }, {} as Record<string, any[]>);

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#0066CC" /></View>;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="chevron-back" size={22} color="#0066CC" /></TouchableOpacity>
        <Text style={styles.headerTitle}>Travel Documents</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setAddModal(true)}>
          <Ionicons name="add" size={22} color="white" />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Quick type picker */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeScroll} contentContainerStyle={styles.typeContent}>
            {DOC_TYPES.map(t => (
              <TouchableOpacity key={t.key} style={[styles.typeChip, { backgroundColor: t.color + '15' }]} onPress={() => { setType(t.key); setAddModal(true); }}>
                <Ionicons name={t.icon as any} size={16} color={t.color} />
                <Text style={[styles.typeChipText, { color: t.color }]}>{t.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {expiredDocs.length > 0 && (
            <View style={styles.alertBanner}>
              <Ionicons name="alert-circle" size={18} color="white" />
              <Text style={styles.alertText}>{expiredDocs.length} document{expiredDocs.length > 1 ? 's' : ''} expired — renew before you travel</Text>
            </View>
          )}
          {expiredDocs.length === 0 && expiringSoonDocs.length > 0 && (
            <View style={styles.warnBanner}>
              <Ionicons name="warning" size={18} color="#92400E" />
              <Text style={styles.warnText}>{expiringSoonDocs.length} document{expiringSoonDocs.length > 1 ? 's' : ''} expiring within 90 days</Text>
            </View>
          )}

          {documents.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="folder-open-outline" size={56} color="#CBD5E1" />
              <Text style={styles.emptyTitle}>No documents stored</Text>
              <Text style={styles.emptySub}>Store your passport, visa, tickets and more in one place</Text>
              <TouchableOpacity style={styles.addFirstBtn} onPress={() => setAddModal(true)}>
                <Ionicons name="add" size={18} color="white" />
                <Text style={styles.addFirstText}>Add Document</Text>
              </TouchableOpacity>
            </View>
          ) : (
            Object.entries(grouped).map(([typeKey, docs]) => {
              const docType = DOC_TYPES.find(t => t.key === typeKey)!;
              return (
                <View key={typeKey} style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Ionicons name={docType.icon as any} size={16} color={docType.color} />
                    <Text style={styles.sectionTitle}>{docType.label}</Text>
                    <Text style={styles.sectionCount}>{docs.length}</Text>
                  </View>
                  {docs.map((doc: any) => (
                    <SwipeableRow key={doc.id} onDelete={() => deleteDocument(doc.id, doc.name)} deleteLabel="Delete">
                    <TouchableOpacity style={styles.docRow} onPress={() => openDoc(doc)}>
                      <View style={[styles.docIcon, { backgroundColor: docType.color + '15' }]}>
                        <Ionicons name={docType.icon as any} size={20} color={docType.color} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.docName}>{doc.name}</Text>
                        {doc.expires_at && (() => {
                          const days = daysUntilExpiry(doc.expires_at);
                          const expired = isExpired(doc.expires_at);
                          const soon = !expired && isExpiringSoon(doc.expires_at);
                          return (
                            <View style={styles.docExpiryRow}>
                              <Ionicons
                                name={expired ? 'alert-circle-outline' : soon ? 'warning-outline' : 'checkmark-circle-outline'}
                                size={12}
                                color={expired ? '#EF4444' : soon ? '#F59E0B' : '#10B981'}
                              />
                              <Text style={[styles.docExpiry, expired ? styles.expired : soon ? styles.expiringSoon : styles.valid]}>
                                {expired ? 'Expired' : days !== null && days < 365 ? `${days}d left` : 'Expires'} {new Date(doc.expires_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                              </Text>
                            </View>
                          );
                        })()}
                      </View>
                      <Ionicons name="chevron-forward" size={16} color="#CBD5E1" />
                    </TouchableOpacity>
                    </SwipeableRow>
                  ))}
                </View>
              );
            })
          )}
        </View>
        <View style={{ height: 30 }} />
      </ScrollView>

      {/* Add modal */}
      <Modal visible={addModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setAddModal(false)}><Text style={styles.cancel}>Cancel</Text></TouchableOpacity>
            <Text style={styles.modalTitle}>Add Document</Text>
            <TouchableOpacity onPress={addDocument} disabled={saving}>
              {saving ? <ActivityIndicator size="small" color="#0066CC" /> : <Text style={styles.save}>Save</Text>}
            </TouchableOpacity>
          </View>
          <ScrollView style={{ padding: 20 }}>
            <Text style={styles.fieldLabel}>Type</Text>
            <View style={styles.typeGrid}>
              {DOC_TYPES.map(t => (
                <TouchableOpacity key={t.key} style={[styles.typeOption, type === t.key && { backgroundColor: t.color, borderColor: t.color }]} onPress={() => setType(t.key)}>
                  <Ionicons name={t.icon as any} size={18} color={type === t.key ? 'white' : t.color} />
                  <Text style={[styles.typeOptionText, type === t.key && { color: 'white' }]}>{t.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={{ marginBottom: 16 }}>
              <Text style={styles.fieldLabel}>Document Name</Text>
              <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="e.g. John Doe Passport" placeholderTextColor="#9CA3AF" />
            </View>
            <DatePicker
              label="Expiry Date (optional)"
              value={expiresAt}
              onChange={setExpiresAt}
              placeholder="Select expiry date"
            />
            <View style={{ marginBottom: 16 }}>
              <Text style={styles.fieldLabel}>Notes (optional)</Text>
              <TextInput style={[styles.input, { height: 80, textAlignVertical: 'top' }]} value={notes} onChangeText={setNotes} placeholder="Document number, issuing country..." placeholderTextColor="#9CA3AF" multiline />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* View modal */}
      {selectedDoc && (
        <Modal visible={viewModal} animationType="slide" presentationStyle="pageSheet">
          <SafeAreaView style={styles.modal}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setViewModal(false)}><Text style={styles.cancel}>Close</Text></TouchableOpacity>
              <Text style={styles.modalTitle}>{selectedDoc.name}</Text>
              <TouchableOpacity onPress={() => deleteDocument(selectedDoc.id, selectedDoc.name)}><Ionicons name="trash-outline" size={20} color="#EF4444" /></TouchableOpacity>
            </View>
            <View style={{ padding: 20 }}>
              {[
                { label: 'Type', value: DOC_TYPES.find(t => t.key === selectedDoc.type)?.label },
                { label: 'Expires', value: selectedDoc.expires_at ? new Date(selectedDoc.expires_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'No expiry' },
                { label: 'Added', value: new Date(selectedDoc.created_at).toLocaleDateString() },
                ...(selectedDoc.content ? [{ label: 'Notes', value: selectedDoc.content }] : []),
              ].map(row => (
                <View key={row.label} style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{row.label}</Text>
                  <Text style={styles.detailValue}>{row.value}</Text>
                </View>
              ))}
            </View>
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
  content: { padding: 16 },
  typeScroll: { maxHeight: 52, marginBottom: 16 },
  typeContent: { gap: 8, alignItems: 'center' },
  typeChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  typeChipText: { fontSize: 12, fontWeight: '600' },
  empty: { alignItems: 'center', paddingTop: 60, gap: 12 },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', color: '#94A3B8' },
  emptySub: { fontSize: 14, color: '#CBD5E1', textAlign: 'center', lineHeight: 20 },
  addFirstBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#0066CC', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, marginTop: 8 },
  addFirstText: { color: 'white', fontWeight: 'bold', fontSize: 15 },
  section: { backgroundColor: 'white', borderRadius: 16, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  sectionTitle: { fontSize: 15, fontWeight: 'bold', color: '#1E293B', flex: 1 },
  sectionCount: { fontSize: 13, color: '#94A3B8' },
  docRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F8FAFC' },
  docIcon: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  docName: { fontSize: 14, fontWeight: '600', color: '#1E293B' },
  docExpiryRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 },
  docExpiry: { fontSize: 12 },
  expired: { color: '#EF4444' },
  expiringSoon: { color: '#F59E0B' },
  valid: { color: '#10B981' },
  modal: { flex: 1, backgroundColor: '#F8FAFC' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#E2E8F0', backgroundColor: 'white' },
  modalTitle: { fontSize: 17, fontWeight: 'bold', color: '#1E293B' },
  cancel: { fontSize: 16, color: '#64748B' },
  save: { fontSize: 16, color: '#0066CC', fontWeight: '700' },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#475569', marginBottom: 8 },
  input: { backgroundColor: 'white', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, padding: 12, fontSize: 15, color: '#1E293B' },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  typeOption: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1.5, borderColor: '#E2E8F0', backgroundColor: 'white' },
  typeOptionText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  detailRow: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  detailLabel: { fontSize: 12, color: '#94A3B8', marginBottom: 4 },
  detailValue: { fontSize: 15, color: '#1E293B', fontWeight: '500' },
  alertBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#EF4444', borderRadius: 12, padding: 12, marginBottom: 10 },
  alertText: { flex: 1, fontSize: 13, color: 'white', fontWeight: '600' },
  warnBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FEF3C7', borderRadius: 12, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: '#FCD34D' },
  warnText: { flex: 1, fontSize: 13, color: '#92400E', fontWeight: '600' },
});
