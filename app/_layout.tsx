import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider } from 'expo-sqlite';
import { ActivityIndicator, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AppErrorBoundary } from '@/src/components/ErrorBoundary';
import { initDatabase } from '@/src/db/migrations';
import { ThemeProvider, useTheme } from '@/src/theme';
import { initCrashReporting } from '@/src/utils/crashReporting';

initCrashReporting();

const RootNavigator = (): React.JSX.Element => {
  const { theme, isReady } = useTheme();

  if (!isReady) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: theme.colors.background,
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.surface },
        headerTintColor: theme.colors.text,
        contentStyle: { backgroundColor: theme.colors.background }
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="routines/[routineId]"
        options={{ title: 'Crea tu rutina' }}
      />
      <Stack.Screen
        name="exercises/[exerciseId]"
        options={{ title: 'Crear ejercicio' }}
      />
      <Stack.Screen
        name="exercises/browser"
        options={{ title: 'Buscar ejercicios' }}
      />
    </Stack>
  );
};

export default function RootLayout(): React.JSX.Element {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AppErrorBoundary>
        <SQLiteProvider databaseName="heavy.db" onInit={initDatabase}>
          <ThemeProvider>
            <StatusBar style="auto" />
            <RootNavigator />
          </ThemeProvider>
        </SQLiteProvider>
      </AppErrorBoundary>
    </GestureHandlerRootView>
  );
}
