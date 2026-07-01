import React, { useState, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, ScrollView, Animated, Dimensions,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { AuthService } from '../services/authService';

const { width: SCREEN_W } = Dimensions.get('window');
const CARD_W   = Math.min(SCREEN_W - 40, 460);
const INNER_W  = CARD_W - 56;
const TAB_W    = INNER_W / 2;

type Mode = 'signin' | 'signup' | 'forgot';

function passwordStrength(p: string): number {
  if (!p) return 0;
  let s = 0;
  if (p.length >= 8)  s++;
  if (p.length >= 12) s++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
  if (/\d/.test(p))   s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return Math.min(s, 4);
}

const STRENGTH = [
  null,
  { label: 'Weak',   color: '#EF4444' },
  { label: 'Fair',   color: '#F97316' },
  { label: 'Good',   color: '#EAB308' },
  { label: 'Strong', color: '#22C55E' },
] as const;

// Destinations scattered in the background
const DESTINATIONS = [
  { name: 'PARIS',     top:  '6%',  left: '-4%',  rotate: '-8deg',  size: 26 },
  { name: 'TOKYO',     top: '12%',  right: '-2%', rotate:  '7deg',  size: 22 },
  { name: 'BALI',      top: '22%',  left:  '5%',  rotate: '-5deg',  size: 18 },
  { name: 'SANTORINI', top: '30%',  right:  '3%', rotate: '10deg',  size: 16 },
  { name: 'NEW YORK',  top: '40%',  left: '-6%',  rotate: '-12deg', size: 20 },
  { name: 'ROME',      top: '50%',  right: '-3%', rotate:  '6deg',  size: 24 },
  { name: 'DUBAI',     top: '60%',  left:  '2%',  rotate: '-9deg',  size: 18 },
  { name: 'LONDON',    top: '70%',  right:  '0%', rotate:  '8deg',  size: 20 },
  { name: 'MALDIVES',  top: '80%',  left: '-5%',  rotate: '-6deg',  size: 16 },
  { name: 'SYDNEY',    top: '88%',  right: '-4%', rotate:  '5deg',  size: 22 },
];

// ─── Field ────────────────────────────────────────────────────────────────────

function Field({
  icon, placeholder, value, onChangeText,
  secureTextEntry, keyboardType, autoCapitalize, rightElement,
}: {
  icon: string; placeholder: string; value: string;
  onChangeText: (t: string) => void; secureTextEntry?: boolean;
  keyboardType?: any; autoCapitalize?: any; rightElement?: React.ReactNode;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[f.wrap, focused && f.wrapFocused]}>
      <Ionicons name={icon as any} size={18} color={focused ? '#2563EB' : '#94A3B8'} style={f.icon} />
      <TextInput
        style={f.input}
        placeholder={placeholder}
        placeholderTextColor="#94A3B8"
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType || 'default'}
        autoCapitalize={autoCapitalize || 'sentences'}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      />
      {rightElement}
    </View>
  );
}

const f = StyleSheet.create({
  wrap:        { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: 14, borderWidth: 1.5, borderColor: '#E2E8F0', paddingHorizontal: 14, height: 54, marginBottom: 13 },
  wrapFocused: { borderColor: '#2563EB' },
  icon:        { marginRight: 10 },
  input:       { flex: 1, fontSize: 15, color: '#1E293B' },
});

// ─── InlineMsg ────────────────────────────────────────────────────────────────

function InlineMsg({ type, msg }: { type: 'error' | 'success'; msg: string }) {
  const err = type === 'error';
  return (
    <View style={[m.box, err ? m.errBox : m.okBox]}>
      <Ionicons name={err ? 'alert-circle-outline' : 'checkmark-circle-outline'} size={16} color={err ? '#DC2626' : '#15803D'} />
      <Text style={[m.txt, { color: err ? '#DC2626' : '#15803D' }]}>{msg}</Text>
    </View>
  );
}

