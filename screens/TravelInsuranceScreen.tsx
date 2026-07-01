import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme, ThemeColors } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';

const PLANS = [
  {
    id: 'basic', name: 'Basic Cover', price: 19, color: '#10B981', bg: '#ECFDF5',
    features: ['Trip cancellation up to $2,000', 'Medical emergencies up to $50k', 'Baggage loss up to $500', '24/7 emergency helpline'],
    notIncluded: ['Adventure sports', 'Pre-existing conditions'],
  },
  {
    id: 'standard', name: 'Standard Cover', price: 39, color: '#0066CC', bg: '#EFF6FF', recommended: true,
    features: ['Trip cancellation up to $10,000', 'Medical emergencies up to $250k', 'Baggage & valuables up to $2,500', 'Flight delay compensation $150/day', 'Adventure sports (low-risk)', '24/7 emergency helpline'],
    notIncluded: ['Pre-existing conditions'],
  },
  {
    id: 'premium', name: 'Premium Cover', price: 79, color: '#7C3AED', bg: '#F5F3FF',
    features: ['Trip cancellation up to $50,000', 'Medical emergencies: unlimited', 'Baggage & valuables up to $10,000', 'Flight delay compensation $300/day', 'All adventure & extreme sports', 'Pre-existing conditions covered', 'Cancel for any reason (75% refund)', '24/7 concierge service'],
    notIncluded: [],
  },
];

