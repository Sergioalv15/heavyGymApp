// Per-weight imports so only the four faces in use are bundled.
import { AlbertSans_400Regular } from '@expo-google-fonts/albert-sans/400Regular';
import { AlbertSans_500Medium } from '@expo-google-fonts/albert-sans/500Medium';
import { JetBrainsMono_500Medium } from '@expo-google-fonts/jetbrains-mono/500Medium';
import { SairaCondensed_800ExtraBold } from '@expo-google-fonts/saira-condensed/800ExtraBold';
import { useFonts } from 'expo-font';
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
  const [fontsLoaded, fontError] = useFonts({
    SairaCondensed_800ExtraBold,
    AlbertSans_400Regular,
    AlbertSans_500Medium,
    JetBrainsMono_500Medium
  });

  // A font load failure falls back to the system face instead of blocking the app.
  if (!isReady || (!fontsLoaded && fontError == null)) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: theme.colors.background,
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        <ActivityIndicator size="large" color={theme.colors.accentDeep} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.background },
        headerShadowVisible: false,
        headerTintColor: theme.colors.text,
        headerTitleStyle: { fontFamily: theme.fonts.display, fontSize: 22 },
        contentStyle: { backgroundColor: theme.colors.background }
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="routines/[routineId]" options={{ title: 'Crea tu rutina' }} />
      <Stack.Screen name="exercises/[exerciseId]" options={{ title: 'Crear ejercicio' }} />
      <Stack.Screen name="exercises/browser" options={{ title: 'Buscar ejercicios' }} />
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
