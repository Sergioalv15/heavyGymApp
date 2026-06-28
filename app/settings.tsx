import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen, SectionTitle } from '@/src/components/AppUi';
import { useTheme } from '@/src/theme';
import { getStepsPermissionStatus, requestStepsPermission, type StepsPermissionStatus } from '@/src/utils/dailySteps';

export default function SettingsScreen(): React.JSX.Element {
  const { theme } = useTheme();
  const router = useRouter();

  const [permStatus, setPermStatus] = useState<StepsPermissionStatus>({
    isAvailable: false, isGranted: false, isLoading: true
  });
  const [isRequesting, setIsRequesting] = useState(false);

  const loadStatus = useCallback(async () => {
    setPermStatus(prev => ({ ...prev, isLoading: true }));
    const status = await getStepsPermissionStatus();
    setPermStatus(status);
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const handleRequest = useCallback(async () => {
    setIsRequesting(true);
    try {
      const granted = await requestStepsPermission();
      setPermStatus(prev => ({ ...prev, isGranted: granted }));
    } finally {
      setIsRequesting(false);
    }
  }, []);

  const permissionLabel = permStatus.isLoading
    ? 'Consultando…'
    : !permStatus.isAvailable
      ? Platform.select({
          ios: 'No disponible (sin sensor de movimiento)',
          android: 'Health Connect no instalado',
          default: 'No disponible'
        })
      : permStatus.isGranted
        ? 'Permiso concedido'
        : 'Permiso no concedido';

  const showRequestButton = permStatus.isAvailable && !permStatus.isGranted;

  return (
    <Screen>
      <View style={styles.headerRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver"
          onPress={() => router.back()}
          style={({ pressed }) => [
            styles.backButton,
            { opacity: pressed ? 0.6 : 1 },
          ]}
        >
          <Ionicons name="chevron-back" size={24} color={theme.colors.text} />
          <Text style={[styles.backText, { color: theme.colors.text }]}>Inicio</Text>
        </Pressable>
      </View>
      <Text style={[styles.title, { color: theme.colors.text }]}>Ajustes</Text>

      <View style={styles.section}>
        <SectionTitle>Actividad y pasos</SectionTitle>
        <View style={[styles.statusRow, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <View style={styles.statusInfo}>
            <Text style={[styles.statusLabel, { color: theme.colors.text }]}>Pasos diarios</Text>
            <Text style={[styles.statusValue, { color: theme.colors.textMuted }]}>
              {permissionLabel}
            </Text>
          </View>
          {permStatus.isGranted ? (
            <Ionicons name="checkmark-circle" size={24} color={theme.colors.primary} />
          ) : null}
        </View>

        {showRequestButton ? (
          <Pressable
            accessibilityRole="button"
            disabled={isRequesting}
            onPress={handleRequest}
            style={({ pressed }) => [
              styles.actionButton,
              {
                backgroundColor: theme.colors.primary,
                opacity: pressed || isRequesting ? 0.85 : 1,
              },
            ]}
          >
            <Text style={[styles.actionButtonText, { color: theme.colors.onPrimary }]}>
              {isRequesting ? 'Solicitando…' : 'Conceder permiso de pasos'}
            </Text>
          </Pressable>
        ) : null}

        {!permStatus.isAvailable && Platform.OS === 'android' ? (
          <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
            Instalá Health Connect desde Google Play y vinculá Samsung Health para ver tus pasos.
          </Text>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  backText: {
    fontSize: 16,
    fontWeight: '600',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 24,
  },
  section: {
    gap: 8,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
  },
  statusInfo: {
    flex: 1,
    gap: 2,
  },
  statusLabel: {
    fontSize: 15,
    fontWeight: '700',
  },
  statusValue: {
    fontSize: 13,
    fontWeight: '500',
  },
  actionButton: {
    minHeight: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
  hint: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
  },
});
