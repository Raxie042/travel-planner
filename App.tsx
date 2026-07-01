import { useEffect } from 'react';
import { Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './navigation/AppNavigator';
import { initializeApp } from './services/integration';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { ToastProvider } from './contexts/ToastContext';

// Remove browser default focus outline + autofill tint from all inputs on web
if (Platform.OS === 'web') {
  const style = document.createElement('style');
  style.textContent = `
    input, textarea { outline: none !important; }
    input:-webkit-autofill,
    input:-webkit-autofill:hover,
    input:-webkit-autofill:focus,
    input:-webkit-autofill:active {
      -webkit-box-shadow: 0 0 0px 1000px #F8FAFC inset !important;
      box-shadow: 0 0 0px 1000px #F8FAFC inset !important;
      -webkit-text-fill-color: #1E293B !important;
      transition: background-color 5000s ease-in-out 0s;
    }
  `;
  document.head.appendChild(style);
}

function AppInner() {
  const theme = useTheme();
  useEffect(() => { initializeApp(); }, []);
  return (
    <>
      <AppNavigator />
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <ToastProvider>
          <AppInner />
        </ToastProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
