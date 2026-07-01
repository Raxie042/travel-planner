import React, { useRef } from 'react';
import {
  Animated, PanResponder, View, Text, StyleSheet,
  TouchableOpacity, Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const SCREEN_W = Dimensions.get('window').width;
const DELETE_W = 80;
const THRESHOLD = -DELETE_W * 0.6;

interface Props {
  children: React.ReactNode;
  onDelete: () => void;
  deleteLabel?: string;
}

export default function SwipeableRow({ children, onDelete, deleteLabel = 'Delete' }: Props) {
  const translateX = useRef(new Animated.Value(0)).current;
  const rowHeight  = useRef(new Animated.Value(1)).current;
  const rowOpacity = useRef(new Animated.Value(1)).current;

  const close = () =>
    Animated.spring(translateX, { toValue: 0, useNativeDriver: true, tension: 80, friction: 10 }).start();

  const open = () =>
    Animated.spring(translateX, { toValue: -DELETE_W, useNativeDriver: true, tension: 80, friction: 10 }).start();

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6 && Math.abs(g.dy) < Math.abs(g.dx),
      onPanResponderGrant: () => { (translateX as any).stopAnimation(); },
      onPanResponderMove: (_, g) => {
        const val = Math.min(0, Math.max(g.dx, -DELETE_W - 10));
        translateX.setValue(val);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dx < THRESHOLD) open(); else close();
      },
    })
  ).current;

  const confirmDelete = () => {
    Animated.parallel([
      Animated.timing(rowOpacity, { toValue: 0, duration: 200, useNativeDriver: true }),
      Animated.timing(translateX, { toValue: -SCREEN_W, duration: 260, useNativeDriver: true }),
    ]).start(onDelete);
  };

  const deleteOpacity = translateX.interpolate({
    inputRange: [-DELETE_W, -10, 0],
    outputRange: [1, 0.4, 0],
    extrapolate: 'clamp',
  });

  return (
    <View style={styles.wrapper}>
      {/* Red delete layer behind */}
      <Animated.View style={[styles.deleteLayer, { opacity: deleteOpacity }]}>
        <TouchableOpacity style={styles.deleteBtn} onPress={confirmDelete} activeOpacity={0.8}>
          <Ionicons name="trash-outline" size={22} color="white" />
          <Text style={styles.deleteLabel}>{deleteLabel}</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Swipeable content */}
      <Animated.View
        style={{ transform: [{ translateX }], opacity: rowOpacity }}
        {...panResponder.panHandlers}
      >
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { position: 'relative', overflow: 'hidden' },
  deleteLayer: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: DELETE_W,
    backgroundColor: '#EF4444',
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteBtn: { alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 8, height: '100%' } as any,
  deleteLabel: { color: 'white', fontSize: 11, fontWeight: '700' },
});