export default function TravelInsuranceScreen() {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const showToast = useToast();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [step, setStep] = useState<'details' | 'plans' | 'confirm'>('details');
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [travelers, setTravelers] = useState('1');
  const [selected, setSelected] = useState('standard');
  const [loading, setLoading] = useState(false);

  const plan = PLANS.find(p => p.id === selected)!;
  const numTravelers = parseInt(travelers) || 1;
  const days = (() => {
    if (!startDate || !endDate) return 7;
    const d = (new Date(endDate).getTime() - new Date(startDate).getTime()) / 86400000;
    return Math.max(1, Math.round(d));
  })();
  const totalPrice = (plan.price * numTravelers * (days / 7)).toFixed(2);

  const purchase = async () => {
    setLoading(true);
    await new Promise(r => setTimeout(r, 2000));
    setLoading(false);
    showToast('Insurance purchased! Policy emailed to you.', 'success');
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => step === 'details' ? navigation.goBack() : setStep(step === 'confirm' ? 'plans' : 'details')}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Travel Insurance</Text>
        <View style={{ width: 36 }} />
      </View>

      {/* Progress */}
      <View style={styles.progress}>
        {['details', 'plans', 'confirm'].map((s, i) => (
          <React.Fragment key={s}>
            <View style={[styles.progressStep, step === s && styles.progressStepActive, ['plans', 'confirm'].includes(step) && i === 0 && styles.progressStepDone, step === 'confirm' && i === 1 && styles.progressStepDone]}>
              <Text style={[styles.progressNum, (step === s || (['plans', 'confirm'].includes(step) && i === 0) || (step === 'confirm' && i === 1)) && { color: 'white' }]}>{i + 1}</Text>
            </View>
            {i < 2 && <View style={[styles.progressLine, i < (['details', 'plans', 'confirm'].indexOf(step)) && styles.progressLineDone]} />}
          </React.Fragment>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {step === 'details' && (
          <>
            <Text style={styles.stepTitle}>Trip Details</Text>
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Destination</Text>
              <TextInput style={styles.fieldInput} value={destination} onChangeText={setDestination} placeholder="e.g. Japan, Bali, Europe" placeholderTextColor={theme.placeholder} />
            </View>
            <View style={styles.rowFields}>
              <View style={[styles.field, { flex: 1 }]}>
                <Text style={styles.fieldLabel}>Start Date</Text>
                <TextInput style={styles.fieldInput} value={startDate} onChangeText={setStartDate} placeholder="YYYY-MM-DD" placeholderTextColor={theme.placeholder} />
              </View>
              <View style={[styles.field, { flex: 1 }]}>
                <Text style={styles.fieldLabel}>End Date</Text>
                <TextInput style={styles.fieldInput} value={endDate} onChangeText={setEndDate} placeholder="YYYY-MM-DD" placeholderTextColor={theme.placeholder} />
              </View>
            </View>
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Number of Travellers</Text>
              <View style={styles.counterRow}>
                <TouchableOpacity style={styles.counterBtn} onPress={() => setTravelers(String(Math.max(1, numTravelers - 1)))}>
                  <Ionicons name="remove" size={20} color="#0066CC" />
                </TouchableOpacity>
                <Text style={styles.counterVal}>{travelers}</Text>
                <TouchableOpacity style={styles.counterBtn} onPress={() => setTravelers(String(numTravelers + 1))}>
                  <Ionicons name="add" size={20} color="#0066CC" />
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.infoBox}>
              <Ionicons name="shield-checkmark-outline" size={18} color="#0066CC" />
              <Text style={styles.infoText}>Policies are underwritten by TravelGuard International, A-rated by AM Best. Instant coverage upon payment.</Text>
            </View>
            <TouchableOpacity style={[styles.nextBtn, !destination && styles.nextBtnDisabled]} onPress={() => destination && setStep('plans')}>
              <Text style={styles.nextBtnText}>See Plans</Text>
              <Ionicons name="arrow-forward" size={18} color="white" />
            </TouchableOpacity>
          </>
        )}

        {step === 'plans' && (
          <>
            <Text style={styles.stepTitle}>Choose Your Plan</Text>
            <Text style={styles.stepSub}>{destination} · {days} days · {numTravelers} traveller{numTravelers > 1 ? 's' : ''}</Text>
            {PLANS.map(p => (
              <TouchableOpacity key={p.id} style={[styles.planCard, selected === p.id && { borderColor: p.color, borderWidth: 2 }]} onPress={() => setSelected(p.id)} activeOpacity={0.8}>
                {p.recommended && <View style={styles.recBadge}><Text style={styles.recText}>Recommended</Text></View>}
                <View style={styles.planTop}>
                  <Text style={[styles.planName, { color: p.color }]}>{p.name}</Text>
                  <View>
                    <Text style={styles.planPrice}>${(p.price * numTravelers * (days / 7)).toFixed(0)}</Text>
                    <Text style={styles.planPriceSub}>total</Text>
                  </View>
                </View>
                {p.features.map(f => (
                  <View key={f} style={styles.featureRow}>
                    <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                    <Text style={styles.featureText}>{f}</Text>
                  </View>
                ))}
                {p.notIncluded.map(f => (
                  <View key={f} style={styles.featureRow}>
                    <Ionicons name="close-circle" size={16} color="#EF4444" />
                    <Text style={[styles.featureText, { color: theme.textSub }]}>{f}</Text>
                  </View>
                ))}
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.nextBtn} onPress={() => setStep('confirm')}>
              <Text style={styles.nextBtnText}>Continue with {plan.name}</Text>
              <Ionicons name="arrow-forward" size={18} color="white" />
            </TouchableOpacity>
          </>
        )}

        {step === 'confirm' && (
          <>
            <Text style={styles.stepTitle}>Confirm & Pay</Text>
            <View style={styles.confirmCard}>
              <View style={styles.confirmRow}><Text style={styles.confirmLabel}>Plan</Text><Text style={styles.confirmVal}>{plan.name}</Text></View>
              <View style={styles.confirmRow}><Text style={styles.confirmLabel}>Destination</Text><Text style={styles.confirmVal}>{destination}</Text></View>
              <View style={styles.confirmRow}><Text style={styles.confirmLabel}>Duration</Text><Text style={styles.confirmVal}>{days} days</Text></View>
              <View style={styles.confirmRow}><Text style={styles.confirmLabel}>Travellers</Text><Text style={styles.confirmVal}>{numTravelers}</Text></View>
              <View style={[styles.confirmRow, styles.confirmTotal]}>
                <Text style={styles.confirmTotalLabel}>Total</Text>
                <Text style={styles.confirmTotalVal}>${totalPrice}</Text>
              </View>
            </View>
            <View style={styles.infoBox}>
              <Ionicons name="lock-closed" size={16} color="#10B981" />
              <Text style={styles.infoText}>Secure payment via Stripe. Your policy document will be emailed instantly after purchase.</Text>
            </View>
            <TouchableOpacity style={[styles.nextBtn, loading && { opacity: 0.7 }]} onPress={purchase} disabled={loading}>
              {loading ? <ActivityIndicator color="white" /> : (
                <>
                  <Ionicons name="card-outline" size={18} color="white" />
                  <Text style={styles.nextBtnText}>Pay ${totalPrice}</Text>
                </>
              )}
            </TouchableOpacity>
          </>
        )}
        <View style={{ height: 40 }} />
      </ScrollView>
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
    progress: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 40, paddingVertical: 16 },
    progressStep: {
      width: 28, height: 28, borderRadius: 14, backgroundColor: t.card,
      borderWidth: 2, borderColor: t.border, justifyContent: 'center', alignItems: 'center',
    },
    progressStepActive: { backgroundColor: '#0066CC', borderColor: '#0066CC' },
    progressStepDone: { backgroundColor: '#10B981', borderColor: '#10B981' },
    progressNum: { fontSize: 13, fontWeight: '700', color: t.textSub },
    progressLine: { flex: 1, height: 2, backgroundColor: t.border },
    progressLineDone: { backgroundColor: '#10B981' },
    body: { padding: 20 },
    stepTitle: { fontSize: 20, fontWeight: '800', color: t.text, marginBottom: 4 },
    stepSub: { fontSize: 13, color: t.textSub, marginBottom: 20 },
    field: { marginBottom: 16 },
    fieldLabel: { fontSize: 13, fontWeight: '600', color: t.textSub, marginBottom: 8 },
    fieldInput: {
      backgroundColor: t.card, borderWidth: 1, borderColor: t.border,
      borderRadius: 10, padding: 12, fontSize: 15, color: t.text,
    },
    rowFields: { flexDirection: 'row', gap: 12 },
    counterRow: { flexDirection: 'row', alignItems: 'center', gap: 20 },
    counterBtn: {
      width: 40, height: 40, borderRadius: 20, backgroundColor: '#EFF6FF',
      justifyContent: 'center', alignItems: 'center',
    },
    counterVal: { fontSize: 20, fontWeight: '700', color: t.text, minWidth: 30, textAlign: 'center' },
    infoBox: {
      flexDirection: 'row', gap: 10, backgroundColor: '#EFF6FF',
      borderRadius: 12, padding: 14, marginBottom: 20, alignItems: 'flex-start',
    },
    infoText: { flex: 1, fontSize: 13, color: '#1E3A5F', lineHeight: 19 },
    nextBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
      gap: 8, backgroundColor: '#0066CC', borderRadius: 14, padding: 16,
    },
    nextBtnDisabled: { backgroundColor: '#94A3B8' },
    nextBtnText: { color: 'white', fontWeight: '700', fontSize: 16 },
    planCard: {
      backgroundColor: t.card, borderRadius: 16, padding: 18, marginBottom: 14,
      borderWidth: 1, borderColor: t.border, overflow: 'hidden',
    },
    recBadge: {
      position: 'absolute', top: 0, right: 0,
      backgroundColor: '#0066CC', paddingHorizontal: 12, paddingVertical: 4, borderBottomLeftRadius: 10,
    },
    recText: { fontSize: 11, color: 'white', fontWeight: '700' },
    planTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 },
    planName: { fontSize: 17, fontWeight: '700' },
    planPrice: { fontSize: 22, fontWeight: '800', color: t.text, textAlign: 'right' },
    planPriceSub: { fontSize: 11, color: t.textSub, textAlign: 'right' },
    featureRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
    featureText: { fontSize: 13, color: t.text, flex: 1 },
    confirmCard: { backgroundColor: t.card, borderRadius: 14, padding: 18, marginBottom: 16, borderWidth: 1, borderColor: t.border },
    confirmRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: t.border },
    confirmLabel: { fontSize: 14, color: t.textSub },
    confirmVal: { fontSize: 14, fontWeight: '600', color: t.text },
    confirmTotal: { borderBottomWidth: 0, paddingTop: 14 },
    confirmTotalLabel: { fontSize: 16, fontWeight: '700', color: t.text },
    confirmTotalVal: { fontSize: 22, fontWeight: '800', color: '#0066CC' },
  });
}
