import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, ViewStyle } from 'react-native';

interface Props {
  progress: number;         // 0–100
  color?: string;
  trackColor?: string;
  height?: number;
  style?: ViewStyle;
}

export default function AnimatedProgressBar({
  progress,
  color = '#0066CC',
  trackColor = '#E2E8F0',
  height = 8,
  style,
}: Props) {
  const animWidth = useRef(new Animated.Value(0)).current;
  const clamped = Math.min(100, Math.max(0, progress));

  useEffect(() => {
    Animated.spring(animWidth, {
      toValue: clamped,
      useNativeDriver: false,
      tension: 55,
      friction: 9,
    }).start();
  }, [clamped]);

  return (
    <View style={[{ backgroundColor: trackColor, borderRadius: height / 2, overflow: 'hidden', height }, style]}>
      <Animated.View
        style={{
          height,
          borderRadius: height / 2,
          backgroundColor: color,
          width: animWidth.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }),
        }}
      />
    </View>
  );
}
