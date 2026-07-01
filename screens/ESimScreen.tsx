import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  TextInput, Modal, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme, ThemeColors } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';

const PROVIDER_BRAND: Record<string, { bg: string; text: string; label: string; sub: string }> = {
  Airalo:  { bg: '#6B4DE6', text: '#fff', label: 'A', sub: 'iralo' },
  Holafly: { bg: '#FF5C35', text: '#fff', label: 'H', sub: 'olafly' },
  Nomad:   { bg: '#00A878', text: '#fff', label: 'N', sub: 'omad' },
};

function ProviderLogo({ provider }: { provider: string }) {
  const brand = PROVIDER_BRAND[provider];
  if (!brand) return <Text style={{ fontSize: 24 }}>🌐</Text>;
  return (
    <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: brand.bg, justifyContent: 'center', alignItems: 'center' }}>
      <Text style={{ fontSize: 22, fontWeight: '900', color: brand.text, lineHeight: 26 }}>{brand.label}</Text>
      <Text style={{ fontSize: 7, fontWeight: '700', color: brand.text + 'CC', letterSpacing: 0.3, marginTop: -2 }}>{brand.sub.toUpperCase()}</Text>
    </View>
  );
}

interface DataPlan {
  id: string; provider: string; logo: string; country: string; flag: string;
  data: string; validity: string; price: number; speed: '4G' | '5G' | '4G/5G';
  network: string; topup: boolean; popular: boolean; hotspot: boolean;
}

const REGIONS = ['All', 'Asia', 'Middle East', 'Europe', 'Americas', 'Africa', 'Oceania'];

const DESTINATIONS: Record<string, { flag: string; region: string }> = {
  // Asia
  'Japan':         { flag: '🇯🇵', region: 'Asia' },
  'South Korea':   { flag: '🇰🇷', region: 'Asia' },
  'Thailand':      { flag: '🇹🇭', region: 'Asia' },
  'Singapore':     { flag: '🇸🇬', region: 'Asia' },
  'India':         { flag: '🇮🇳', region: 'Asia' },
  'Indonesia':     { flag: '🇮🇩', region: 'Asia' },
  'Philippines':   { flag: '🇵🇭', region: 'Asia' },
  'Vietnam':       { flag: '🇻🇳', region: 'Asia' },
  'Malaysia':      { flag: '🇲🇾', region: 'Asia' },
  'Hong Kong':     { flag: '🇭🇰', region: 'Asia' },
  'Taiwan':        { flag: '🇹🇼', region: 'Asia' },
  'China':         { flag: '🇨🇳', region: 'Asia' },
  'Bangladesh':    { flag: '🇧🇩', region: 'Asia' },
  'Sri Lanka':     { flag: '🇱🇰', region: 'Asia' },
  'Nepal':         { flag: '🇳🇵', region: 'Asia' },
  'Pakistan':      { flag: '🇵🇰', region: 'Asia' },
  'Myanmar':       { flag: '🇲🇲', region: 'Asia' },
  // Middle East
  'UAE':           { flag: '🇦🇪', region: 'Middle East' },
  'Saudi Arabia':  { flag: '🇸🇦', region: 'Middle East' },
  'Qatar':         { flag: '🇶🇦', region: 'Middle East' },
  'Kuwait':        { flag: '🇰🇼', region: 'Middle East' },
  'Jordan':        { flag: '🇯🇴', region: 'Middle East' },
  'Israel':        { flag: '🇮🇱', region: 'Middle East' },
  'Egypt':         { flag: '🇪🇬', region: 'Middle East' },
  'Turkey':        { flag: '🇹🇷', region: 'Middle East' },
  // Europe
  'France':        { flag: '🇫🇷', region: 'Europe' },
  'Germany':       { flag: '🇩🇪', region: 'Europe' },
  'UK':            { flag: '🇬🇧', region: 'Europe' },
  'Italy':         { flag: '🇮🇹', region: 'Europe' },
  'Spain':         { flag: '🇪🇸', region: 'Europe' },
  'Portugal':      { flag: '🇵🇹', region: 'Europe' },
  'Netherlands':   { flag: '🇳🇱', region: 'Europe' },
  'Switzerland':   { flag: '🇨🇭', region: 'Europe' },
  'Austria':       { flag: '🇦🇹', region: 'Europe' },
  'Belgium':       { flag: '🇧🇪', region: 'Europe' },
  'Sweden':        { flag: '🇸🇪', region: 'Europe' },
  'Norway':        { flag: '🇳🇴', region: 'Europe' },
  'Denmark':       { flag: '🇩🇰', region: 'Europe' },
  'Poland':        { flag: '🇵🇱', region: 'Europe' },
  'Greece':        { flag: '🇬🇷', region: 'Europe' },
  'Ireland':       { flag: '🇮🇪', region: 'Europe' },
  'Czech Republic':{ flag: '🇨🇿', region: 'Europe' },
  // Americas
  'USA':           { flag: '🇺🇸', region: 'Americas' },
  'Canada':        { flag: '🇨🇦', region: 'Americas' },
  'Mexico':        { flag: '🇲🇽', region: 'Americas' },
  'Brazil':        { flag: '🇧🇷', region: 'Americas' },
  'Argentina':     { flag: '🇦🇷', region: 'Americas' },
  'Colombia':      { flag: '🇨🇴', region: 'Americas' },
  'Peru':          { flag: '🇵🇪', region: 'Americas' },
  // Africa
  'Nigeria':       { flag: '🇳🇬', region: 'Africa' },
  'South Africa':  { flag: '🇿🇦', region: 'Africa' },
  'Kenya':         { flag: '🇰🇪', region: 'Africa' },
  'Morocco':       { flag: '🇲🇦', region: 'Africa' },
  'Ghana':         { flag: '🇬🇭', region: 'Africa' },
  'Tanzania':      { flag: '🇹🇿', region: 'Africa' },
  'Ethiopia':      { flag: '🇪🇹', region: 'Africa' },
  // Oceania
  'Australia':     { flag: '🇦🇺', region: 'Oceania' },
  'New Zealand':   { flag: '🇳🇿', region: 'Oceania' },
};

