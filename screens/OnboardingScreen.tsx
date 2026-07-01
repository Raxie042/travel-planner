import React, { useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Dimensions, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme, ThemeColors } from '../contexts/ThemeContext';

const { width } = Dimensions.get('window');

export const ONBOARDING_KEY = '@travelgenius_onboarded';

const SLIDES = [
  {
    icon: 'sparkles-outline' as const,
    iconColor: '#3B9EFF',
    bg: '#1E3A5F',
    title: 'Plan smarter with AI',
    subtitle: 'Describe your dream trip in plain English. AI curates perfect stays, flights, and itineraries — in seconds.',
    accent: '#3B9EFF',
  },
  {
    icon: 'airplane-outline' as const,
    iconColor: '#34D399',
    bg: '#064E3B',
    title: 'Book directly. Zero markups.',
    subtitle: 'Search real flights and hotels with all fees shown upfront. No redirects, no hidden charges, no surprises.',
    accent: '#34D399',
  },
  {
    icon: 'earth-outline' as const,
    iconColor: '#A78BFA',
    bg: '#3B0764',
    title: 'Explore anywhere',
    subtitle: 'Price alerts, currency converter, visa info, packing lists, emergency contacts — everything you need in one place.',
    accent: '#A78BFA',
  },
];

export default function OnboardingScreen({ onDone }: { onDone: () => void }) {
  const theme = useTheme();
  const [page, setPage] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const dotAnims = useRef(SLIDES.map((_, i) => new Animated.Value(i === 0 ? 1 : 0))).current;

  const goTo = (index: number) => {
    scrollRef.current?.scrollTo({ x: index * width, animated: true });
    SLIDES.forEach((_, i) => {
      Animated.spring(dotAnims[i], {
        toValue: i === index ? 1 : 0,
        useNativeDriver: false,
        tension: 80,
        friction: 8,
      }).start();
    });
    setPage(index);
  };

  const finish = async () => {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
    onDone();
  };

  const slide = SLIDES[page];

  return (
    <View style={[styles.root, { backgroundColor: slide.bg }]}>
      <SafeAreaView style={styles.safe}>
        {/* Skip */}
        <TouchableOpacity style={styles.skipBtn} onPress={finish}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>

        {/* Slides */}
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          scrollEnabled={false}
          style={styles.slideScroll}
        >
          {SLIDES.map((s, i) => (
            <View key={i} style={styles.slide}>
              {/* Large icon bubble */}
              <View style={[styles.iconWrap, { backgroundColor: s.accent + '22', borderColor: s.accent + '44' }]}>
                <View style={[styles.iconInner, { backgroundColor: s.accent + '33' }]}>
                  <Ionicons name={s.icon} size={72} color={s.accent} />
                </View>
              </View>

              <Text style={styles.title}>{s.title}</Text>
              <Text style={styles.subtitle}>{s.subtitle}</Text>
            </View>
          ))}
        </ScrollView>

        {/* Dots */}
        <View style={styles.dots}>
          {SLIDES.map((s, i) => {
            const dotWidth = dotAnims[i].interpolate({ inputRange: [0, 1], outputRange: [8, 28] });
            const dotOpacity = dotAnims[i].interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });
            return (
              <TouchableOpacity key={i} onPress={() => goTo(i)}>
                <Animated.View style={[styles.dot, { width: dotWidth, opacity: dotOpacity, backgroundColor: slide.accent }]} />
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Buttons */}
        <View style={styles.btnRow}>
          {page > 0 && (
            <TouchableOpacity style={styles.backBtn} onPress={() => goTo(page - 1)}>
              <Ionicons name="chevron-back" size={22} color="rgba(255,255,255,0.7)" />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.nextBtn, { backgroundColor: slide.accent, flex: page === 0 ? 1 : undefined }]}
            onPress={page < SLIDES.length - 1 ? () => goTo(page + 1) : finish}
            activeOpacity={0.85}
          >
            {page < SLIDES.length - 1 ? (
              <>
                <Text style={styles.nextText}>Next</Text>
                <Ionicons name="arrow-forward" size={18} color="white" />
              </>
            ) : (
              <>
                <Ionicons name="sparkles" size={18} color="white" />
                <Text style={styles.nextText}>Get Started</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Progress line */}
        <View style={styles.progressTrack}>
          <View style={[styles.progressBar, { width: `${((page + 1) / SLIDES.length) * 100}%` as any, backgroundColor: slide.accent }]} />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  skipBtn: { alignSelf: 'flex-end', paddingHorizontal: 20, paddingVertical: 12, marginTop: 4 },
  skipText: { fontSize: 15, color: 'rgba(255,255,255,0.6)', fontWeight: '500' },
  slideScroll: { flex: 1 },
  slide: { width, flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 36, paddingBottom: 20 },
  iconWrap: { width: 180, height: 180, borderRadius: 90, justifyContent: 'center', alignItems: 'center', borderWidth: 1, marginBottom: 44 },
  iconInner: { width: 140, height: 140, borderRadius: 70, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 28, fontWeight: 'bold', color: 'white', textAlign: 'center', marginBottom: 18, lineHeight: 36 },
  subtitle: { fontSize: 16, color: 'rgba(255,255,255,0.75)', textAlign: 'center', lineHeight: 24 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 28 },
  dot: { height: 8, borderRadius: 4 },
  btnRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 24, marginBottom: 16 },
  backBtn: { width: 48, height: 52, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.12)', justifyContent: 'center', alignItems: 'center' },
  nextBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 16, borderRadius: 16 },
  nextText: { fontSize: 17, fontWeight: 'bold', color: 'white' },
  progressTrack: { height: 3, backgroundColor: 'rgba(255,255,255,0.12)', marginHorizontal: 24, borderRadius: 2, marginBottom: 8 },
  progressBar: { height: 3, borderRadius: 2 },
});
