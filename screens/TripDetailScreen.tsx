import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, Modal, RefreshControl, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { api } from '../lib/api';
import DatePicker from '../components/DatePicker';
import { getDestinationImage } from '../lib/imageUtils';

const STATUS_COLORS: Record<string, string> = {
  planning: '#F59E0B',
  confirmed: '#10B981',
  ongoing: '#3B82F6',
  completed: '#6B7280',
};

export default function TripDetailScreen({ route, navigation }: any) {
  const { tripId } = route.params;
  const [trip, setTrip] = useState<any>(null);
  const [itinerary, setItinerary] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'itinerary' | 'bookings' | 'budget' | 'journal' | 'checklist'>('overview');
  const [weather, setWeather] = useState<any>(null);

  // Edit trip modal
  const [editModal, setEditModal] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDestination, setEditDestination] = useState('');
  const [editStartDate, setEditStartDate] = useState('');
  const [editEndDate, setEditEndDate] = useState('');
  const [editBudget, setEditBudget] = useState('');
  const [editTravelers, setEditTravelers] = useState('');
  const [editStatus, setEditStatus] = useState('');
  const [saving, setSaving] = useState(false);

  // Add activity modal
  const [activityModal, setActivityModal] = useState(false);
  const [actDay, setActDay] = useState('1');
  const [actActivity, setActActivity] = useState('');
  const [actLocation, setActLocation] = useState('');
  const [actStartTime, setActStartTime] = useState('');
  const [actDesc, setActDesc] = useState('');
  const [addingActivity, setAddingActivity] = useState(false);

  const load = useCallback(async () => {
    try {
      const [tripRes, itinRes, bookRes] = await Promise.all([
        api.get(`/api/trips/${tripId}`),
        api.get(`/api/trips/${tripId}/itinerary`),
        api.get(`/api/bookings?trip_id=${tripId}`),
      ]);
      const loadedTrip = tripRes.data?.data?.trip;
      if (loadedTrip) {
        setTrip(loadedTrip);
        if (loadedTrip.destination) {
          api.get(`/api/utility/weather/${encodeURIComponent(loadedTrip.destination)}`)
            .then(r => { if (r.data?.data) setWeather(r.data.data); })
            .catch(() => {});
        }
      }
      if (itinRes.data?.data?.itinerary) setItinerary(itinRes.data.data.itinerary);
      if (bookRes.data?.data?.bookings) setBookings(bookRes.data.data.bookings);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [tripId]);

  useEffect(() => { load(); }, [load]);

  const openEdit = () => {
    if (!trip) return;
    setEditName(trip.name || '');
    setEditDestination(trip.destination || '');
    setEditStartDate(trip.start_date ? trip.start_date.split('T')[0] : '');
    setEditEndDate(trip.end_date ? trip.end_date.split('T')[0] : '');
    setEditBudget(String(trip.budget || ''));
    setEditTravelers(String(trip.travelers || ''));
    setEditStatus(trip.status || 'planning');
    setEditModal(true);
  };

  const saveTrip = async () => {
    if (!editName.trim() || !editDestination.trim()) {
      Alert.alert('Error', 'Name and destination are required');
      return;
    }
    setSaving(true);
    const res = await api.put(`/api/trips/${tripId}`, {
      name: editName.trim(),
      destination: editDestination.trim(),
      start_date: editStartDate || null,
      end_date: editEndDate || null,
      budget: parseFloat(editBudget) || 0,
      travelers: parseInt(editTravelers) || 1,
      status: editStatus,
    });
    setSaving(false);
    if (res.error) { Alert.alert('Error', res.error.message); return; }
    setEditModal(false);
    load();
  };

  const deleteTrip = () => {
    Alert.alert('Delete Trip', 'This will permanently delete this trip and all its data.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          const res = await api.delete(`/api/trips/${tripId}`);
          if (res.error) { Alert.alert('Error', res.error.message); return; }
          navigation.goBack();
        },
      },
    ]);
  };

  const addActivity = async () => {
    if (!actActivity.trim()) { Alert.alert('Error', 'Activity name is required'); return; }
    setAddingActivity(true);
    const res = await api.post(`/api/trips/${tripId}/itinerary`, {
      day_number: parseInt(actDay) || 1,
      activity: actActivity.trim(),
      location: actLocation.trim() || null,
      start_time: actStartTime.trim() || null,
      description: actDesc.trim() || null,
    });
    setAddingActivity(false);
    if (res.error) { Alert.alert('Error', res.error.message); return; }
    setActivityModal(false);
    setActActivity(''); setActLocation(''); setActStartTime(''); setActDesc(''); setActDay('1');
    load();
  };

  const deleteActivity = (id: string) => {
    Alert.alert('Remove Activity', 'Remove this from the itinerary?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove', style: 'destructive', onPress: async () => {
          await api.delete(`/api/trips/${tripId}/itinerary/${id}`);
          load();
        },
      },
    ]);
  };

  const tripDays = () => {
    if (!trip?.start_date || !trip?.end_date) return null;
    const diff = (new Date(trip.end_date).getTime() - new Date(trip.start_date).getTime()) / 86400000;
    return Math.round(diff);
  };

  const daysUntil = () => {
    if (!trip?.start_date) return null;
    const diff = (new Date(trip.start_date).getTime() - Date.now()) / 86400000;
    return Math.round(diff);
  };

  const groupedItinerary = itinerary.reduce((acc: any, item: any) => {
    const day = item.day_number;
    if (!acc[day]) acc[day] = [];
    acc[day].push(item);
    return acc;
  }, {});

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0066CC" />
      </View>
    );
  }

  if (!trip) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Trip not found</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const statusColor = STATUS_COLORS[trip.status] || '#6B7280';
  const days = tripDays();
  const until = daysUntil();

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBack}>
          <Ionicons name="chevron-back" size={22} color="#0066CC" />
          <Text style={styles.headerBackText}>Trips</Text>
        </TouchableOpacity>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={openEdit} style={styles.headerAction}>
            <Ionicons name="create-outline" size={22} color="#0066CC" />
          </TouchableOpacity>
          <TouchableOpacity onPress={deleteTrip} style={styles.headerAction}>
            <Ionicons name="trash-outline" size={22} color="#EF4444" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
      >
        {/* Hero */}
        <View style={styles.hero}>
          <Image
            source={{ uri: getDestinationImage(trip.destination, 800, 320) }}
            style={styles.heroBgImage}
            resizeMode="cover"
          />
          <View style={styles.heroBgOverlay} />
          <View style={[styles.statusBadge, { backgroundColor: 'rgba(255,255,255,0.2)', alignSelf: 'flex-start', marginBottom: 10 }]}>
            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
            <Text style={[styles.statusText, { color: 'white' }]}>{trip.status}</Text>
          </View>
          <Text style={styles.tripName}>{trip.name}</Text>
          <View style={styles.destinationRow}>
            <Ionicons name="location" size={16} color="#0066CC" />
            <Text style={styles.destination}>{trip.destination}</Text>
          </View>

          {/* Stats row */}
          <View style={styles.statsRow}>
            {until !== null && (
              <View style={styles.statCard}>
                <Text style={styles.statNum}>{until > 0 ? until : until === 0 ? 'Today!' : 'Ongoing'}</Text>
                <Text style={styles.statLabel}>{until > 0 ? 'days away' : until === 0 ? '' : 'days ago'}</Text>
              </View>
            )}
            {days !== null && (
              <View style={styles.statCard}>
                <Text style={styles.statNum}>{days}</Text>
                <Text style={styles.statLabel}>nights</Text>
              </View>
            )}
            <View style={styles.statCard}>
              <Text style={styles.statNum}>{trip.travelers || 1}</Text>
              <Text style={styles.statLabel}>travelers</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNum}>${Number(trip.budget || 0).toLocaleString()}</Text>
              <Text style={styles.statLabel}>budget</Text>
            </View>
          </View>

          {trip.start_date && (
            <View style={styles.datesRow}>
              <Ionicons name="calendar-outline" size={14} color="#666" />
              <Text style={styles.dates}>
                {new Date(trip.start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                {trip.end_date && ` → ${new Date(trip.end_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`}
              </Text>
            </View>
          )}
        </View>

        {/* Weather Strip */}
        {weather && (
          <View style={styles.weatherStrip}>
            <Ionicons name="partly-sunny-outline" size={26} color="#3B82F6" />
            <View style={{ flex: 1 }}>
              <Text style={styles.weatherTemp}>{weather.temperature_c}°C · {weather.condition}</Text>
              <Text style={styles.weatherSub}>{trip.destination} · Feels like {weather.feels_like_c}°C · {weather.humidity}% humidity</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Ionicons name="speedometer-outline" size={14} color="#64748B" />
              <Text style={styles.weatherWind}>{weather.wind_kph} km/h</Text>
            </View>
          </View>
        )}

        {/* Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroll} contentContainerStyle={styles.tabs}>
          {(['overview', 'itinerary', 'bookings', 'budget', 'journal', 'checklist'] as const).map(tab => (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, activeTab === tab && styles.tabActive]}
              onPress={() => setActiveTab(tab)}
            >
              <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
                {tab === 'itinerary' && itinerary.length > 0 && ` (${itinerary.length})`}
                {tab === 'bookings' && bookings.length > 0 && ` (${bookings.length})`}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Trip Summary</Text>
            <View style={styles.overviewGrid}>
              <View style={styles.overviewItem}>
                <Ionicons name="location-outline" size={20} color="#0066CC" />
                <Text style={styles.overviewLabel}>Destination</Text>
                <Text style={styles.overviewValue}>{trip.destination}</Text>
              </View>
              <View style={styles.overviewItem}>
                <Ionicons name="people-outline" size={20} color="#0066CC" />
                <Text style={styles.overviewLabel}>Travelers</Text>
                <Text style={styles.overviewValue}>{trip.travelers || 1}</Text>
              </View>
              <View style={styles.overviewItem}>
                <Ionicons name="wallet-outline" size={20} color="#0066CC" />
                <Text style={styles.overviewLabel}>Budget</Text>
                <Text style={styles.overviewValue}>${Number(trip.budget || 0).toLocaleString()}</Text>
              </View>
              {days && (
                <View style={styles.overviewItem}>
                  <Ionicons name="time-outline" size={20} color="#0066CC" />
                  <Text style={styles.overviewLabel}>Duration</Text>
                  <Text style={styles.overviewValue}>{days} nights</Text>
                </View>
              )}
            </View>
            <TouchableOpacity style={styles.planBtn} onPress={() => navigation.navigate('Recommendations', { tripId })}>
              <MaterialIcons name="auto-awesome" size={18} color="white" />
              <Text style={styles.planBtnText}>Get AI Recommendations</Text>
            </TouchableOpacity>
          </View>
        )}

        {activeTab === 'itinerary' && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Itinerary</Text>
              <TouchableOpacity onPress={() => setActivityModal(true)} style={styles.addBtn}>
                <Ionicons name="add" size={18} color="white" />
                <Text style={styles.addBtnText}>Add</Text>
              </TouchableOpacity>
            </View>
            {Object.keys(groupedItinerary).length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="calendar-outline" size={40} color="#CBD5E1" />
                <Text style={styles.emptyTitle}>No activities yet</Text>
                <Text style={styles.emptyText}>Tap Add to build your itinerary day by day</Text>
              </View>
            ) : (
              Object.keys(groupedItinerary).sort((a, b) => Number(a) - Number(b)).map(day => (
                <View key={day} style={styles.dayGroup}>
                  <Text style={styles.dayLabel}>Day {day}</Text>
                  {groupedItinerary[day].map((item: any) => (
                    <View key={item.id} style={styles.activityItem}>
                      <View style={styles.activityDot} />
                      <View style={styles.activityContent}>
                        <Text style={styles.activityName}>{item.activity}</Text>
                        {item.location && (
                          <View style={styles.activityMeta}>
                            <Ionicons name="location-outline" size={12} color="#666" />
                            <Text style={styles.activityMetaText}>{item.location}</Text>
                          </View>
                        )}
                        {item.start_time && (
                          <View style={styles.activityMeta}>
                            <Ionicons name="time-outline" size={12} color="#666" />
                            <Text style={styles.activityMetaText}>{item.start_time}</Text>
                          </View>
                        )}
                        {item.description && (
                          <Text style={styles.activityDesc}>{item.description}</Text>
                        )}
                      </View>
                      <TouchableOpacity onPress={() => deleteActivity(item.id)} style={styles.deleteBtn}>
                        <Ionicons name="close-circle-outline" size={20} color="#EF4444" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              ))
            )}
          </View>
        )}

        {activeTab === 'bookings' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Bookings</Text>
            {bookings.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="receipt-outline" size={40} color="#CBD5E1" />
                <Text style={styles.emptyTitle}>No bookings yet</Text>
                <Text style={styles.emptyText}>Your confirmed bookings for this trip will appear here</Text>
              </View>
            ) : (
              bookings.map((b: any) => (
                <View key={b.id} style={styles.bookingCard}>
                  <View style={styles.bookingHeader}>
                    <Text style={styles.bookingProvider}>{b.provider}</Text>
                    <View style={[styles.bookingStatus, { backgroundColor: b.status === 'confirmed' ? '#D1FAE5' : '#FEF3C7' }]}>
                      <Text style={[styles.bookingStatusText, { color: b.status === 'confirmed' ? '#065F46' : '#92400E' }]}>
                        {b.status}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.bookingRef}>Ref: {b.reference}</Text>
                  <Text style={styles.bookingAmount}>${Number(b.amount).toLocaleString()} {b.currency}</Text>
                </View>
              ))
            )}
          </View>
        )}

        {activeTab === 'budget' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Budget</Text>
            <View style={styles.overviewGrid}>
              <View style={styles.overviewItem}>
                <Ionicons name="wallet-outline" size={20} color="#0066CC" />
                <Text style={styles.overviewLabel}>Total Budget</Text>
                <Text style={styles.overviewValue}>${Number(trip.budget || 0).toLocaleString()}</Text>
              </View>
              <View style={styles.overviewItem}>
                <Ionicons name="people-outline" size={20} color="#0066CC" />
                <Text style={styles.overviewLabel}>Per Person</Text>
                <Text style={styles.overviewValue}>
                  ${trip.budget && trip.travelers ? Math.round(Number(trip.budget) / Number(trip.travelers)).toLocaleString() : '—'}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.planBtn}
              onPress={() => navigation.navigate('BudgetTracker', {
                tripId: trip.id,
                tripName: trip.name,
                tripBudget: trip.budget,
              })}
            >
              <Ionicons name="receipt-outline" size={18} color="white" />
              <Text style={styles.planBtnText}>Track Expenses</Text>
            </TouchableOpacity>
          </View>
        )}

        {activeTab === 'journal' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Travel Journal</Text>
            <Text style={[styles.overviewLabel, { marginBottom: 16 }]}>Document your memories and experiences day by day</Text>
            <TouchableOpacity
              style={styles.planBtn}
              onPress={() => navigation.navigate('TripJournal', { tripId: trip.id, tripName: trip.name })}
            >
              <Ionicons name="book-outline" size={18} color="white" />
              <Text style={styles.planBtnText}>Open Journal</Text>
            </TouchableOpacity>
          </View>
        )}

        {activeTab === 'checklist' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Pre-trip Checklist</Text>
            <Text style={[styles.overviewLabel, { marginBottom: 16 }]}>Everything you need to do before you go</Text>
            <TouchableOpacity
              style={styles.planBtn}
              onPress={() => navigation.navigate('TripChecklist', { tripId: trip.id, tripName: trip.name, destination: trip.destination })}
            >
              <Ionicons name="checkbox-outline" size={18} color="white" />
              <Text style={styles.planBtnText}>Open Checklist</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Edit Trip Modal */}
      <Modal visible={editModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setEditModal(false)}>
              <Text style={styles.modalCancel}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Edit Trip</Text>
            <TouchableOpacity onPress={saveTrip} disabled={saving}>
              {saving ? <ActivityIndicator size="small" color="#0066CC" /> : <Text style={styles.modalSave}>Save</Text>}
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalBody}>
            {[
              { label: 'Trip Name', value: editName, setter: setEditName, placeholder: 'e.g. Summer in Paris' },
              { label: 'Destination', value: editDestination, setter: setEditDestination, placeholder: 'e.g. Paris, France' },
            ].map(f => (
              <View key={f.label} style={styles.formField}>
                <Text style={styles.formLabel}>{f.label}</Text>
                <TextInput
                  style={styles.formInput}
                  value={f.value}
                  onChangeText={f.setter}
                  placeholder={f.placeholder}
                  placeholderTextColor="#999"
                />
              </View>
            ))}
            <View style={styles.formField}>
              <DatePicker
                label="Start Date"
                value={editStartDate}
                onChange={setEditStartDate}
                placeholder="Select start date"
              />
            </View>
            <View style={styles.formField}>
              <DatePicker
                label="End Date"
                value={editEndDate}
                onChange={setEditEndDate}
                placeholder="Select end date"
                minDate={editStartDate || undefined}
              />
            </View>
            {[
              { label: 'Budget ($)', value: editBudget, setter: setEditBudget, placeholder: '0', keyboard: 'numeric' as const },
              { label: 'Travelers', value: editTravelers, setter: setEditTravelers, placeholder: '1', keyboard: 'numeric' as const },
            ].map(f => (
              <View key={f.label} style={styles.formField}>
                <Text style={styles.formLabel}>{f.label}</Text>
                <TextInput
                  style={styles.formInput}
                  value={f.value}
                  onChangeText={f.setter}
                  placeholder={f.placeholder}
                  placeholderTextColor="#999"
                  keyboardType={f.keyboard || 'default'}
                />
              </View>
            ))}
            <View style={styles.formField}>
              <Text style={styles.formLabel}>Status</Text>
              <View style={styles.statusRow}>
                {['planning', 'confirmed', 'ongoing', 'completed'].map(s => (
                  <TouchableOpacity
                    key={s}
                    style={[styles.statusChip, editStatus === s && { backgroundColor: STATUS_COLORS[s] }]}
                    onPress={() => setEditStatus(s)}
                  >
                    <Text style={[styles.statusChipText, editStatus === s && { color: 'white' }]}>{s}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Add Activity Modal */}
      <Modal visible={activityModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setActivityModal(false)}>
              <Text style={styles.modalCancel}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Add Activity</Text>
            <TouchableOpacity onPress={addActivity} disabled={addingActivity}>
              {addingActivity ? <ActivityIndicator size="small" color="#0066CC" /> : <Text style={styles.modalSave}>Add</Text>}
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalBody}>
            {[
              { label: 'Day Number', value: actDay, setter: setActDay, placeholder: '1', keyboard: 'numeric' as const },
              { label: 'Activity *', value: actActivity, setter: setActActivity, placeholder: 'e.g. Visit Eiffel Tower' },
              { label: 'Location', value: actLocation, setter: setActLocation, placeholder: 'e.g. Champ de Mars' },
              { label: 'Start Time', value: actStartTime, setter: setActStartTime, placeholder: 'e.g. 09:00' },
              { label: 'Notes', value: actDesc, setter: setActDesc, placeholder: 'Optional notes...' },
            ].map(f => (
              <View key={f.label} style={styles.formField}>
                <Text style={styles.formLabel}>{f.label}</Text>
                <TextInput
                  style={styles.formInput}
                  value={f.value}
                  onChangeText={f.setter}
                  placeholder={f.placeholder}
                  placeholderTextColor="#999"
                  keyboardType={f.keyboard || 'default'}
                />
              </View>
            ))}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorText: { fontSize: 16, color: '#666', marginBottom: 16 },
  backBtn: { backgroundColor: '#0066CC', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8 },
  backBtnText: { color: 'white', fontWeight: '600' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  headerBack: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  headerBackText: { color: '#0066CC', fontSize: 16, fontWeight: '500' },
  headerActions: { flexDirection: 'row', gap: 8 },
  headerAction: { padding: 8, backgroundColor: 'white', borderRadius: 8, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
  hero: { marginHorizontal: 16, borderRadius: 16, padding: 20, marginBottom: 16, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 10, elevation: 5 },
  heroBgImage: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  heroBgOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(15,23,42,0.62)', borderRadius: 16 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, marginBottom: 10 },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 12, fontWeight: '600', textTransform: 'capitalize' },
  tripName: { fontSize: 24, fontWeight: 'bold', color: 'white', marginBottom: 6 },
  destinationRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 16 },
  destination: { fontSize: 15, color: 'rgba(255,255,255,0.9)', fontWeight: '500' },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  statCard: { flex: 1, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 10, padding: 10, alignItems: 'center' },
  statNum: { fontSize: 16, fontWeight: 'bold', color: 'white' },
  statLabel: { fontSize: 11, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  datesRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dates: { fontSize: 13, color: 'rgba(255,255,255,0.8)' },
  tabsScroll: { marginHorizontal: 16, marginBottom: 16 },
  tabs: { flexDirection: 'row', backgroundColor: 'white', borderRadius: 12, padding: 4, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  tabActive: { backgroundColor: '#0066CC' },
  tabText: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  tabTextActive: { color: 'white' },
  section: { backgroundColor: 'white', marginHorizontal: 16, borderRadius: 16, padding: 20, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, elevation: 2 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#1E293B', marginBottom: 16 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#0066CC', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  addBtnText: { color: 'white', fontSize: 13, fontWeight: '600' },
  overviewGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 20 },
  overviewItem: { width: '47%', backgroundColor: '#F8FAFC', borderRadius: 12, padding: 14, alignItems: 'center', gap: 6 },
  overviewLabel: { fontSize: 12, color: '#64748B' },
  overviewValue: { fontSize: 15, fontWeight: 'bold', color: '#1E293B', textAlign: 'center' },
  planBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#0066CC', borderRadius: 12, paddingVertical: 14 },
  planBtnText: { color: 'white', fontSize: 15, fontWeight: 'bold' },
  emptyState: { alignItems: 'center', paddingVertical: 32 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: '#94A3B8', marginTop: 12, marginBottom: 4 },
  emptyText: { fontSize: 13, color: '#CBD5E1', textAlign: 'center' },
  dayGroup: { marginBottom: 20 },
  dayLabel: { fontSize: 13, fontWeight: '700', color: '#0066CC', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 },
  activityItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 12 },
  activityDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#0066CC', marginTop: 5 },
  activityContent: { flex: 1 },
  activityName: { fontSize: 15, fontWeight: '600', color: '#1E293B', marginBottom: 4 },
  activityMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 2 },
  activityMetaText: { fontSize: 12, color: '#64748B' },
  activityDesc: { fontSize: 13, color: '#94A3B8', marginTop: 4 },
  deleteBtn: { padding: 4 },
  bookingCard: { backgroundColor: '#F8FAFC', borderRadius: 12, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#E2E8F0' },
  bookingHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  bookingProvider: { fontSize: 15, fontWeight: '600', color: '#1E293B' },
  bookingStatus: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  bookingStatusText: { fontSize: 11, fontWeight: '600', textTransform: 'capitalize' },
  bookingRef: { fontSize: 13, color: '#64748B', marginBottom: 4 },
  bookingAmount: { fontSize: 16, fontWeight: 'bold', color: '#0066CC' },
  modal: { flex: 1, backgroundColor: '#F8FAFC' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#E2E8F0', backgroundColor: 'white' },
  modalTitle: { fontSize: 17, fontWeight: 'bold', color: '#1E293B' },
  modalCancel: { fontSize: 16, color: '#64748B' },
  modalSave: { fontSize: 16, color: '#0066CC', fontWeight: '600' },
  modalBody: { padding: 20 },
  formField: { marginBottom: 20 },
  formLabel: { fontSize: 13, fontWeight: '600', color: '#475569', marginBottom: 8 },
  formInput: { backgroundColor: 'white', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, padding: 14, fontSize: 15, color: '#1E293B' },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  statusChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: '#E2E8F0' },
  statusChipText: { fontSize: 13, fontWeight: '500', color: '#475569', textTransform: 'capitalize' },
  weatherStrip: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#EFF6FF', marginHorizontal: 16, borderRadius: 14, padding: 14, marginBottom: 16, gap: 12, borderWidth: 1, borderColor: '#BFDBFE' },
  weatherIcon: { fontSize: 28 },
  weatherTemp: { fontSize: 14, fontWeight: '600', color: '#1E3A5F' },
  weatherSub: { fontSize: 12, color: '#3B82F6', marginTop: 2 },
  weatherWind: { fontSize: 12, color: '#64748B' },
});