const PLANS: DataPlan[] = [
  // Japan
  { id:'j1', provider:'Airalo',  logo:'🌐', country:'Japan',        flag:'🇯🇵', data:'1 GB',       validity:'7 days',  price:4.50,  speed:'4G/5G', network:'Docomo / SoftBank',  topup:true,  popular:false, hotspot:true  },
  { id:'j2', provider:'Airalo',  logo:'🌐', country:'Japan',        flag:'🇯🇵', data:'3 GB',       validity:'15 days', price:9.00,  speed:'4G/5G', network:'Docomo / SoftBank',  topup:true,  popular:true,  hotspot:true  },
  { id:'j3', provider:'Airalo',  logo:'🌐', country:'Japan',        flag:'🇯🇵', data:'10 GB',      validity:'30 days', price:18.00, speed:'4G/5G', network:'Docomo',             topup:true,  popular:false, hotspot:true  },
  { id:'j4', provider:'Holafly', logo:'☀️', country:'Japan',        flag:'🇯🇵', data:'Unlimited',  validity:'10 days', price:27.90, speed:'4G',    network:'SoftBank',           topup:false, popular:false, hotspot:false },
  // South Korea
  { id:'k1', provider:'Airalo',  logo:'🌐', country:'South Korea',  flag:'🇰🇷', data:'1 GB',       validity:'7 days',  price:5.00,  speed:'4G/5G', network:'KT',                 topup:true,  popular:false, hotspot:true  },
  { id:'k2', provider:'Airalo',  logo:'🌐', country:'South Korea',  flag:'🇰🇷', data:'5 GB',       validity:'30 days', price:11.00, speed:'4G/5G', network:'SKT / KT',           topup:true,  popular:true,  hotspot:true  },
  { id:'k3', provider:'Holafly', logo:'☀️', country:'South Korea',  flag:'🇰🇷', data:'Unlimited',  validity:'7 days',  price:19.90, speed:'4G',    network:'LGU+',               topup:false, popular:false, hotspot:false },
  // Thailand
  { id:'t1', provider:'Airalo',  logo:'🌐', country:'Thailand',     flag:'🇹🇭', data:'1 GB',       validity:'7 days',  price:3.50,  speed:'4G',    network:'DTAC / True',        topup:true,  popular:false, hotspot:true  },
  { id:'t2', provider:'Airalo',  logo:'🌐', country:'Thailand',     flag:'🇹🇭', data:'5 GB',       validity:'15 days', price:8.00,  speed:'4G',    network:'DTAC / True',        topup:true,  popular:true,  hotspot:true  },
  { id:'t3', provider:'Holafly', logo:'☀️', country:'Thailand',     flag:'🇹🇭', data:'Unlimited',  validity:'7 days',  price:19.00, speed:'4G',    network:'DTAC',               topup:false, popular:false, hotspot:false },
  // Singapore
  { id:'sg1', provider:'Airalo', logo:'🌐', country:'Singapore',    flag:'🇸🇬', data:'1 GB',       validity:'7 days',  price:4.00,  speed:'4G/5G', network:'Singtel',            topup:true,  popular:false, hotspot:true  },
  { id:'sg2', provider:'Airalo', logo:'🌐', country:'Singapore',    flag:'🇸🇬', data:'5 GB',       validity:'30 days', price:10.00, speed:'4G/5G', network:'StarHub',            topup:true,  popular:true,  hotspot:true  },
  { id:'sg3', provider:'Nomad',  logo:'🧳', country:'Singapore',    flag:'🇸🇬', data:'15 GB',      validity:'30 days', price:20.00, speed:'5G',    network:'Singtel',            topup:false, popular:false, hotspot:true  },
  // India
  { id:'in1', provider:'Airalo', logo:'🌐', country:'India',        flag:'🇮🇳', data:'3 GB',       validity:'30 days', price:6.00,  speed:'4G',    network:'Airtel',             topup:true,  popular:false, hotspot:true  },
  { id:'in2', provider:'Airalo', logo:'🌐', country:'India',        flag:'🇮🇳', data:'10 GB',      validity:'30 days', price:13.00, speed:'4G',    network:'Jio / Airtel',       topup:true,  popular:true,  hotspot:true  },
  { id:'in3', provider:'Holafly',logo:'☀️', country:'India',        flag:'🇮🇳', data:'Unlimited',  validity:'15 days', price:22.00, speed:'4G',    network:'Airtel',             topup:false, popular:false, hotspot:false },
  // Indonesia
  { id:'id1', provider:'Airalo', logo:'🌐', country:'Indonesia',    flag:'🇮🇩', data:'1 GB',       validity:'7 days',  price:3.00,  speed:'4G',    network:'Telkomsel',          topup:true,  popular:false, hotspot:true  },
  { id:'id2', provider:'Airalo', logo:'🌐', country:'Indonesia',    flag:'🇮🇩', data:'5 GB',       validity:'30 days', price:9.00,  speed:'4G',    network:'Telkomsel',          topup:true,  popular:true,  hotspot:true  },
  { id:'id3', provider:'Airalo', logo:'🌐', country:'Indonesia',    flag:'🇮🇩', data:'10 GB',      validity:'30 days', price:16.00, speed:'4G',    network:'Indosat',            topup:true,  popular:false, hotspot:true  },
  // Philippines
  { id:'ph1', provider:'Airalo', logo:'🌐', country:'Philippines',  flag:'🇵🇭', data:'1 GB',       validity:'7 days',  price:3.50,  speed:'4G',    network:'Globe',              topup:true,  popular:false, hotspot:true  },
  { id:'ph2', provider:'Airalo', logo:'🌐', country:'Philippines',  flag:'🇵🇭', data:'5 GB',       validity:'30 days', price:9.50,  speed:'4G',    network:'Globe / Smart',      topup:true,  popular:true,  hotspot:true  },
  { id:'ph3', provider:'Holafly',logo:'☀️', country:'Philippines',  flag:'🇵🇭', data:'Unlimited',  validity:'7 days',  price:19.00, speed:'4G',    network:'Globe',              topup:false, popular:false, hotspot:false },
  // Vietnam
  { id:'vn1', provider:'Airalo', logo:'🌐', country:'Vietnam',      flag:'🇻🇳', data:'1 GB',       validity:'7 days',  price:3.00,  speed:'4G',    network:'Viettel',            topup:true,  popular:false, hotspot:true  },
  { id:'vn2', provider:'Airalo', logo:'🌐', country:'Vietnam',      flag:'🇻🇳', data:'5 GB',       validity:'30 days', price:8.00,  speed:'4G',    network:'Mobifone',           topup:true,  popular:true,  hotspot:true  },
  { id:'vn3', provider:'Airalo', logo:'🌐', country:'Vietnam',      flag:'🇻🇳', data:'10 GB',      validity:'30 days', price:14.00, speed:'4G',    network:'Viettel',            topup:true,  popular:false, hotspot:true  },
  // Malaysia
  { id:'my1', provider:'Airalo', logo:'🌐', country:'Malaysia',     flag:'🇲🇾', data:'1 GB',       validity:'7 days',  price:3.50,  speed:'4G',    network:'Maxis',              topup:true,  popular:false, hotspot:true  },
  { id:'my2', provider:'Airalo', logo:'🌐', country:'Malaysia',     flag:'🇲🇾', data:'5 GB',       validity:'30 days', price:9.00,  speed:'4G/5G', network:'Celcom / Maxis',     topup:true,  popular:true,  hotspot:true  },
  { id:'my3', provider:'Nomad',  logo:'🧳', country:'Malaysia',     flag:'🇲🇾', data:'15 GB',      validity:'30 days', price:18.00, speed:'4G/5G', network:'Maxis',              topup:false, popular:false, hotspot:true  },
  // Hong Kong
  { id:'hk1', provider:'Airalo', logo:'🌐', country:'Hong Kong',    flag:'🇭🇰', data:'1 GB',       validity:'7 days',  price:4.00,  speed:'4G/5G', network:'CMHK',               topup:true,  popular:false, hotspot:true  },
  { id:'hk2', provider:'Airalo', logo:'🌐', country:'Hong Kong',    flag:'🇭🇰', data:'5 GB',       validity:'30 days', price:10.00, speed:'4G/5G', network:'3HK',                topup:true,  popular:true,  hotspot:true  },
  { id:'hk3', provider:'Airalo', logo:'🌐', country:'Hong Kong',    flag:'🇭🇰', data:'15 GB',      validity:'30 days', price:20.00, speed:'5G',    network:'CMHK',               topup:true,  popular:false, hotspot:true  },
  // Taiwan
  { id:'tw1', provider:'Airalo', logo:'🌐', country:'Taiwan',       flag:'🇹🇼', data:'3 GB',       validity:'30 days', price:6.00,  speed:'4G/5G', network:'Chunghwa',           topup:true,  popular:false, hotspot:true  },
  { id:'tw2', provider:'Airalo', logo:'🌐', country:'Taiwan',       flag:'🇹🇼', data:'10 GB',      validity:'30 days', price:13.00, speed:'4G/5G', network:'FarEasTone',         topup:true,  popular:true,  hotspot:true  },
  { id:'tw3', provider:'Holafly',logo:'☀️', country:'Taiwan',       flag:'🇹🇼', data:'Unlimited',  validity:'10 days', price:24.00, speed:'4G',    network:'Chunghwa',           topup:false, popular:false, hotspot:false },
  // China
  { id:'cn1', provider:'Airalo', logo:'🌐', country:'China',        flag:'🇨🇳', data:'1 GB',       validity:'7 days',  price:6.00,  speed:'4G',    network:'China Unicom',       topup:true,  popular:false, hotspot:true  },
  { id:'cn2', provider:'Airalo', logo:'🌐', country:'China',        flag:'🇨🇳', data:'5 GB',       validity:'30 days', price:15.00, speed:'4G',    network:'China Mobile',       topup:true,  popular:true,  hotspot:true  },
  { id:'cn3', provider:'Airalo', logo:'🌐', country:'China',        flag:'🇨🇳', data:'10 GB',      validity:'30 days', price:26.00, speed:'4G',    network:'China Unicom',       topup:true,  popular:false, hotspot:true  },
  // Bangladesh
  { id:'bd1', provider:'Airalo', logo:'🌐', country:'Bangladesh',   flag:'🇧🇩', data:'1 GB',       validity:'7 days',  price:3.00,  speed:'4G',    network:'Grameenphone',       topup:true,  popular:false, hotspot:true  },
  { id:'bd2', provider:'Airalo', logo:'🌐', country:'Bangladesh',   flag:'🇧🇩', data:'5 GB',       validity:'30 days', price:10.00, speed:'4G',    network:'Robi',               topup:true,  popular:true,  hotspot:true  },
  // Sri Lanka
  { id:'lk1', provider:'Airalo', logo:'🌐', country:'Sri Lanka',    flag:'🇱🇰', data:'1 GB',       validity:'7 days',  price:3.00,  speed:'4G',    network:'Dialog',             topup:true,  popular:false, hotspot:true  },
  { id:'lk2', provider:'Airalo', logo:'🌐', country:'Sri Lanka',    flag:'🇱🇰', data:'5 GB',       validity:'30 days', price:9.50,  speed:'4G',    network:'Mobitel',            topup:true,  popular:true,  hotspot:true  },
  // Nepal
  { id:'np1', provider:'Airalo', logo:'🌐', country:'Nepal',        flag:'🇳🇵', data:'1 GB',       validity:'7 days',  price:3.50,  speed:'4G',    network:'Ncell',              topup:true,  popular:false, hotspot:true  },
  { id:'np2', provider:'Airalo', logo:'🌐', country:'Nepal',        flag:'🇳🇵', data:'3 GB',       validity:'30 days', price:8.00,  speed:'4G',    network:'NTC',                topup:true,  popular:true,  hotspot:true  },
  // Pakistan
  { id:'pk1', provider:'Airalo', logo:'🌐', country:'Pakistan',     flag:'🇵🇰', data:'1 GB',       validity:'7 days',  price:3.50,  speed:'4G',    network:'Jazz',               topup:true,  popular:false, hotspot:true  },
  { id:'pk2', provider:'Airalo', logo:'🌐', country:'Pakistan',     flag:'🇵🇰', data:'5 GB',       validity:'30 days', price:10.00, speed:'4G',    network:'Telenor',            topup:true,  popular:true,  hotspot:true  },
  // Myanmar
  { id:'mm1', provider:'Airalo', logo:'🌐', country:'Myanmar',      flag:'🇲🇲', data:'1 GB',       validity:'7 days',  price:4.00,  speed:'4G',    network:'MPT',                topup:true,  popular:false, hotspot:true  },
  { id:'mm2', provider:'Airalo', logo:'🌐', country:'Myanmar',      flag:'🇲🇲', data:'3 GB',       validity:'30 days', price:9.00,  speed:'4G',    network:'Telenor',            topup:true,  popular:true,  hotspot:true  },
  // UAE
  { id:'ae1', provider:'Airalo', logo:'🌐', country:'UAE',          flag:'🇦🇪', data:'3 GB',       validity:'30 days', price:13.00, speed:'4G/5G', network:'Etisalat',           topup:false, popular:false, hotspot:true  },
  { id:'ae2', provider:'Airalo', logo:'🌐', country:'UAE',          flag:'🇦🇪', data:'10 GB',      validity:'30 days', price:28.00, speed:'4G/5G', network:'Etisalat',           topup:false, popular:true,  hotspot:true  },
  { id:'ae3', provider:'Holafly',logo:'☀️', country:'UAE',          flag:'🇦🇪', data:'Unlimited',  validity:'7 days',  price:28.00, speed:'4G',    network:'du',                 topup:false, popular:false, hotspot:false },
  // Saudi Arabia
  { id:'sa1', provider:'Airalo', logo:'🌐', country:'Saudi Arabia', flag:'🇸🇦', data:'3 GB',       validity:'30 days', price:15.00, speed:'4G/5G', network:'STC',                topup:false, popular:false, hotspot:true  },
  { id:'sa2', provider:'Airalo', logo:'🌐', country:'Saudi Arabia', flag:'🇸🇦', data:'10 GB',      validity:'30 days', price:32.00, speed:'4G/5G', network:'Mobily',             topup:false, popular:true,  hotspot:true  },
  { id:'sa3', provider:'Holafly',logo:'☀️', country:'Saudi Arabia', flag:'🇸🇦', data:'Unlimited',  validity:'10 days', price:35.00, speed:'4G',    network:'Zain',               topup:false, popular:false, hotspot:false },
  // Qatar
  { id:'qa1', provider:'Airalo', logo:'🌐', country:'Qatar',        flag:'🇶🇦', data:'3 GB',       validity:'30 days', price:14.00, speed:'4G/5G', network:'Ooredoo',            topup:false, popular:false, hotspot:true  },
  { id:'qa2', provider:'Airalo', logo:'🌐', country:'Qatar',        flag:'🇶🇦', data:'10 GB',      validity:'30 days', price:28.00, speed:'4G/5G', network:'Vodafone QA',        topup:false, popular:true,  hotspot:true  },
  // Kuwait
  { id:'kw1', provider:'Airalo', logo:'🌐', country:'Kuwait',       flag:'🇰🇼', data:'3 GB',       validity:'30 days', price:14.00, speed:'4G/5G', network:'Zain',               topup:false, popular:false, hotspot:true  },
  { id:'kw2', provider:'Airalo', logo:'🌐', country:'Kuwait',       flag:'🇰🇼', data:'10 GB',      validity:'30 days', price:29.00, speed:'4G/5G', network:'Ooredoo',            topup:false, popular:true,  hotspot:true  },
  // Jordan
  { id:'jo1', provider:'Airalo', logo:'🌐', country:'Jordan',       flag:'🇯🇴', data:'3 GB',       validity:'30 days', price:12.00, speed:'4G',    network:'Zain',               topup:false, popular:false, hotspot:true  },
  { id:'jo2', provider:'Airalo', logo:'🌐', country:'Jordan',       flag:'🇯🇴', data:'10 GB',      validity:'30 days', price:24.00, speed:'4G',    network:'Orange JO',          topup:false, popular:true,  hotspot:true  },
  // Israel
  { id:'il1', provider:'Airalo', logo:'🌐', country:'Israel',       flag:'🇮🇱', data:'3 GB',       validity:'30 days', price:13.00, speed:'4G/5G', network:'Partner',            topup:false, popular:false, hotspot:true  },
  { id:'il2', provider:'Airalo', logo:'🌐', country:'Israel',       flag:'🇮🇱', data:'10 GB',      validity:'30 days', price:25.00, speed:'4G/5G', network:'Hot Mobile',         topup:false, popular:true,  hotspot:true  },
  // Egypt
  { id:'eg1', provider:'Airalo', logo:'🌐', country:'Egypt',        flag:'🇪🇬', data:'3 GB',       validity:'30 days', price:10.00, speed:'4G',    network:'Vodafone EG',        topup:true,  popular:false, hotspot:true  },
  { id:'eg2', provider:'Airalo', logo:'🌐', country:'Egypt',        flag:'🇪🇬', data:'10 GB',      validity:'30 days', price:20.00, speed:'4G',    network:'Orange EG',          topup:true,  popular:true,  hotspot:true  },
  // Turkey
  { id:'tr1', provider:'Airalo', logo:'🌐', country:'Turkey',       flag:'🇹🇷', data:'3 GB',       validity:'30 days', price:8.00,  speed:'4G/5G', network:'Turkcell',           topup:true,  popular:false, hotspot:true  },
  { id:'tr2', provider:'Airalo', logo:'🌐', country:'Turkey',       flag:'🇹🇷', data:'10 GB',      validity:'30 days', price:16.00, speed:'4G/5G', network:'Vodafone TR',        topup:true,  popular:true,  hotspot:true  },
  { id:'tr3', provider:'Holafly',logo:'☀️', country:'Turkey',       flag:'🇹🇷', data:'Unlimited',  validity:'10 days', price:22.00, speed:'4G',    network:'Turkcell',           topup:false, popular:false, hotspot:false },
  // France
  { id:'fr1', provider:'Airalo', logo:'🌐', country:'France',       flag:'🇫🇷', data:'3 GB',       validity:'30 days', price:7.50,  speed:'4G/5G', network:'Orange / SFR',       topup:true,  popular:false, hotspot:true  },
  { id:'fr2', provider:'Airalo', logo:'🌐', country:'France',       flag:'🇫🇷', data:'10 GB',      validity:'30 days', price:15.00, speed:'4G/5G', network:'Orange / SFR',       topup:true,  popular:true,  hotspot:true  },
  { id:'fr3', provider:'Nomad',  logo:'🧳', country:'France',       flag:'🇫🇷', data:'20 GB',      validity:'30 days', price:22.00, speed:'5G',    network:'Orange',             topup:false, popular:false, hotspot:true  },
  // Germany
  { id:'de1', provider:'Airalo', logo:'🌐', country:'Germany',      flag:'🇩🇪', data:'3 GB',       validity:'30 days', price:7.00,  speed:'4G/5G', network:'T-Mobile',           topup:true,  popular:false, hotspot:true  },
  { id:'de2', provider:'Airalo', logo:'🌐', country:'Germany',      flag:'🇩🇪', data:'10 GB',      validity:'30 days', price:14.00, speed:'4G/5G', network:'Vodafone DE',        topup:true,  popular:true,  hotspot:true  },
  { id:'de3', provider:'Nomad',  logo:'🧳', country:'Germany',      flag:'🇩🇪', data:'20 GB',      validity:'30 days', price:22.00, speed:'5G',    network:'Telekom',            topup:false, popular:false, hotspot:true  },
  // UK
  { id:'gb1', provider:'Airalo', logo:'🌐', country:'UK',           flag:'🇬🇧', data:'3 GB',       validity:'30 days', price:8.00,  speed:'4G/5G', network:'EE',                 topup:true,  popular:false, hotspot:true  },
  { id:'gb2', provider:'Airalo', logo:'🌐', country:'UK',           flag:'🇬🇧', data:'10 GB',      validity:'30 days', price:15.00, speed:'4G/5G', network:'Vodafone UK',        topup:true,  popular:true,  hotspot:true  },
  { id:'gb3', provider:'Holafly',logo:'☀️', country:'UK',           flag:'🇬🇧', data:'Unlimited',  validity:'7 days',  price:21.00, speed:'4G',    network:'O2',                 topup:false, popular:false, hotspot:false },
  // Italy
  { id:'it1', provider:'Airalo', logo:'🌐', country:'Italy',        flag:'🇮🇹', data:'3 GB',       validity:'30 days', price:7.50,  speed:'4G/5G', network:'TIM',                topup:true,  popular:false, hotspot:true  },
  { id:'it2', provider:'Airalo', logo:'🌐', country:'Italy',        flag:'🇮🇹', data:'10 GB',      validity:'30 days', price:14.00, speed:'4G/5G', network:'WindTre',            topup:true,  popular:true,  hotspot:true  },
  { id:'it3', provider:'Nomad',  logo:'🧳', country:'Italy',        flag:'🇮🇹', data:'20 GB',      validity:'30 days', price:21.00, speed:'5G',    network:'Vodafone IT',        topup:false, popular:false, hotspot:true  },
  // Spain
  { id:'es1', provider:'Airalo', logo:'🌐', country:'Spain',        flag:'🇪🇸', data:'3 GB',       validity:'30 days', price:7.50,  speed:'4G/5G', network:'Movistar',           topup:true,  popular:false, hotspot:true  },
  { id:'es2', provider:'Airalo', logo:'🌐', country:'Spain',        flag:'🇪🇸', data:'10 GB',      validity:'30 days', price:14.50, speed:'4G/5G', network:'Vodafone ES',        topup:true,  popular:true,  hotspot:true  },
  { id:'es3', provider:'Holafly',logo:'☀️', country:'Spain',        flag:'🇪🇸', data:'Unlimited',  validity:'10 days', price:21.00, speed:'4G',    network:'Orange ES',          topup:false, popular:false, hotspot:false },
  // Portugal
  { id:'pt1', provider:'Airalo', logo:'🌐', country:'Portugal',     flag:'🇵🇹', data:'3 GB',       validity:'30 days', price:7.00,  speed:'4G/5G', network:'NOS',                topup:true,  popular:false, hotspot:true  },
  { id:'pt2', provider:'Airalo', logo:'🌐', country:'Portugal',     flag:'🇵🇹', data:'10 GB',      validity:'30 days', price:13.50, speed:'4G/5G', network:'MEO',                topup:true,  popular:true,  hotspot:true  },
  { id:'pt3', provider:'Nomad',  logo:'🧳', country:'Portugal',     flag:'🇵🇹', data:'20 GB',      validity:'30 days', price:20.00, speed:'5G',    network:'Vodafone PT',        topup:false, popular:false, hotspot:true  },
  // Netherlands
  { id:'nl1', provider:'Airalo', logo:'🌐', country:'Netherlands',  flag:'🇳🇱', data:'3 GB',       validity:'30 days', price:7.00,  speed:'4G/5G', network:'T-Mobile NL',        topup:true,  popular:false, hotspot:true  },
  { id:'nl2', provider:'Airalo', logo:'🌐', country:'Netherlands',  flag:'🇳🇱', data:'10 GB',      validity:'30 days', price:13.50, speed:'4G/5G', network:'KPN',                topup:true,  popular:true,  hotspot:true  },
  // Switzerland
  { id:'ch1', provider:'Airalo', logo:'🌐', country:'Switzerland',  flag:'🇨🇭', data:'3 GB',       validity:'30 days', price:9.00,  speed:'4G/5G', network:'Swisscom',           topup:true,  popular:false, hotspot:true  },
  { id:'ch2', provider:'Airalo', logo:'🌐', country:'Switzerland',  flag:'🇨🇭', data:'10 GB',      validity:'30 days', price:18.00, speed:'4G/5G', network:'Salt',               topup:true,  popular:true,  hotspot:true  },
  { id:'ch3', provider:'Nomad',  logo:'🧳', country:'Switzerland',  flag:'🇨🇭', data:'20 GB',      validity:'30 days', price:28.00, speed:'5G',    network:'Swisscom',           topup:false, popular:false, hotspot:true  },
  // Austria
  { id:'at1', provider:'Airalo', logo:'🌐', country:'Austria',      flag:'🇦🇹', data:'3 GB',       validity:'30 days', price:7.00,  speed:'4G/5G', network:'A1',                 topup:true,  popular:false, hotspot:true  },
  { id:'at2', provider:'Airalo', logo:'🌐', country:'Austria',      flag:'🇦🇹', data:'10 GB',      validity:'30 days', price:13.00, speed:'4G/5G', network:'Drei',               topup:true,  popular:true,  hotspot:true  },
  // Belgium
  { id:'be1', provider:'Airalo', logo:'🌐', country:'Belgium',      flag:'🇧🇪', data:'3 GB',       validity:'30 days', price:7.50,  speed:'4G/5G', network:'Proximus',           topup:true,  popular:false, hotspot:true  },
  { id:'be2', provider:'Airalo', logo:'🌐', country:'Belgium',      flag:'🇧🇪', data:'10 GB',      validity:'30 days', price:14.00, speed:'4G/5G', network:'Orange BE',          topup:true,  popular:true,  hotspot:true  },
  // Sweden
  { id:'se1', provider:'Airalo', logo:'🌐', country:'Sweden',       flag:'🇸🇪', data:'3 GB',       validity:'30 days', price:7.00,  speed:'4G/5G', network:'Tele2',              topup:true,  popular:false, hotspot:true  },
  { id:'se2', provider:'Airalo', logo:'🌐', country:'Sweden',       flag:'🇸🇪', data:'10 GB',      validity:'30 days', price:13.50, speed:'4G/5G', network:'Telia',              topup:true,  popular:true,  hotspot:true  },
  // Norway
  { id:'no1', provider:'Airalo', logo:'🌐', country:'Norway',       flag:'🇳🇴', data:'3 GB',       validity:'30 days', price:8.00,  speed:'4G/5G', network:'Telenor',            topup:true,  popular:false, hotspot:true  },
  { id:'no2', provider:'Airalo', logo:'🌐', country:'Norway',       flag:'🇳🇴', data:'10 GB',      validity:'30 days', price:15.00, speed:'4G/5G', network:'Telia NO',           topup:true,  popular:true,  hotspot:true  },
  // Denmark
  { id:'dk1', provider:'Airalo', logo:'🌐', country:'Denmark',      flag:'🇩🇰', data:'3 GB',       validity:'30 days', price:7.50,  speed:'4G/5G', network:'TDC',                topup:true,  popular:false, hotspot:true  },
  { id:'dk2', provider:'Airalo', logo:'🌐', country:'Denmark',      flag:'🇩🇰', data:'10 GB',      validity:'30 days', price:14.00, speed:'4G/5G', network:'Telenor DK',         topup:true,  popular:true,  hotspot:true  },
  // Poland
  { id:'pl1', provider:'Airalo', logo:'🌐', country:'Poland',       flag:'🇵🇱', data:'3 GB',       validity:'30 days', price:6.50,  speed:'4G/5G', network:'T-Mobile PL',        topup:true,  popular:false, hotspot:true  },
  { id:'pl2', provider:'Airalo', logo:'🌐', country:'Poland',       flag:'🇵🇱', data:'10 GB',      validity:'30 days', price:12.00, speed:'4G/5G', network:'Play',               topup:true,  popular:true,  hotspot:true  },
  // Greece
  { id:'gr1', provider:'Airalo', logo:'🌐', country:'Greece',       flag:'🇬🇷', data:'3 GB',       validity:'30 days', price:7.00,  speed:'4G/5G', network:'Cosmote',            topup:true,  popular:false, hotspot:true  },
  { id:'gr2', provider:'Airalo', logo:'🌐', country:'Greece',       flag:'🇬🇷', data:'10 GB',      validity:'30 days', price:13.00, speed:'4G/5G', network:'Vodafone GR',        topup:true,  popular:true,  hotspot:true  },
  // Ireland
  { id:'ie1', provider:'Airalo', logo:'🌐', country:'Ireland',      flag:'🇮🇪', data:'3 GB',       validity:'30 days', price:7.50,  speed:'4G/5G', network:'Three IE',           topup:true,  popular:false, hotspot:true  },
  { id:'ie2', provider:'Airalo', logo:'🌐', country:'Ireland',      flag:'🇮🇪', data:'10 GB',      validity:'30 days', price:14.00, speed:'4G/5G', network:'Vodafone IE',        topup:true,  popular:true,  hotspot:true  },
  // Czech Republic
  { id:'cz1', provider:'Airalo', logo:'🌐', country:'Czech Republic',flag:'🇨🇿', data:'3 GB',      validity:'30 days', price:6.50,  speed:'4G/5G', network:'T-Mobile CZ',        topup:true,  popular:false, hotspot:true  },
  { id:'cz2', provider:'Airalo', logo:'🌐', country:'Czech Republic',flag:'🇨🇿', data:'10 GB',     validity:'30 days', price:12.00, speed:'4G/5G', network:'O2 CZ',              topup:true,  popular:true,  hotspot:true  },
  // USA
  { id:'us1', provider:'Airalo', logo:'🌐', country:'USA',          flag:'🇺🇸', data:'5 GB',       validity:'30 days', price:12.00, speed:'4G/5G', network:'T-Mobile',           topup:true,  popular:false, hotspot:true  },
  { id:'us2', provider:'Airalo', logo:'🌐', country:'USA',          flag:'🇺🇸', data:'15 GB',      validity:'30 days', price:22.00, speed:'4G/5G', network:'AT&T',               topup:true,  popular:true,  hotspot:true  },
  { id:'us3', provider:'Holafly',logo:'☀️', country:'USA',          flag:'🇺🇸', data:'Unlimited',  validity:'10 days', price:28.00, speed:'5G',    network:'T-Mobile',           topup:false, popular:false, hotspot:false },
  // Canada
  { id:'ca1', provider:'Airalo', logo:'🌐', country:'Canada',       flag:'🇨🇦', data:'5 GB',       validity:'30 days', price:14.00, speed:'4G/5G', network:'Rogers',             topup:true,  popular:false, hotspot:true  },
  { id:'ca2', provider:'Airalo', logo:'🌐', country:'Canada',       flag:'🇨🇦', data:'15 GB',      validity:'30 days', price:26.00, speed:'4G/5G', network:'Bell',               topup:true,  popular:true,  hotspot:true  },
  { id:'ca3', provider:'Nomad',  logo:'🧳', country:'Canada',       flag:'🇨🇦', data:'20 GB',      validity:'30 days', price:32.00, speed:'5G',    network:'Telus',              topup:false, popular:false, hotspot:true  },
  // Mexico
  { id:'mx1', provider:'Airalo', logo:'🌐', country:'Mexico',       flag:'🇲🇽', data:'3 GB',       validity:'30 days', price:9.00,  speed:'4G',    network:'Telcel',             topup:true,  popular:false, hotspot:true  },
  { id:'mx2', provider:'Airalo', logo:'🌐', country:'Mexico',       flag:'🇲🇽', data:'10 GB',      validity:'30 days', price:16.00, speed:'4G/5G', network:'Movistar MX',        topup:true,  popular:true,  hotspot:true  },
  { id:'mx3', provider:'Holafly',logo:'☀️', country:'Mexico',       flag:'🇲🇽', data:'Unlimited',  validity:'10 days', price:25.00, speed:'4G',    network:'Telcel',             topup:false, popular:false, hotspot:false },
  // Brazil
  { id:'br1', provider:'Airalo', logo:'🌐', country:'Brazil',       flag:'🇧🇷', data:'3 GB',       validity:'30 days', price:11.00, speed:'4G',    network:'Claro',              topup:true,  popular:false, hotspot:true  },
  { id:'br2', provider:'Airalo', logo:'🌐', country:'Brazil',       flag:'🇧🇷', data:'10 GB',      validity:'30 days', price:20.00, speed:'4G/5G', network:'TIM / Vivo',         topup:true,  popular:true,  hotspot:true  },
  { id:'br3', provider:'Nomad',  logo:'🧳', country:'Brazil',       flag:'🇧🇷', data:'20 GB',      validity:'30 days', price:32.00, speed:'5G',    network:'Vivo',               topup:false, popular:false, hotspot:true  },
  // Argentina
  { id:'ar1', provider:'Airalo', logo:'🌐', country:'Argentina',    flag:'🇦🇷', data:'3 GB',       validity:'30 days', price:9.00,  speed:'4G',    network:'Claro',              topup:true,  popular:false, hotspot:true  },
  { id:'ar2', provider:'Airalo', logo:'🌐', country:'Argentina',    flag:'🇦🇷', data:'10 GB',      validity:'30 days', price:18.00, speed:'4G',    network:'Personal',           topup:true,  popular:true,  hotspot:true  },
  // Colombia
  { id:'co1', provider:'Airalo', logo:'🌐', country:'Colombia',     flag:'🇨🇴', data:'3 GB',       validity:'30 days', price:9.00,  speed:'4G',    network:'Claro',              topup:true,  popular:false, hotspot:true  },
  { id:'co2', provider:'Airalo', logo:'🌐', country:'Colombia',     flag:'🇨🇴', data:'10 GB',      validity:'30 days', price:18.00, speed:'4G',    network:'Movistar CO',        topup:true,  popular:true,  hotspot:true  },
  // Peru
  { id:'pe1', provider:'Airalo', logo:'🌐', country:'Peru',         flag:'🇵🇪', data:'3 GB',       validity:'30 days', price:9.00,  speed:'4G',    network:'Claro',              topup:true,  popular:false, hotspot:true  },
  { id:'pe2', provider:'Airalo', logo:'🌐', country:'Peru',         flag:'🇵🇪', data:'10 GB',      validity:'30 days', price:17.00, speed:'4G',    network:'Movistar PE',        topup:true,  popular:true,  hotspot:true  },
  // Nigeria
  { id:'ng1', provider:'Airalo', logo:'🌐', country:'Nigeria',      flag:'🇳🇬', data:'1 GB',       validity:'7 days',  price:7.00,  speed:'4G',    network:'MTN',                topup:true,  popular:false, hotspot:true  },
  { id:'ng2', provider:'Airalo', logo:'🌐', country:'Nigeria',      flag:'🇳🇬', data:'5 GB',       validity:'30 days', price:18.00, speed:'4G',    network:'Airtel NG',          topup:true,  popular:true,  hotspot:true  },
  // South Africa
  { id:'za1', provider:'Airalo', logo:'🌐', country:'South Africa', flag:'🇿🇦', data:'1 GB',       validity:'7 days',  price:6.00,  speed:'4G',    network:'MTN',                topup:true,  popular:false, hotspot:true  },
  { id:'za2', provider:'Airalo', logo:'🌐', country:'South Africa', flag:'🇿🇦', data:'5 GB',       validity:'30 days', price:14.00, speed:'4G/5G', network:'Vodacom',            topup:true,  popular:true,  hotspot:true  },
  { id:'za3', provider:'Nomad',  logo:'🧳', country:'South Africa', flag:'🇿🇦', data:'15 GB',      validity:'30 days', price:24.00, speed:'4G/5G', network:'Cell C',             topup:false, popular:false, hotspot:true  },
  // Kenya
  { id:'ke1', provider:'Airalo', logo:'🌐', country:'Kenya',        flag:'🇰🇪', data:'1 GB',       validity:'7 days',  price:5.00,  speed:'4G',    network:'Safaricom',          topup:true,  popular:false, hotspot:true  },
  { id:'ke2', provider:'Airalo', logo:'🌐', country:'Kenya',        flag:'🇰🇪', data:'5 GB',       validity:'30 days', price:14.00, speed:'4G',    network:'Airtel KE',          topup:true,  popular:true,  hotspot:true  },
  // Morocco
  { id:'ma1', provider:'Airalo', logo:'🌐', country:'Morocco',      flag:'🇲🇦', data:'3 GB',       validity:'30 days', price:9.00,  speed:'4G',    network:'Maroc Telecom',      topup:true,  popular:false, hotspot:true  },
  { id:'ma2', provider:'Airalo', logo:'🌐', country:'Morocco',      flag:'🇲🇦', data:'10 GB',      validity:'30 days', price:18.00, speed:'4G',    network:'Orange MA',          topup:true,  popular:true,  hotspot:true  },
  // Ghana
  { id:'gh1', provider:'Airalo', logo:'🌐', country:'Ghana',        flag:'🇬🇭', data:'1 GB',       validity:'7 days',  price:5.00,  speed:'4G',    network:'MTN GH',             topup:true,  popular:false, hotspot:true  },
  { id:'gh2', provider:'Airalo', logo:'🌐', country:'Ghana',        flag:'🇬🇭', data:'5 GB',       validity:'30 days', price:14.00, speed:'4G',    network:'Vodafone GH',        topup:true,  popular:true,  hotspot:true  },
  // Tanzania
  { id:'tz1', provider:'Airalo', logo:'🌐', country:'Tanzania',     flag:'🇹🇿', data:'1 GB',       validity:'7 days',  price:5.00,  speed:'4G',    network:'Vodacom TZ',         topup:true,  popular:false, hotspot:true  },
  { id:'tz2', provider:'Airalo', logo:'🌐', country:'Tanzania',     flag:'🇹🇿', data:'5 GB',       validity:'30 days', price:14.00, speed:'4G',    network:'Airtel TZ',          topup:true,  popular:true,  hotspot:true  },
  // Ethiopia
  { id:'et1', provider:'Airalo', logo:'🌐', country:'Ethiopia',     flag:'🇪🇹', data:'1 GB',       validity:'7 days',  price:5.50,  speed:'4G',    network:'Ethio Telecom',      topup:true,  popular:false, hotspot:true  },
  { id:'et2', provider:'Airalo', logo:'🌐', country:'Ethiopia',     flag:'🇪🇹', data:'3 GB',       validity:'30 days', price:12.00, speed:'4G',    network:'Safaricom ET',       topup:true,  popular:true,  hotspot:true  },
  // Australia
  { id:'au1', provider:'Nomad',  logo:'🧳', country:'Australia',    flag:'🇦🇺', data:'5 GB',       validity:'30 days', price:12.00, speed:'4G/5G', network:'Telstra',            topup:true,  popular:false, hotspot:true  },
  { id:'au2', provider:'Nomad',  logo:'🧳', country:'Australia',    flag:'🇦🇺', data:'15 GB',      validity:'30 days', price:22.00, speed:'4G/5G', network:'Telstra',            topup:true,  popular:true,  hotspot:true  },
  { id:'au3', provider:'Holafly',logo:'☀️', country:'Australia',    flag:'🇦🇺', data:'Unlimited',  validity:'10 days', price:28.00, speed:'4G',    network:'Optus',              topup:false, popular:false, hotspot:false },
  // New Zealand
  { id:'nz1', provider:'Airalo', logo:'🌐', country:'New Zealand',  flag:'🇳🇿', data:'1 GB',       validity:'7 days',  price:5.00,  speed:'4G/5G', network:'Spark',              topup:true,  popular:false, hotspot:true  },
  { id:'nz2', provider:'Airalo', logo:'🌐', country:'New Zealand',  flag:'🇳🇿', data:'5 GB',       validity:'30 days', price:14.00, speed:'4G/5G', network:'Vodafone NZ',        topup:true,  popular:true,  hotspot:true  },
  { id:'nz3', provider:'Nomad',  logo:'🧳', country:'New Zealand',  flag:'🇳🇿', data:'15 GB',      validity:'30 days', price:24.00, speed:'4G/5G', network:'2degrees',           topup:false, popular:false, hotspot:true  },
];