const m = StyleSheet.create({
  box:    { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, padding: 12, marginBottom: 14, borderWidth: 1 },
  errBox: { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
  okBox:  { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' },
  txt:    { flex: 1, fontSize: 13, lineHeight: 18 },
});

// ─── SocialButton ─────────────────────────────────────────────────────────────

function SocialButton({
  icon, label, color, onPress,
}: {
  icon: React.ReactNode; label: string; color?: string; onPress: () => void;
}) {
  return (
    <TouchableOpacity style={sb.btn} onPress={onPress} activeOpacity={0.75}>
      <View style={sb.iconWrap}>{icon}</View>
      <Text style={sb.label}>{label}</Text>
    </TouchableOpacity>
  );
}

const sb = StyleSheet.create({
  btn:     { flexDirection: 'row', alignItems: 'center', height: 50, borderRadius: 13, borderWidth: 1.5, borderColor: '#E2E8F0', backgroundColor: '#FAFAFA', paddingHorizontal: 16, marginBottom: 10, gap: 12 },
  iconWrap:{ width: 24, alignItems: 'center' },
  label:   { fontSize: 15, fontWeight: '600', color: '#1E293B', flex: 1, textAlign: 'center', marginRight: 24 },
});

// ─── LoginScreen ──────────────────────────────────────────────────────────────

export default function LoginScreen() {
  const [mode,        setMode]        = useState<Mode>('signin');
  const [name,        setName]        = useState('');
  const [email,       setEmail]       = useState('');
  const [password,    setPassword]    = useState('');
  const [confirmPw,   setConfirmPw]   = useState('');
  const [forgotEmail, setForgotEmail] = useState('');
  const [showPw,      setShowPw]      = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState('');
  const [successMsg,  setSuccessMsg]  = useState('');

  const tabAnim = useRef(new Animated.Value(0)).current;

  const goTab = (t: 'signin' | 'signup') => {
    setError(''); setSuccessMsg(''); setMode(t);
    Animated.spring(tabAnim, { toValue: t === 'signin' ? 0 : 1, useNativeDriver: true, tension: 280, friction: 28 }).start();
  };

  const tabX = tabAnim.interpolate({ inputRange: [0, 1], outputRange: [0, TAB_W] });

  const strength = passwordStrength(password);
  const strInfo  = STRENGTH[strength];

  const handleSignIn = async () => {
    setError('');
    if (!email.trim()) return setError('Email is required');
    if (!password)     return setError('Password is required');
    setLoading(true);
    try {
      const { error: e } = await AuthService.signIn({ email: email.trim().toLowerCase(), password });
      if (e) throw e;
    } catch (err: any) {
      setError(err.message || 'Invalid email or password. Please try again.');
    } finally { setLoading(false); }
  };

  const handleSignUp = async () => {
    setError('');
    if (!name.trim() || name.trim().length < 2) return setError('Please enter your full name (at least 2 characters)');
    const em = email.trim().toLowerCase();
    if (!em) return setError('Email is required');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return setError('Please enter a valid email address');
    if (password.length < 8) return setError('Password must be at least 8 characters');
    if (password !== confirmPw) return setError('Passwords do not match');
    setLoading(true);
    try {
      const { error: e } = await AuthService.signUp({ email: em, password, name: name.trim() });
      if (e) throw e;
    } catch (err: any) {
      setError(err.message || 'Sign up failed. Please try again.');
    } finally { setLoading(false); }
  };

  const handleForgot = async () => {
    setError(''); setSuccessMsg('');
    const em = forgotEmail.trim().toLowerCase();
    if (!em) return setError('Email is required');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return setError('Please enter a valid email address');
    setLoading(true);
    try {
      const { error: e } = await AuthService.requestPasswordReset(em);
      if (e) throw e;
      setSuccessMsg('Reset link sent! Check your email inbox.');
      setForgotEmail('');
    } catch (err: any) {
      setError(err.message || 'Failed to send reset email. Please try again.');
    } finally { setLoading(false); }
  };

  const comingSoon = (provider: string) =>
    setError(`${provider} sign-in coming soon — use email for now`);

  return (
    <View style={s.root}>
      {/* ── Background gradient ── */}
      <LinearGradient
        colors={['#020B18', '#051C35', '#072847', '#0A1628']}
        locations={[0, 0.35, 0.7, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* ── Floating destination names ── */}
      {DESTINATIONS.map(d => (
        <Text
          key={d.name}
          style={[
            s.destText,
            {
              top: d.top as any,
              left: (d as any).left,
              right: (d as any).right,
              fontSize: d.size,
              transform: [{ rotate: d.rotate }],
            },
          ]}
        >
          {d.name}
        </Text>
      ))}

      {/* ── Tint overlay so text stays readable behind card ── */}
      <View style={s.overlay} />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Branding ── */}
        <View style={s.brand}>
          <View style={s.logoRing}>
            <LinearGradient colors={['#1D4ED8', '#2563EB', '#3B82F6']} style={s.logoGrad}>
              <Ionicons name="airplane" size={30} color="white" />
            </LinearGradient>
          </View>
          <Text style={s.logoName}>TravelGenius</Text>
          <Text style={s.logoSub}>Your AI-powered travel companion</Text>
        </View>

        {/* ── Card ── */}
        <View style={s.card}>

          {/* ── Forgot Password ── */}
          {mode === 'forgot' ? (
            <>
              <TouchableOpacity style={s.backRow} onPress={() => { setMode('signin'); setError(''); setSuccessMsg(''); }}>
                <Ionicons name="arrow-back-outline" size={18} color="#2563EB" />
                <Text style={s.backLabel}>Back to Sign In</Text>
              </TouchableOpacity>

              <View style={s.forgotHeader}>
                <View style={s.forgotIconWrap}>
                  <Ionicons name="lock-open-outline" size={26} color="#2563EB" />
                </View>
                <Text style={s.cardHead}>Reset Password</Text>
                <Text style={s.cardSub}>We'll send a secure reset link to your email</Text>
              </View>

              {!!error      && <InlineMsg type="error"   msg={error} />}
              {!!successMsg && <InlineMsg type="success" msg={successMsg} />}

              {!successMsg && (
                <>
                  <Field icon="mail-outline" placeholder="Email address" value={forgotEmail} onChangeText={setForgotEmail} keyboardType="email-address" autoCapitalize="none" />
                  <TouchableOpacity style={[s.btn, loading && s.btnOff]} onPress={handleForgot} disabled={loading}>
                    {loading ? <ActivityIndicator color="white" /> : (
                      <>
                        <Ionicons name="send-outline" size={18} color="white" />
                        <Text style={s.btnLabel}>Send Reset Link</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </>
              )}
            </>

          ) : (
            /* ── Sign In / Sign Up ── */
            <>
              {/* Tab switcher */}
              <View style={s.tabWrap}>
                <View style={s.tabRow}>
                  <TouchableOpacity style={s.tabBtn} onPress={() => goTab('signin')}>
                    <Text style={[s.tabTxt, mode === 'signin' && s.tabTxtOn]}>Sign In</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={s.tabBtn} onPress={() => goTab('signup')}>
                    <Text style={[s.tabTxt, mode === 'signup' && s.tabTxtOn]}>Sign Up</Text>
                  </TouchableOpacity>
                </View>
                <View style={s.tabTrack}>
                  <Animated.View style={[s.tabBar, { width: TAB_W, transform: [{ translateX: tabX }] }]} />
                </View>
              </View>

              {/* Heading */}
              <Text style={s.cardHead}>
                {mode === 'signin' ? 'Welcome back' : 'Create account'}
              </Text>
              <Text style={s.cardSub}>
                {mode === 'signin' ? 'Sign in to continue your journey' : 'Start planning your dream trips today'}
              </Text>

              {!!error && <InlineMsg type="error" msg={error} />}

              {/* Form */}
              {mode === 'signup' && (
                <Field icon="person-outline" placeholder="Full name" value={name} onChangeText={setName} autoCapitalize="words" />
              )}

              <Field icon="mail-outline" placeholder="Email address" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />

              <Field
                icon="lock-closed-outline" placeholder="Password" value={password}
                onChangeText={setPassword} secureTextEntry={!showPw} autoCapitalize="none"
                rightElement={
                  <TouchableOpacity onPress={() => setShowPw(v => !v)} style={s.eyeBtn}>
                    <Ionicons name={showPw ? 'eye-off-outline' : 'eye-outline'} size={18} color="#94A3B8" />
                  </TouchableOpacity>
                }
              />

              {/* Password strength */}
              {mode === 'signup' && password.length > 0 && (
                <View style={s.strRow}>
                  {[1, 2, 3, 4].map(i => (
                    <View key={i} style={[s.strSeg, { backgroundColor: i <= strength && strInfo ? strInfo.color : '#E2E8F0' }]} />
                  ))}
                  {strInfo && <Text style={[s.strLabel, { color: strInfo.color }]}>{strInfo.label}</Text>}
                </View>
              )}

              {mode === 'signup' && (
                <Field
                  icon="lock-closed-outline" placeholder="Confirm password" value={confirmPw}
                  onChangeText={setConfirmPw} secureTextEntry={!showConfirm} autoCapitalize="none"
                  rightElement={
                    <TouchableOpacity onPress={() => setShowConfirm(v => !v)} style={s.eyeBtn}>
                      <Ionicons name={showConfirm ? 'eye-off-outline' : 'eye-outline'} size={18} color="#94A3B8" />
                    </TouchableOpacity>
                  }
                />
              )}

              {/* Forgot password */}
              {mode === 'signin' && (
                <TouchableOpacity style={s.forgotLink} onPress={() => { setForgotEmail(email); setError(''); setSuccessMsg(''); setMode('forgot'); }}>
                  <Text style={s.forgotTxt}>Forgot password?</Text>
                </TouchableOpacity>
              )}

              {/* Primary button */}
              <TouchableOpacity style={[s.btn, loading && s.btnOff]} onPress={mode === 'signin' ? handleSignIn : handleSignUp} disabled={loading}>
                {loading ? <ActivityIndicator color="white" /> : (
                  <>
                    <Ionicons name={mode === 'signin' ? 'log-in-outline' : 'person-add-outline'} size={18} color="white" />
                    <Text style={s.btnLabel}>{mode === 'signin' ? 'Sign In' : 'Create Account'}</Text>
                  </>
                )}
              </TouchableOpacity>

              {/* Divider */}
              <View style={s.divRow}>
                <View style={s.divLine} />
                <Text style={s.divTxt}>or continue with</Text>
                <View style={s.divLine} />
              </View>

              {/* Social auth — full-width labeled buttons */}
              <SocialButton
                icon={<MaterialCommunityIcons name="google" size={20} color="#EA4335" />}
                label="Continue with Google"
                onPress={() => comingSoon('Google')}
              />
              <SocialButton
                icon={<Ionicons name="logo-apple" size={20} color="#000000" />}
                label="Continue with Apple"
                onPress={() => comingSoon('Apple')}
              />
              <SocialButton
                icon={<MaterialCommunityIcons name="facebook" size={20} color="#1877F2" />}
                label="Continue with Facebook"
                onPress={() => comingSoon('Facebook')}
              />

              {/* Demo credentials */}
              {mode === 'signin' && (
                <TouchableOpacity
                  style={s.demoRow}
                  onPress={() => { setEmail('demo@travelgenius.com'); setPassword('demo1234'); setError(''); }}
                >
                  <Ionicons name="flask-outline" size={14} color="#94A3B8" />
                  <Text style={s.demoTxt}>Fill demo credentials</Text>
                </TouchableOpacity>
              )}

              {/* Terms */}
              {mode === 'signup' && (
                <Text style={s.terms}>
                  By signing up you agree to our{' '}
                  <Text style={s.termsLink}>Terms of Service</Text>
                  {' '}and{' '}
                  <Text style={s.termsLink}>Privacy Policy</Text>
                </Text>
              )}
            </>
          )}
        </View>

        <Text style={s.footer}>TravelGenius · 2026</Text>
      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root:    { flex: 1, backgroundColor: '#020B18' },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(2,11,24,0.45)' },

  // Floating destination text
  destText: {
    position: 'absolute',
    color: 'rgba(255,255,255,0.045)',
    fontWeight: '900',
    letterSpacing: 3,
  },

  // Scroll
  scroll: { flexGrow: 1, alignItems: 'center', paddingVertical: 52, paddingHorizontal: 20 },

  // Branding
  brand:    { alignItems: 'center', marginBottom: 32 },
  logoRing: { width: 80, height: 80, borderRadius: 26, padding: 3, backgroundColor: 'rgba(37,99,235,0.25)', marginBottom: 16, shadowColor: '#2563EB', shadowOpacity: 0.6, shadowRadius: 28, elevation: 14 },
  logoGrad: { flex: 1, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  logoName: { fontSize: 34, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.5, marginBottom: 6 },
  logoSub:  { fontSize: 14, color: 'rgba(255,255,255,0.5)', letterSpacing: 0.2 },

  // Card
  card: { width: '100%', maxWidth: 460, backgroundColor: '#FFFFFF', borderRadius: 28, padding: 28, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 48, elevation: 24 },

  // Tabs
  tabWrap:  { marginBottom: 22 },
  tabRow:   { flexDirection: 'row' },
  tabBtn:   { flex: 1, alignItems: 'center', paddingBottom: 12 },
  tabTxt:   { fontSize: 16, fontWeight: '600', color: '#94A3B8' },
  tabTxtOn: { color: '#2563EB' },
  tabTrack: { height: 2.5, backgroundColor: '#F1F5F9', borderRadius: 2, overflow: 'hidden' },
  tabBar:   { height: 2.5, backgroundColor: '#2563EB', borderRadius: 2 },

  // Headings
  cardHead: { fontSize: 23, fontWeight: '800', color: '#0F172A', marginBottom: 4 },
  cardSub:  { fontSize: 14, color: '#64748B', marginBottom: 20, lineHeight: 20 },

  // Eye toggle
  eyeBtn: { padding: 4, marginLeft: 4 },

  // Password strength
  strRow:   { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: -6, marginBottom: 13 },
  strSeg:   { flex: 1, height: 4, borderRadius: 2 },
  strLabel: { fontSize: 12, fontWeight: '700', minWidth: 46, textAlign: 'right' },

  // Forgot link
  forgotLink: { alignSelf: 'flex-end', marginTop: -4, marginBottom: 18 },
  forgotTxt:  { color: '#2563EB', fontSize: 13, fontWeight: '600' },

  // Primary button
  btn:      { backgroundColor: '#2563EB', borderRadius: 14, height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 20, shadowColor: '#2563EB', shadowOpacity: 0.4, shadowRadius: 16, elevation: 6 },
  btnOff:   { backgroundColor: '#93C5FD', shadowOpacity: 0 },
  btnLabel: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },

  // Divider
  divRow:  { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  divLine: { flex: 1, height: 1, backgroundColor: '#E2E8F0' },
  divTxt:  { fontSize: 12, color: '#94A3B8', fontWeight: '500' },

  // Demo
  demoRow: { flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'center', marginTop: 6, marginBottom: 4 },
  demoTxt: { color: '#94A3B8', fontSize: 13 },

  // Terms
  terms:     { fontSize: 12, color: '#94A3B8', textAlign: 'center', lineHeight: 18, marginTop: 4 },
  termsLink: { color: '#2563EB', fontWeight: '600' },

  // Forgot password view
  backRow:        { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 24 },
  backLabel:      { color: '#2563EB', fontSize: 14, fontWeight: '600' },
  forgotHeader:   { alignItems: 'center', marginBottom: 24 },
  forgotIconWrap: { width: 60, height: 60, borderRadius: 18, backgroundColor: '#EFF6FF', justifyContent: 'center', alignItems: 'center', marginBottom: 14 },

  // Footer
  footer: { color: 'rgba(255,255,255,0.2)', fontSize: 12, marginTop: 28, marginBottom: 8 },
});
