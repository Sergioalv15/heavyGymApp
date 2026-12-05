import { Stack, ThemeProvider as NavigationThemeProvider, DarkTheme, DefaultTheme } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider } from 'expo-sqlite';
import { useMemo } from 'react';
import { Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppErrorBoundary } from '@/src/components/ErrorBoundary';
import { initDatabase } from '@/src/db/migrations';
import { WorkoutNotificationSync } from '@/src/features/session';
import { ThemeProvider, useTheme } from '@/src/theme';
import { palettes, ToastProvider } from '@/src/ui';
import { initCrashReporting } from '@/src/utils/crashReporting';

initCrashReporting();

const RootNavigator = (): React.JSX.Element => {
  const { theme, mode, isReady } = useTheme();
  const c = theme.colors;

  const navigationTheme = useMemo(() => {
    const base = mode === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      dark: mode === 'dark',
      colors: {
        ...base.colors,
        primary: c.accent,
        background: c.background,
        card: c.background,
        text: c.text,
        border: c.separator,
        notification: c.danger
      }
    };
  }, [mode, c]);

  // The theme read is a single local SQLite query; paint the background (no spinner) until it lands.
  if (!isReady) {
    return <View style={{ flex: 1, backgroundColor: c.background }} />;
  }

  return (
    <NavigationThemeProvider value={navigationTheme}>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <WorkoutNotificationSync />
      <ToastProvider>
        <Stack
          screenOptions={{
            animation: Platform.OS === 'android' ? 'slide_from_right' : 'default',
            headerStyle: { backgroundColor: c.background },
            headerShadowVisible: false,
            headerTintColor: c.text,
            headerTitleStyle: { color: c.text, fontSize: 17, fontWeight: '600' },
            headerBackButtonDisplayMode: 'minimal',
            contentStyle: { backgroundColor: c.background }
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          {/* routines/[routineId] and exercises/[exerciseId] set their own titles. */}
          <Stack.Screen name="exercises/browser" options={{ title: 'Buscar ejercicios' }} />
          <Stack.Screen name="settings" options={{ title: 'Ajustes' }} />
        </Stack>
      </ToastProvider>
    </NavigationThemeProvider>
  );
};

export default function RootLayout(): React.JSX.Element {
  return (
    // Dark background before the theme loads so there is no white flash.
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: palettes.dark.background }}>
      <SafeAreaProvider>
        <AppErrorBoundary>
          <SQLiteProvider databaseName="heavy.db" onInit={initDatabase}>
            <ThemeProvider>
              <RootNavigator />
            </ThemeProvider>
          </SQLiteProvider>
        </AppErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
