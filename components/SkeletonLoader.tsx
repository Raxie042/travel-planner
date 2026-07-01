import React, { useEffect, useRef } from 'react';
import { Animated, View, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../contexts/ThemeContext';

interface ItemProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export function SkeletonItem({ width = '100%', height = 18, borderRadius = 8, style }: ItemProps) {
  const theme = useTheme();
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.85, duration: 750, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.4, duration: 750, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <Animated.View style={[{ width: width as any, height, borderRadius, backgroundColor: theme.skeletonBase }, { opacity }, style]} />
  );
}

export function SkeletonHomeScreen() {
  return (
    <View style={{ padding: 16, gap: 16 }}>
      <SkeletonItem width="65%" height={26} borderRadius={8} />
      <SkeletonItem width="45%" height={16} borderRadius={6} />
      <SkeletonItem width="100%" height={76} borderRadius={14} style={{ marginTop: 4 }} />
      <View style={sk.row}>
        <SkeletonItem width={76} height={76} borderRadius={14} />
        <SkeletonItem width={76} height={76} borderRadius={14} />
        <SkeletonItem width={76} height={76} borderRadius={14} />
        <SkeletonItem width={76} height={76} borderRadius={14} />
      </View>
      {[1, 2, 3].map(i => (
        <View key={i} style={sk.listRow}>
          <SkeletonItem width={56} height={56} borderRadius={12} />
          <View style={{ flex: 1, gap: 8 }}>
            <SkeletonItem width="75%" height={15} borderRadius={6} />
            <SkeletonItem width="50%" height={12} borderRadius={5} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function SkeletonPropertyList() {
  return (
    <View style={{ padding: 16, gap: 14 }}>
      {[1, 2, 3].map(i => (
        <View key={i} style={sk.card}>
          <SkeletonItem width="100%" height={160} borderRadius={12} style={{ marginBottom: 12 }} />
          <SkeletonItem width="85%" height={16} borderRadius={6} style={{ marginBottom: 8 }} />
          <SkeletonItem width="60%" height={13} borderRadius={5} style={{ marginBottom: 8 }} />
          <SkeletonItem width="35%" height={18} borderRadius={6} />
        </View>
      ))}
    </View>
  );
}

export function SkeletonTripList() {
  return (
    <View style={{ padding: 16, gap: 10 }}>
      {[1, 2, 3, 4].map(i => (
        <View key={i} style={sk.listRow}>
          <SkeletonItem width={52} height={52} borderRadius={10} />
          <View style={{ flex: 1, gap: 8 }}>
            <SkeletonItem width="70%" height={15} borderRadius={6} />
            <SkeletonItem width="45%" height={12} borderRadius={5} />
          </View>
          <SkeletonItem width={60} height={24} borderRadius={12} />
        </View>
      ))}
    </View>
  );
}

export function SkeletonFlightSearch() {
  return (
    <View style={{ padding: 16, gap: 16 }}>
      <SkeletonItem width="100%" height={48} borderRadius={12} />
      <SkeletonItem width="100%" height={160} borderRadius={20} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[1, 2, 3].map(i => <SkeletonItem key={i} width={80} height={32} borderRadius={20} />)}
      </View>
      {[1, 2, 3].map(i => (
        <View key={i} style={{ gap: 10 }}>
          <SkeletonItem width="100%" height={120} borderRadius={16} />
        </View>
      ))}
    </View>
  );
}

export function SkeletonProfile() {
  return (
    <View style={{ gap: 12 }}>
      <SkeletonItem width="100%" height={160} borderRadius={0} />
      <View style={{ paddingHorizontal: 16, gap: 12 }}>
        <SkeletonItem width="100%" height={80} borderRadius={14} />
        <SkeletonItem width="100%" height={120} borderRadius={14} />
        {[1, 2, 3, 4].map(i => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 }}>
            <SkeletonItem width={36} height={36} borderRadius={18} />
            <SkeletonItem width="60%" height={14} borderRadius={6} />
          </View>
        ))}
      </View>
    </View>
  );
}

const sk = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  listRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: 'transparent', borderRadius: 14, padding: 14,
  },
  card: {
    backgroundColor: 'transparent', borderRadius: 16, padding: 14,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
  },
});
