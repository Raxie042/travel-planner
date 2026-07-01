import React, { createContext, useContext, useState, useEffect } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const LIGHT: ThemeColors = {
  background:   '#F8FAFC',
  surface:      '#FFFFFF',
  surfaceAlt:   '#F1F5F9',
  border:       '#E2E8F0',
  borderLight:  '#F1F5F9',
  text:         '#1E293B',
  textSub:      '#64748B',
  textMuted:    '#94A3B8',
  primary:      '#0066CC',
  primaryLight: '#EFF6FF',
  accent:       '#10B981',
  danger:       '#EF4444',
  card:         '#FFFFFF',
  cardShadow:   'rgba(0,0,0,0.06)',
  chip:         '#F1F5F9',
  chipText:     '#475569',
  tabBar:       '#FFFFFF',
  tabBarBorder: '#E2E8F0',
  searchBg:     '#FFFFFF',
  placeholder:  '#94A3B8',
  input:        '#FFFFFF',
  inputBorder:  '#E2E8F0',
  modalOverlay: 'rgba(0,0,0,0.5)',
  skeletonBase: '#CBD5E1',
  isDark:       false,
};

export const DARK: ThemeColors = {
  background:   '#0F172A',
  surface:      '#1E293B',
  surfaceAlt:   '#243044',
  border:       '#334155',
  borderLight:  '#1E293B',
  text:         '#F1F5F9',
  textSub:      '#94A3B8',
  textMuted:    '#64748B',
  primary:      '#3B9EFF',
  primaryLight: '#1E3A5F',
  accent:       '#10B981',
  danger:       '#F87171',
  card:         '#1E293B',
  cardShadow:   'rgba(0,0,0,0.3)',
  chip:         '#243044',
  chipText:     '#94A3B8',
  tabBar:       '#1E293B',
  tabBarBorder: '#334155',
  searchBg:     '#243044',
  placeholder:  '#64748B',
  input:        '#243044',
  inputBorder:  '#334155',
  modalOverlay: 'rgba(0,0,0,0.7)',
  skeletonBase: '#334155',
  isDark:       true,
};

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  borderLight: string;
  text: string;
  textSub: string;
  textMuted: string;
  primary: string;
  primaryLight: string;
  accent: string;
  danger: string;
  card: string;
  cardShadow: string;
  chip: string;
  chipText: string;
  tabBar: string;
  tabBarBorder: string;
  searchBg: string;
  placeholder: string;
  input: string;
  inputBorder: string;
  modalOverlay: string;
  skeletonBase: string;
  isDark: boolean;
}

type ThemeMode = 'system' | 'light' | 'dark';

interface ThemeContextType {
  theme: ThemeColors;
  mode: ThemeMode;
  setMode: (m: ThemeMode) => void;
  toggle: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: LIGHT,
  mode: 'system',
  setMode: () => {},
  toggle: () => {},
});

const STORAGE_KEY = '@travelgenius_theme';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(v => {
      if (v === 'light' || v === 'dark' || v === 'system') setModeState(v);
    });
  }, []);

  const setMode = (m: ThemeMode) => {
    setModeState(m);
    AsyncStorage.setItem(STORAGE_KEY, m);
  };

  const toggle = () => {
    const next = theme.isDark ? 'light' : 'dark';
    setMode(next);
  };

  const resolved = mode === 'system' ? (systemScheme ?? 'light') : mode;
  const theme = resolved === 'dark' ? DARK : LIGHT;

  return (
    <ThemeContext.Provider value={{ theme, mode, setMode, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeColors {
  return useContext(ThemeContext).theme;
}

export function useThemeContext() {
  return useContext(ThemeContext);
}
