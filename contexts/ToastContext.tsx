import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import {
  Animated, View, Text, StyleSheet, TouchableOpacity, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from './ThemeContext';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
  duration: number;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType, duration?: number) => void;
}

const ToastContext = createContext<ToastContextType>({ showToast: () => {} });

const ICONS: Record<ToastType, string> = {
  success: 'checkmark-circle',
  error: 'close-circle',
  info: 'information-circle',
  warning: 'warning',
};

const COLORS: Record<ToastType, { bg: string; icon: string; border: string }> = {
  success: { bg: '#064E3B', icon: '#34D399', border: '#10B981' },
  error:   { bg: '#7F1D1D', icon: '#F87171', border: '#EF4444' },
  info:    { bg: '#1E3A5F', icon: '#60A5FA', border: '#3B82F6' },
  warning: { bg: '#78350F', icon: '#FCD34D', border: '#F59E0B' },
};

let _id = 0;

function SingleToast({ item, onDone }: { item: ToastItem; onDone: () => void }) {
  const theme = useTheme();
  const translateY = useRef(new Animated.Value(120)).current;
  const opacity    = useRef(new Animated.Value(0)).current;
  const timerRef   = useRef<ReturnType<typeof setTimeout> | null>(null);
  const colors     = COLORS[item.type];

  React.useEffect(() => {
    Animated.parallel([
      Animated.spring(translateY, { toValue: 0, useNativeDriver: true, tension: 70, friction: 11 }),
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
    ]).start();

    timerRef.current = setTimeout(dismiss, item.duration);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, []);

  const dismiss = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    Animated.parallel([
      Animated.timing(translateY, { toValue: 120, duration: 220, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start(onDone);
  };

  return (
    <Animated.View
      style={[
        styles.toast,
        { backgroundColor: colors.bg, borderColor: colors.border },
        { transform: [{ translateY }], opacity },
        theme.isDark && { shadowColor: '#000', shadowOpacity: 0.4 },
      ]}
    >
      <Ionicons name={ICONS[item.type] as any} size={22} color={colors.icon} />
      <Text style={styles.message} numberOfLines={3}>{item.message}</Text>
      <TouchableOpacity onPress={dismiss} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
        <Ionicons name="close" size={18} color="rgba(255,255,255,0.6)" />
      </TouchableOpacity>
    </Animated.View>
  );
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [queue, setQueue] = useState<ToastItem[]>([]);
  const current = queue[0] ?? null;

  const showToast = useCallback((message: string, type: ToastType = 'info', duration = 3000) => {
    const id = ++_id;
    setQueue(prev => [...prev, { id, message, type, duration }]);
  }, []);

  const advance = useCallback(() => {
    setQueue(prev => prev.slice(1));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {current && (
        <View style={styles.container} pointerEvents="box-none">
          <SingleToast key={current.id} item={current} onDone={advance} />
        </View>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext).showToast;
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 90 : 80,
    left: 16,
    right: 16,
    zIndex: 9999,
    pointerEvents: 'box-none',
  } as any,
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  message: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: 'white',
    lineHeight: 20,
  },
});