const SPEED_COLORS: Record<string, string> = { '5G': '#10B981', '4G/5G': '#0066CC', '4G': '#8B5CF6' };

export default function ESimScreen() {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const showToast = useToast();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [search, setSearch] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('All');
  const [selectedCountry, setSelectedCountry] = useState('Japan');
  const [sortBy, setSortBy] = useState<'price' | 'data'>('price');
  const [selectedPlan, setSelectedPlan] = useState<DataPlan | null>(null);
  const [purchasing, setPurchasing] = useState(false);

  const filteredDestinations = useMemo(() => {
    return Object.entries(DESTINATIONS).filter(([name, info]) => {
      const matchesRegion = selectedRegion === 'All' || info.region === selectedRegion;
      const matchesSearch = name.toLowerCase().includes(search.toLowerCase());
      return matchesRegion && matchesSearch;
    }).map(([name]) => name);
  }, [search, selectedRegion]);

  const sorted = useMemo(() => {
    const plans = PLANS.filter(p => p.country === selectedCountry);
    return [...plans].sort((a, b) =>
      sortBy === 'price' ? a.price - b.price : (parseFloat(a.data) || 9999) - (parseFloat(b.data) || 9999)
    );
  }, [selectedCountry, sortBy]);

  const purchase = async () => {
    if (!selectedPlan) return;
    setPurchasing(true);
    await new Promise(r => setTimeout(r, 2000));
    setPurchasing(false);
    setSelectedPlan(null);
    showToast(`eSIM for ${selectedPlan.country} purchased! Check your email for QR code.`, 'success');
  };

  const destInfo = DESTINATIONS[selectedCountry];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>eSIM & Data Plans</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={styles.hero}>
          <Ionicons name="cellular-outline" size={32} color="#0066CC" />
          <View style={{ flex: 1 }}>
            <Text style={styles.heroTitle}>Stay connected abroad</Text>
            <Text style={styles.heroSub}>Instant eSIM · 58 countries · No physical SIM needed</Text>
          </View>
        </View>

        {/* Steps */}
        <View style={styles.stepsRow}>
          {[
            { icon: 'search-outline',   label: 'Choose plan' },
            { icon: 'card-outline',     label: 'Pay securely' },
            { icon: 'qr-code-outline',  label: 'Scan QR code' },
            { icon: 'wifi-outline',     label: 'Connected!' },
          ].map((s, i) => (
            <React.Fragment key={s.label}>
              <View style={styles.step}>
                <View style={styles.stepIcon}><Ionicons name={s.icon as any} size={16} color="#0066CC" /></View>
                <Text style={styles.stepLabel}>{s.label}</Text>
              </View>
              {i < 3 && <Ionicons name="chevron-forward" size={14} color={theme.textMuted} />}
            </React.Fragment>
          ))}
        </View>

        {/* Region tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.regionScroll} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
          {REGIONS.map(r => (
            <TouchableOpacity key={r} style={[styles.regionTab, selectedRegion === r && styles.regionTabActive]} onPress={() => setSelectedRegion(r)}>
              <Text style={[styles.regionTabText, selectedRegion === r && styles.regionTabTextActive]}>{r}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Search */}
        <View style={styles.searchRow}>
          <Ionicons name="search-outline" size={15} color={theme.textSub} />
          <TextInput
            style={styles.searchInput} value={search} onChangeText={setSearch}
            placeholder="Search country…" placeholderTextColor={theme.placeholder}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={16} color={theme.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {/* Country chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.destScroll} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
          {filteredDestinations.length === 0 ? (
            <Text style={{ color: theme.textMuted, fontSize: 13, alignSelf: 'center', paddingVertical: 8 }}>No countries found</Text>
          ) : filteredDestinations.map(dest => {
            const info = DESTINATIONS[dest];
            return (
              <TouchableOpacity
                key={dest}
                style={[styles.destChip, selectedCountry === dest && styles.destChipActive]}
                onPress={() => setSelectedCountry(dest)}
                activeOpacity={0.7}
              >
                <Text style={styles.destFlag}>{info.flag}</Text>
                <Text style={[styles.destName, selectedCountry === dest && styles.destNameActive]}>{dest}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Plans header */}
        <View style={styles.plansHeader}>
          <Text style={styles.sectionTitle}>{destInfo?.flag} {selectedCountry} Plans</Text>
          <View style={styles.sortRow}>
            <TouchableOpacity style={[styles.sortBtn, sortBy === 'price' && styles.sortBtnActive]} onPress={() => setSortBy('price')}>
              <Text style={[styles.sortText, sortBy === 'price' && styles.sortTextActive]}>Price</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.sortBtn, sortBy === 'data' && styles.sortBtnActive]} onPress={() => setSortBy('data')}>
              <Text style={[styles.sortText, sortBy === 'data' && styles.sortTextActive]}>Data</Text>
            </TouchableOpacity>
          </View>
        </View>

        {sorted.length === 0 ? (
          <View style={styles.noPlans}>
            <Ionicons name="wifi-outline" size={36} color={theme.textMuted} />
            <Text style={styles.noPlansText}>No plans available for {selectedCountry}</Text>
          </View>
        ) : sorted.map(plan => (
          <View key={plan.id} style={styles.planCard}>
            {plan.popular && (
              <View style={styles.popularBadge}><Text style={styles.popularText}>Most Popular</Text></View>
            )}
            <View style={styles.planTop}>
              <View style={styles.planLeft}>
                <ProviderLogo provider={plan.provider} />
                <View>
                  <Text style={styles.planProvider}>{plan.provider}</Text>
                  <Text style={styles.planNetwork}>{plan.network}</Text>
                </View>
              </View>
              <View style={[styles.speedBadge, { backgroundColor: SPEED_COLORS[plan.speed] + '20' }]}>
                <Text style={[styles.speedText, { color: SPEED_COLORS[plan.speed] }]}>{plan.speed}</Text>
              </View>
            </View>

            <View style={styles.planMid}>
              <View style={styles.planStat}>
                <Text style={styles.planStatVal}>{plan.data}</Text>
                <Text style={styles.planStatLabel}>Data</Text>
              </View>
              <View style={styles.planDivider} />
              <View style={styles.planStat}>
                <Text style={styles.planStatVal}>{plan.validity}</Text>
                <Text style={styles.planStatLabel}>Validity</Text>
              </View>
              <View style={styles.planDivider} />
              <View style={styles.planStat}>
                <Text style={[styles.planStatVal, { color: '#0066CC' }]}>${plan.price.toFixed(2)}</Text>
                <Text style={styles.planStatLabel}>Price</Text>
              </View>
            </View>

            <View style={styles.planFeatures}>
              {plan.hotspot && (
                <View style={styles.featChip}>
                  <Ionicons name="wifi-outline" size={11} color="#10B981" />
                  <Text style={styles.featText}>Hotspot</Text>
                </View>
              )}
              {plan.topup && (
                <View style={styles.featChip}>
                  <Ionicons name="add-circle-outline" size={11} color="#10B981" />
                  <Text style={styles.featText}>Top-up</Text>
                </View>
              )}
              <View style={styles.featChip}>
                <Ionicons name="flash-outline" size={11} color="#10B981" />
                <Text style={styles.featText}>Instant</Text>
              </View>
            </View>

            <TouchableOpacity style={styles.buyBtn} onPress={() => setSelectedPlan(plan)} activeOpacity={0.85}>
              <Text style={styles.buyBtnText}>Buy eSIM · ${plan.price.toFixed(2)}</Text>
            </TouchableOpacity>
          </View>
        ))}

        <View style={styles.compatNote}>
          <Ionicons name="phone-portrait-outline" size={16} color="#F59E0B" />
          <Text style={styles.compatText}>
            eSIM requires an unlocked iPhone XS+ or compatible Android. Check Settings → Cellular before purchasing.
          </Text>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Purchase modal */}
      {selectedPlan && (
        <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setSelectedPlan(null)}>
          <SafeAreaView style={styles.modal}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setSelectedPlan(null)}>
                <Ionicons name="close" size={24} color={theme.text} />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Confirm Purchase</Text>
              <View style={{ width: 24 }} />
            </View>
            <ScrollView contentContainerStyle={styles.modalBody}>
              <View style={styles.modalSummary}>
                <Text style={styles.modalSummaryFlag}>{selectedPlan.flag}</Text>
                <Text style={styles.modalSummaryCountry}>{selectedPlan.country}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
                  <ProviderLogo provider={selectedPlan.provider} />
                  <Text style={styles.modalSummaryProvider}>{selectedPlan.provider} · {selectedPlan.network}</Text>
                </View>
              </View>
              {[
                { label: 'Data',     val: selectedPlan.data },
                { label: 'Validity', val: selectedPlan.validity },
                { label: 'Speed',    val: selectedPlan.speed },
                { label: 'Hotspot',  val: selectedPlan.hotspot ? 'Included' : 'Not included' },
                { label: 'Top-up',   val: selectedPlan.topup  ? 'Available' : 'Not available' },
              ].map(r => (
                <View key={r.label} style={styles.modalRow}>
                  <Text style={styles.modalLabel}>{r.label}</Text>
                  <Text style={styles.modalVal}>{r.val}</Text>
                </View>
              ))}
              <View style={[styles.modalRow, styles.modalTotal]}>
                <Text style={styles.modalTotalLabel}>Total</Text>
                <Text style={styles.modalTotalVal}>${selectedPlan.price.toFixed(2)}</Text>
              </View>
              <View style={styles.qrNote}>
                <Ionicons name="qr-code-outline" size={18} color="#0066CC" />
                <Text style={styles.qrNoteText}>
                  After purchase, a QR code is sent to your email. Scan it in Settings → Cellular → Add eSIM.
                </Text>
              </View>
              <TouchableOpacity style={styles.purchaseBtn} onPress={purchase} disabled={purchasing} activeOpacity={0.85}>
                {purchasing
                  ? <ActivityIndicator color="white" size="small" />
                  : <Text style={styles.purchaseBtnText}>Pay ${selectedPlan.price.toFixed(2)} · Activate eSIM</Text>}
              </TouchableOpacity>
            </ScrollView>
          </SafeAreaView>
        </Modal>
      )}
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
    body: { padding: 16 },
    hero: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      backgroundColor: '#EFF6FF', borderRadius: 14, padding: 16, marginBottom: 16,
    },
    heroTitle: { fontSize: 15, fontWeight: '700', color: t.text },
    heroSub: { fontSize: 12, color: t.textSub, marginTop: 2 },
    stepsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 16, gap: 4 },
    step: { alignItems: 'center', gap: 5 },
    stepIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#EFF6FF', justifyContent: 'center', alignItems: 'center' },
    stepLabel: { fontSize: 10, color: t.textSub, fontWeight: '600', textAlign: 'center', maxWidth: 48 },
    regionScroll: { marginBottom: 12, marginHorizontal: -16 },
    regionTab: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: t.card, borderWidth: 1, borderColor: t.border },
    regionTabActive: { backgroundColor: '#0066CC', borderColor: '#0066CC' },
    regionTabText: { fontSize: 13, fontWeight: '600', color: t.textSub },
    regionTabTextActive: { color: 'white' },
    searchRow: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      backgroundColor: t.card, borderRadius: 10, borderWidth: 1, borderColor: t.border,
      paddingHorizontal: 12, paddingVertical: 8, marginBottom: 12,
    },
    searchInput: { flex: 1, fontSize: 14, color: t.text },
    destScroll: { marginBottom: 20, marginHorizontal: -16 },
    destChip: {
      flexDirection: 'row', alignItems: 'center', gap: 6,
      paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20,
      backgroundColor: t.card, borderWidth: 1, borderColor: t.border,
    },
    destChipActive: { backgroundColor: '#0066CC', borderColor: '#0066CC' },
    destFlag: { fontSize: 16 },
    destName: { fontSize: 13, fontWeight: '600', color: t.textSub },
    destNameActive: { color: 'white' },
    plansHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    sortRow: { flexDirection: 'row', gap: 4 },
    sortBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, backgroundColor: t.card, borderWidth: 1, borderColor: t.border },
    sortBtnActive: { backgroundColor: '#0066CC', borderColor: '#0066CC' },
    sortText: { fontSize: 12, fontWeight: '600', color: t.textSub },
    sortTextActive: { color: 'white' },
    sectionTitle: { fontSize: 15, fontWeight: '700', color: t.text },
    noPlans: { alignItems: 'center', paddingVertical: 40, gap: 10 },
    noPlansText: { fontSize: 14, color: t.textMuted },
    planCard: {
      backgroundColor: t.card, borderRadius: 16, padding: 14, marginBottom: 12,
      borderWidth: 1, borderColor: t.border, overflow: 'hidden',
    },
    popularBadge: {
      position: 'absolute', top: 0, right: 0,
      backgroundColor: '#F59E0B', paddingHorizontal: 10, paddingVertical: 4,
      borderBottomLeftRadius: 10,
    },
    popularText: { fontSize: 11, fontWeight: '700', color: 'white' },
    planTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, marginTop: 4 },
    planLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    planLogo: { fontSize: 24 },
    planProvider: { fontSize: 14, fontWeight: '700', color: t.text },
    planNetwork: { fontSize: 11, color: t.textSub, marginTop: 1 },
    speedBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
    speedText: { fontSize: 12, fontWeight: '700' },
    planMid: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', marginBottom: 12, backgroundColor: t.surface, borderRadius: 10, padding: 12 },
    planStat: { alignItems: 'center' },
    planStatVal: { fontSize: 16, fontWeight: '800', color: t.text },
    planStatLabel: { fontSize: 11, color: t.textSub, marginTop: 2 },
    planDivider: { width: 1, height: 30, backgroundColor: t.border },
    planFeatures: { flexDirection: 'row', gap: 8, marginBottom: 12 },
    featChip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F0FDF4', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 },
    featText: { fontSize: 11, color: '#10B981', fontWeight: '600' },
    buyBtn: { backgroundColor: '#0066CC', borderRadius: 10, padding: 12, alignItems: 'center' },
    buyBtnText: { color: 'white', fontWeight: '700', fontSize: 14 },
    compatNote: {
      flexDirection: 'row', gap: 10, backgroundColor: '#FFFBEB',
      borderRadius: 12, padding: 14, marginTop: 4, alignItems: 'flex-start',
    },
    compatText: { flex: 1, fontSize: 12, color: '#92400E', lineHeight: 18 },
    modal: { flex: 1, backgroundColor: t.background },
    modalHeader: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      padding: 16, borderBottomWidth: 1, borderBottomColor: t.border,
    },
    modalTitle: { fontSize: 17, fontWeight: '700', color: t.text },
    modalBody: { padding: 20 },
    modalSummary: { alignItems: 'center', marginBottom: 24 },
    modalSummaryFlag: { fontSize: 48, marginBottom: 8 },
    modalSummaryCountry: { fontSize: 22, fontWeight: '800', color: t.text },
    modalSummaryProvider: { fontSize: 13, color: t.textSub, marginTop: 4 },
    modalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: t.border },
    modalLabel: { fontSize: 14, color: t.textSub },
    modalVal: { fontSize: 14, fontWeight: '600', color: t.text },
    modalTotal: { borderBottomWidth: 0, paddingTop: 14 },
    modalTotalLabel: { fontSize: 16, fontWeight: '700', color: t.text },
    modalTotalVal: { fontSize: 26, fontWeight: '800', color: '#0066CC' },
    qrNote: { flexDirection: 'row', gap: 10, backgroundColor: '#EFF6FF', borderRadius: 10, padding: 12, marginVertical: 20, alignItems: 'flex-start' },
    qrNoteText: { flex: 1, fontSize: 12, color: '#1E3A5F', lineHeight: 18 },
    purchaseBtn: { backgroundColor: '#0066CC', borderRadius: 14, padding: 16, alignItems: 'center' },
    purchaseBtnText: { color: 'white', fontWeight: '700', fontSize: 15 },
  });
}
