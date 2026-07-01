import React, { useState, useCallback, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator, Modal, Share, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { io, Socket } from 'socket.io-client';
import { api } from '../lib/api';
import DatePicker from '../components/DatePicker';

const BACKEND_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';
const STATUS_COLORS: Record<string, string> = { planning: '#F59E0B', voting: '#8B5CF6', booked: '#10B981', completed: '#6B7280', cancelled: '#EF4444' };

export default function GroupTripScreen({ navigation }: any) {
  const [trips, setTrips] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [createModal, setCreateModal] = useState(false);
  const [joinModal, setJoinModal] = useState(false);
  const [name, setName] = useState('');
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [budget, setBudget] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [saving, setSaving] = useState(false);
  const [liveIndicator, setLiveIndicator] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const socket = io(BACKEND_URL, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('member-joined', (data: { tripId: string; memberCount: number }) => {
      setTrips(prev => prev.map(t => t.id === data.tripId ? { ...t, member_count: String(data.memberCount) } : t));
      setLiveIndicator(true);
      setTimeout(() => setLiveIndicator(false), 3000);
    });

    socket.on('trip-created', () => {
      load();
    });

    return () => { socket.disconnect(); };
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/api/group-trips');
      const loadedTrips = res.data?.data?.group_trips || [];
      setTrips(loadedTrips);
      // Join socket rooms for all trips to receive live updates
      loadedTrips.forEach((t: any) => socketRef.current?.emit('join-trip', t.id));
    } catch (e) { console.error(e); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const createTrip = async () => {
    if (!name.trim()) { Alert.alert('Error', 'Trip name is required'); return; }
    setSaving(true);
    try {
      const res = await api.post('/api/group-trips', { name: name.trim(), destination: destination.trim() || null, start_date: startDate || null, end_date: endDate || null, budget: parseFloat(budget) || 0 });
      if (res.data?.data?.group_trip) {
        const newTrip = res.data.data.group_trip;
        setTrips(prev => [newTrip, ...prev]);
        socketRef.current?.emit('join-trip', newTrip.id);
        setCreateModal(false);
        setName(''); setDestination(''); setStartDate(''); setEndDate(''); setBudget('');
      }
    } catch { Alert.alert('Error', 'Could not create trip'); }
    finally { setSaving(false); }
  };

  const joinTrip = async () => {
    if (!inviteCode.trim()) return;
    setSaving(true);
    try {
      const res = await api.post(`/api/group-trips/join/${inviteCode.trim()}`);
      if (res.data?.data?.group_trip) {
        const joined = res.data.data.group_trip;
        socketRef.current?.emit('join-trip', joined.id);
        load();
        setJoinModal(false);
        setInviteCode('');
      }
    } catch { Alert.alert('Invalid Code', 'No trip found with that invite code.'); }
    finally { setSaving(false); }
  };

  const shareInvite = (trip: any) => {
    Share.share({ message: `Join my group trip "${trip.name}" on TravelGenius! Use invite code: ${trip.invite_code}` });
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#0066CC" /></View>;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="chevron-back" size={22} color="#0066CC" /></TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Group Trips</Text>
          {liveIndicator && (
            <View style={styles.livePill}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>Live update</Text>
            </View>
          )}
        </View>
        <TouchableOpacity onPress={() => setJoinModal(true)} style={styles.joinBtn}>
          <Text style={styles.joinBtnText}>Join</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}>
        <View style={styles.content}>
          <TouchableOpacity style={styles.createCard} onPress={() => setCreateModal(true)}>
            <View style={styles.createIcon}><Ionicons name="people-outline" size={28} color="#0066CC" /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.createTitle}>Plan a Group Trip</Text>
              <Text style={styles.createSub}>Invite friends, vote on destinations, split costs</Text>
            </View>
            <Ionicons name="add-circle" size={28} color="#0066CC" />
          </TouchableOpacity>

          {trips.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="people-outline" size={56} color="#CBD5E1" />
              <Text style={styles.emptyTitle}>No group trips yet</Text>
              <Text style={styles.emptySub}>Create one above or join with an invite code</Text>
            </View>
          ) : (
            trips.map((trip: any) => (
              <View key={trip.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.tripName}>{trip.name}</Text>
                    {trip.destination && (
                      <View style={styles.destRow}>
                        <Ionicons name="location-outline" size={13} color="#64748B" />
                        <Text style={styles.dest}>{trip.destination}</Text>
                      </View>
                    )}
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: (STATUS_COLORS[trip.status] || '#6B7280') + '20' }]}>
                    <Text style={[styles.statusText, { color: STATUS_COLORS[trip.status] || '#6B7280' }]}>{trip.status}</Text>
                  </View>
                </View>

                <View style={styles.metaRow}>
                  <View style={styles.metaItem}>
                    <Ionicons name="people-outline" size={14} color="#64748B" />
                    <Text style={styles.metaText}>{trip.member_count || 1} member{trip.member_count !== '1' ? 's' : ''}</Text>
                  </View>
                  {trip.start_date && (
                    <View style={styles.metaItem}>
                      <Ionicons name="calendar-outline" size={14} color="#64748B" />
                      <Text style={styles.metaText}>{new Date(trip.start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</Text>
                    </View>
                  )}
                  {trip.budget > 0 && (
                    <View style={styles.metaItem}>
                      <Ionicons name="wallet-outline" size={14} color="#64748B" />
                      <Text style={styles.metaText}>${trip.budget}</Text>
                    </View>
                  )}
                </View>

                <View style={styles.cardActions}>
                  <TouchableOpacity style={styles.shareBtn} onPress={() => shareInvite(trip)}>
                    <Ionicons name="share-outline" size={16} color="#0066CC" />
                    <Text style={styles.shareBtnText}>Invite</Text>
                  </TouchableOpacity>
                  <View style={styles.inviteCodeBox}>
                    <Text style={styles.inviteLabel}>Code: </Text>
                    <Text style={styles.inviteCode}>{trip.invite_code}</Text>
                  </View>
                </View>
              </View>
            ))
          )}
        </View>
        <View style={{ height: 30 }} />
      </ScrollView>

      {/* Create Modal */}
      <Modal visible={createModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setCreateModal(false)}><Text style={styles.cancel}>Cancel</Text></TouchableOpacity>
            <Text style={styles.modalTitle}>New Group Trip</Text>
            <TouchableOpacity onPress={createTrip} disabled={saving}>
              {saving ? <ActivityIndicator size="small" color="#0066CC" /> : <Text style={styles.save}>Create</Text>}
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalBody}>
            {[
              { label: 'Trip Name *', value: name, setter: setName, placeholder: 'Weekend in Paris' },
              { label: 'Destination', value: destination, setter: setDestination, placeholder: 'Paris, France' },
            ].map(f => (
              <View key={f.label} style={styles.field}>
                <Text style={styles.fieldLabel}>{f.label}</Text>
                <TextInput style={styles.input} value={f.value} onChangeText={f.setter} placeholder={f.placeholder} placeholderTextColor="#9CA3AF" />
              </View>
            ))}
            <DatePicker label="Start Date" value={startDate} onChange={setStartDate} placeholder="Select start date" />
            <DatePicker label="End Date" value={endDate} onChange={setEndDate} placeholder="Select end date" minDate={startDate || undefined} />
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Budget ($)</Text>
              <TextInput style={styles.input} value={budget} onChangeText={setBudget} placeholder="2000" placeholderTextColor="#9CA3AF" keyboardType="number-pad" />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Join Modal */}
      <Modal visible={joinModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setJoinModal(false)}><Text style={styles.cancel}>Cancel</Text></TouchableOpacity>
            <Text style={styles.modalTitle}>Join a Trip</Text>
            <TouchableOpacity onPress={joinTrip} disabled={saving}>
              {saving ? <ActivityIndicator size="small" color="#0066CC" /> : <Text style={styles.save}>Join</Text>}
            </TouchableOpacity>
          </View>
          <View style={styles.modalBody}>
            <Text style={styles.fieldLabel}>Invite Code</Text>
            <TextInput style={styles.input} value={inviteCode} onChangeText={setInviteCode} placeholder="Enter invite code" placeholderTextColor="#9CA3AF" autoCapitalize="none" />
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#1E293B' },
  livePill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#D1FAE5', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, marginTop: 2 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#10B981' },
  liveText: { fontSize: 10, color: '#065F46', fontWeight: '600' },
  joinBtn: { backgroundColor: '#EFF6FF', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20 },
  joinBtnText: { color: '#0066CC', fontWeight: '700', fontSize: 14 },
  content: { padding: 16 },
  createCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', borderRadius: 16, padding: 18, marginBottom: 20, gap: 14, borderWidth: 2, borderColor: '#EFF6FF', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  createIcon: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#EFF6FF', justifyContent: 'center', alignItems: 'center' },
  createTitle: { fontSize: 16, fontWeight: 'bold', color: '#1E293B' },
  createSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
  empty: { alignItems: 'center', paddingTop: 60, gap: 10 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold', color: '#94A3B8' },
  emptySub: { fontSize: 14, color: '#CBD5E1', textAlign: 'center' },
  card: { backgroundColor: 'white', borderRadius: 16, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  tripName: { fontSize: 17, fontWeight: 'bold', color: '#1E293B' },
  destRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  dest: { fontSize: 13, color: '#64748B' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusText: { fontSize: 11, fontWeight: '600', textTransform: 'capitalize' },
  metaRow: { flexDirection: 'row', gap: 14, marginBottom: 14 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 12, color: '#64748B' },
  cardActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 12 },
  shareBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#EFF6FF', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  shareBtnText: { color: '#0066CC', fontWeight: '600', fontSize: 13 },
  inviteCodeBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  inviteLabel: { fontSize: 12, color: '#94A3B8' },
  inviteCode: { fontSize: 14, fontWeight: 'bold', color: '#1E293B', letterSpacing: 1 },
  modal: { flex: 1, backgroundColor: '#F8FAFC' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#E2E8F0', backgroundColor: 'white' },
  modalTitle: { fontSize: 17, fontWeight: 'bold', color: '#1E293B' },
  cancel: { fontSize: 16, color: '#64748B' },
  save: { fontSize: 16, color: '#0066CC', fontWeight: '700' },
  modalBody: { padding: 20 },
  field: { marginBottom: 18 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#475569', marginBottom: 8 },
  input: { backgroundColor: 'white', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, padding: 14, fontSize: 15, color: '#1E293B' },
});
