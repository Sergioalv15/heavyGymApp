import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Platform, View } from 'react-native';

import type { AppThemeMode } from '@/src/db/gymRepository';
import { useTheme } from '@/src/theme';
import { Button, ListGroup, ListRow, Screen, SegmentedControl, useToast, type SegmentOption } from '@/src/ui';
import {
  getStepsPermissionStatus,
  openStepsSettings,
  requestStepsPermission,
  type StepsPermissionStatus
} from '@/src/utils/dailySteps';

const THEME_OPTIONS: readonly SegmentOption<AppThemeMode>[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' }
];

type AboutExtra = { supportEmail?: unknown; privacyUrl?: unknown; termsUrl?: unknown };

const stringOrNull = (value: unknown): string | null =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;

const extra = (Constants.expoConfig?.extra ?? {}) as AboutExtra;
const appVersion = Constants.expoConfig?.version ?? null;
const supportEmail = stringOrNull(extra.supportEmail);
const privacyUrl = stringOrNull(extra.privacyUrl);
const termsUrl = stringOrNull(extra.termsUrl);

export default function SettingsScreen(): React.JSX.Element {
  const { theme, mode, setMode } = useTheme();
  const toast = useToast();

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

  // Re-check on focus: the permission can change in the system settings while the app is in the background.
  useFocusEffect(
    useCallback(() => {
      void loadStatus();
    }, [loadStatus])
  );

  // Coming back from Health Connect / Ajustes does not refocus the screen, only reactivates the app.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') void loadStatus();
    });
    return () => subscription.remove();
  }, [loadStatus]);

  const handleRequest = useCallback(async () => {
    setIsRequesting(true);
    try {
      const granted = await requestStepsPermission();
      setPermStatus((prev) => ({ ...prev, isGranted: granted }));
      if (!granted) {
        // Health Connect stops showing the dialog after two denials; the settings are the way out.
        toast.show({
          message: 'No se concedió el permiso de pasos.',
          tone: 'danger',
          actionLabel: Platform.OS === 'android' ? 'Abrir Health Connect' : 'Abrir Ajustes',
          onAction: () => {
            void openStepsSettings().catch(() => {
              toast.show({ message: 'No pudimos abrir los ajustes.', tone: 'danger' });
            });
          }
        });
      }
    } finally {
      setIsRequesting(false);
    }
  }, [toast]);

  const openLink = useCallback(
    async (url: string) => {
      try {
        await Linking.openURL(url);
      } catch {
        toast.show({ message: 'No pudimos abrir el enlace.', tone: 'danger' });
      }
    },
    [toast]
  );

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
  const activityFooter =
    !permStatus.isLoading && !permStatus.isAvailable && Platform.OS === 'android'
      ? 'Instala Health Connect desde Google Play y vincula Samsung Health para ver tus pasos.'
      : 'Heavy solo lee tus pasos de hoy para mostrarlos en Inicio.';

  const hasAbout = appVersion != null || supportEmail != null || privacyUrl != null || termsUrl != null;

  return (
    <Screen testID="settings-screen" contentContainerStyle={{ gap: theme.space.xl }}>
      <ListGroup header="Apariencia">
        <View style={{ padding: theme.space.sm }}>
          <SegmentedControl
            options={THEME_OPTIONS}
            value={mode}
            onChange={(next) => void setMode(next)}
            accessibilityLabel="Tema de la app"
            testID="settings-theme"
          />
        </View>
      </ListGroup>

      <View style={{ gap: theme.space.sm }}>
        <ListGroup header="Actividad y pasos" footer={activityFooter}>
          <ListRow
            icon="footsteps-outline"
            title="Pasos diarios"
            subtitle={permissionLabel}
            trailing={
              permStatus.isGranted ? (
                <Ionicons
                  name="checkmark-circle"
                  size={theme.size.icon.md}
                  color={theme.colors.success}
                  accessibilityLabel="Permiso concedido"
                />
              ) : undefined
            }
          />
        </ListGroup>
        {showRequestButton ? (
          <Button
            label={isRequesting ? 'Solicitando…' : 'Conceder permiso de pasos'}
            loading={isRequesting}
            fullWidth
            onPress={() => void handleRequest()}
          />
        ) : null}
      </View>

      {hasAbout ? (
        <ListGroup header="Acerca de">
          {appVersion != null ? <ListRow icon="information-circle-outline" title="Versión" value={appVersion} /> : null}
          {supportEmail != null ? (
            <ListRow
              icon="mail-outline"
              title="Soporte"
              subtitle={supportEmail}
              chevron
              accessibilityHint="Abre tu app de correo"
              onPress={() => void openLink(`mailto:${supportEmail}`)}
            />
          ) : null}
          {privacyUrl != null ? (
            <ListRow
              icon="shield-checkmark-outline"
              title="Política de privacidad"
              chevron
              accessibilityHint="Abre el navegador"
              onPress={() => void openLink(privacyUrl)}
            />
          ) : null}
          {termsUrl != null ? (
            <ListRow
              icon="document-text-outline"
              title="Términos de uso"
              chevron
              accessibilityHint="Abre el navegador"
              onPress={() => void openLink(termsUrl)}
            />
          ) : null}
        </ListGroup>
      ) : null}
    </Screen>
  );
}
