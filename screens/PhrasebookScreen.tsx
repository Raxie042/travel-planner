import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../lib/api';

export default function PhrasebookScreen({ route, navigation }: any) {
  const { destination: paramDest } = route.params || {};
  const [destination, setDestination] = useState(paramDest || '');
  const [inputDest, setInputDest] = useState(paramDest || '');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(!!paramDest);
  const [activeCategory, setActiveCategory] = useState(0);
  const [copiedKey, setCopiedKey] = useState('');

  useEffect(() => { if (paramDest) load(paramDest); }, []);

  const load = async (dest: string) => {
    setLoading(true);
    setData(null);
    setActiveCategory(0);
    try {
      const res = await api.get(`/api/ai/phrasebook?destination=${encodeURIComponent(dest)}`);
      setData(res.data?.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const search = () => {
    if (!inputDest.trim()) return;
    setDestination(inputDest.trim());
    load(inputDest.trim());
  };

  const copy = (text: string, key: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 2000);
  };

  const categories = data?.categories || [];
  const active = categories[activeCategory];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="chevron-back" size={22} color="#0066CC" /></TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Phrasebook</Text>
          {data && <Text style={styles.headerSub}>{data.language} · {destination}</Text>}
        </View>
        <View style={{ width: 32 }} />
      </View>

      {/* Destination search */}
      <View style={styles.searchBar}>
        <TextInput
          style={styles.searchInput}
          value={inputDest}
          onChangeText={setInputDest}
          placeholder="Enter destination (e.g. Tokyo, Paris...)"
          placeholderTextColor="#9CA3AF"
          onSubmitEditing={search}
          returnKeyType="search"
        />
        <TouchableOpacity style={styles.searchBtn} onPress={search}>
          <Ionicons name="search" size={18} color="white" />
        </TouchableOpacity>
      </View>

      {loading && <View style={styles.loader}><ActivityIndicator size="large" color="#0066CC" /></View>}

      {!loading && !data && (
        <View style={styles.emptyState}>
          <Ionicons name="chatbubbles-outline" size={56} color="#CBD5E1" />
          <Text style={styles.emptyTitle}>Learn Local Phrases</Text>
          <Text style={styles.emptySub}>Enter a destination above to get essential phrases, translations and pronunciation tips</Text>
        </View>
      )}

      {!loading && data && (
        <>
          {/* Language info */}
          <View style={styles.langBar}>
            <View style={styles.langInfo}>
              <Text style={styles.langName}>{data.language}</Text>
              {data.script && data.script !== 'Latin' && <Text style={styles.scriptName}>Script: {data.script}</Text>}
            </View>
            <Text style={styles.tipText}>Tap phrase to copy</Text>
          </View>

          {/* Category tabs */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 10 }}>
            {categories.map((cat: any, i: number) => (
              <TouchableOpacity key={i} style={[styles.catTab, activeCategory === i && styles.catTabActive]} onPress={() => setActiveCategory(i)}>
                <Ionicons name={(cat.icon || 'chatbubble-outline') as any} size={14} color={activeCategory === i ? 'white' : '#0066CC'} />
                <Text style={[styles.catTabText, activeCategory === i && styles.catTabTextActive]}>{cat.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </>
      )}

      <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
        {active?.phrases?.map((phrase: any, i: number) => {
          const key = `${activeCategory}:${i}`;
          const copied = copiedKey === key;
          return (
            <TouchableOpacity key={i} style={styles.phraseCard} onPress={() => copy(phrase.local, key)} activeOpacity={0.8}>
              <View style={styles.phraseTop}>
                <Text style={styles.english}>{phrase.english}</Text>
                {copied ? (
                  <View style={styles.copiedBadge}><Text style={styles.copiedText}>Copied!</Text></View>
                ) : (
                  <Ionicons name="copy-outline" size={16} color="#94A3B8" />
                )}
              </View>
              <Text style={styles.local}>{phrase.local}</Text>
              {phrase.romanized && phrase.romanized !== phrase.local && (
                <Text style={styles.romanized}>{phrase.romanized}</Text>
              )}
              {phrase.pronunciation_tip ? (
                <View style={styles.tipRow}>
                  <Ionicons name="volume-medium-outline" size={13} color="#3B82F6" />
                  <Text style={styles.pronunciationTip}>{phrase.pronunciation_tip}</Text>
                </View>
              ) : null}
            </TouchableOpacity>
          );
        })}
        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  loader: { paddingTop: 60, alignItems: 'center' },
  searchBar: { flexDirection: 'row', gap: 10, padding: 12, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  searchInput: { flex: 1, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: '#1E293B' },
  searchBtn: { backgroundColor: '#0066CC', borderRadius: 10, paddingHorizontal: 16, justifyContent: 'center', alignItems: 'center' },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40, gap: 12 },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', color: '#94A3B8' },
  emptySub: { fontSize: 14, color: '#CBD5E1', textAlign: 'center', lineHeight: 20 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  headerCenter: { alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#1E293B' },
  headerSub: { fontSize: 11, color: '#64748B', marginTop: 1 },
  langBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#EFF6FF', borderBottomWidth: 1, borderBottomColor: '#BFDBFE' },
  langInfo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  langName: { fontSize: 14, fontWeight: 'bold', color: '#1E3A8A' },
  scriptName: { fontSize: 12, color: '#3B82F6' },
  tipText: { fontSize: 11, color: '#3B82F6' },
  catScroll: { backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  catTab: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#BFDBFE' },
  catTabActive: { backgroundColor: '#0066CC', borderColor: '#0066CC' },
  catTabText: { fontSize: 12, fontWeight: '600', color: '#0066CC' },
  catTabTextActive: { color: 'white' },
  phraseCard: { backgroundColor: 'white', marginHorizontal: 16, marginTop: 10, borderRadius: 14, padding: 16, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  phraseTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  english: { fontSize: 14, color: '#64748B', fontWeight: '500' },
  copiedBadge: { backgroundColor: '#D1FAE5', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  copiedText: { fontSize: 11, color: '#065F46', fontWeight: '600' },
  local: { fontSize: 22, fontWeight: 'bold', color: '#1E293B', marginBottom: 4 },
  romanized: { fontSize: 14, color: '#0066CC', fontWeight: '500', marginBottom: 4 },
  tipRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
  pronunciationTip: { fontSize: 12, color: '#3B82F6', flex: 1 },
});
