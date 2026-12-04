import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton, Screen } from '@/src/components/AppUi';
import { useTheme } from '@/src/theme';
import { getStepsPermissionStatus, requestStepsPermission, type StepsPermissionStatus } from '@/src/utils/dailySteps';

export default function SettingsScreen(): React.JSX.Element {
  const { theme } = useTheme();
  const router = useRouter();

  const [permStatus, setPermStatus] = useState<StepsPermissionStatus>({
    isAvailable: false,
    isGranted: false,
    isLoading: true
  });
  const [isRequesting, setIsRequesting] = useState(false);

  const loadStatus = useCallback(async () => {
    setPermStatus((prev) => ({ ...prev, isLoading: true }));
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
      setPermStatus((prev) => ({ ...prev, isGranted: granted }));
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
          style={({ pressed, focused }: { pressed: boolean; focused?: boolean }) => [
            styles.backButton,
            {
              borderRadius: theme.radius.sm,
              borderWidth: theme.rules.bar,
              borderColor: focused === true ? theme.colors.focus : 'transparent',
              backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent'
            }
          ]}
        >
          <Ionicons name="chevron-back" size={22} color={theme.colors.text} />
          <Text style={[theme.type.bodyStrong, { color: theme.colors.text }]}>Inicio</Text>
        </Pressable>
      </View>
      <Text accessibilityRole="header" style={[theme.type.display, { color: theme.colors.text }]}>
        Ajustes
      </Text>

      <View
        style={[
          styles.section,
          { borderTopColor: theme.colors.ruleStrong, borderTopWidth: theme.rules.bar, paddingTop: theme.spacing.sm }
        ]}
      >
        <Text accessibilityRole="header" style={[theme.type.title, { color: theme.colors.text }]}>
          Actividad y pasos
        </Text>
        <View style={[styles.statusRow, { borderBottomColor: theme.colors.rule, borderBottomWidth: theme.rules.hair }]}>
          <View style={styles.statusInfo}>
            <Text style={[theme.type.bodyStrong, { color: theme.colors.text }]}>Pasos diarios</Text>
            <Text style={[theme.type.label, { color: theme.colors.textMuted }]}>{permissionLabel}</Text>
          </View>
          {permStatus.isGranted ? <Ionicons name="checkmark-circle" size={24} color={theme.colors.accentDeep} /> : null}
        </View>

        {showRequestButton ? (
          <PrimaryButton
            label={isRequesting ? 'Solicitando…' : 'Conceder permiso de pasos'}
            disabled={isRequesting}
            onPress={() => {
              void handleRequest();
            }}
          />
        ) : null}

        {!permStatus.isAvailable && Platform.OS === 'android' ? (
          <Text style={[theme.type.label, { color: theme.colors.textMuted }]}>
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
    alignItems: 'center'
  },
  backButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 4,
    paddingRight: 12
  },
  section: {
    gap: 12
  },
  statusRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10
  },
  statusInfo: {
    flex: 1,
    gap: 2
  }
});
