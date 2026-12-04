import { Ionicons } from '@expo/vector-icons';
import { Link, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import { Card, EmptyState, PrimaryButton, Screen, SectionTitle, StatItem } from '@/src/components/AppUi';
import { ThemeToggle } from '@/src/components/ThemeToggle';
import { useDailySteps } from '@/src/hooks/useDailySteps';
import { createGymRepository, type DashboardSummary, type TopBestMarkRecord } from '@/src/db/gymRepository';
import { useTheme } from '@/src/theme';
import { formatDateTime } from '@/src/utils/date';
import { toUserMessage } from '@/src/utils/userError';

const initialSummary: DashboardSummary = {
  exercisesCount: 0,
  routinesCount: 0,
  completedSessionsCount: 0,
  activeSessionId: null,
  lastCompletedSessionId: null,
  lastCompletedSessionCompletedAt: null,
  lastCompletedSessionRoutineName: null
};

export default function HomeScreen(): React.JSX.Element {
  const db = useSQLiteContext();
  const repository = useMemo(() => createGymRepository(db), [db]);
  const router = useRouter();
  const { theme } = useTheme();

  const [summary, setSummary] = useState<DashboardSummary>(initialSummary);
  const [summaryStatus, setSummaryStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const stepsData = useDailySteps();
  const [topBestMarks, setTopBestMarks] = useState<TopBestMarkRecord[]>([]);
  const [bestMarksStatus, setBestMarksStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [bestMarksError, setBestMarksError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setSummaryStatus('loading');
    setSummaryError(null);
    setBestMarksStatus('loading');
    setBestMarksError(null);

    const [summaryResult, bestMarksResult] = await Promise.allSettled([
      repository.getDashboardSummary(),
      repository.listTopBestMarks(3)
    ]);

    if (summaryResult.status === 'fulfilled') {
      setSummary(summaryResult.value);
      setSummaryStatus('success');
    } else {
      setSummaryStatus('error');
      setSummaryError(toUserMessage(summaryResult.reason, 'No pudimos cargar tu resumen.'));
    }

    if (bestMarksResult.status === 'fulfilled') {
      setTopBestMarks(bestMarksResult.value);
      setBestMarksStatus('success');
    } else {
      setBestMarksStatus('error');
      setBestMarksError(toUserMessage(bestMarksResult.reason, 'No pudimos cargar tus mejores marcas.'));
    }
  }, [repository]);

  useFocusEffect(
    useCallback(() => {
      void loadDashboard();
    }, [loadDashboard])
  );

  const isFreshInstall =
    summary.exercisesCount === 0 &&
    summary.routinesCount === 0 &&
    summary.completedSessionsCount === 0 &&
    summary.activeSessionId == null;

  return (
    <Screen testID="home-screen">
      <View style={styles.spacer} />
      <View style={styles.headerRow}>
        <Text style={[styles.titleLarge, { color: theme.colors.text }]}>HEAVY</Text>
        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Abrir ajustes"
            onPress={() => router.push('/settings')}
            style={({ pressed }) => [
              styles.settingsButton,
              {
                backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent',
                borderColor: theme.colors.border
              }
            ]}
          >
            <Ionicons name="settings-outline" size={22} color={theme.colors.textMuted} />
          </Pressable>
          <ThemeToggle />
        </View>
      </View>

      {summaryStatus === 'loading' ? (
        <Card>
          <Text style={[styles.infoText, { color: theme.colors.textMuted }]}>Cargando tu inicio...</Text>
        </Card>
      ) : null}

      {summaryStatus === 'error' ? (
        <EmptyState
          title="No pudimos cargar tus datos"
          description={
            summaryError ??
            'Reintentá en unos segundos. Si el problema sigue, reiniciá la app para volver a intentar la inicialización local.'
          }
          actionLabel="Reintentar"
          onActionPress={() => {
            void loadDashboard();
          }}
        />
      ) : null}

      {summaryStatus === 'success' ? (
        <>
          <SectionTitle>{summary.activeSessionId != null ? 'Sesión activa' : 'Siguiente paso'}</SectionTitle>
          <View style={styles.stackSm}>
            {summary.activeSessionId != null ? (
              <>
                <Text style={[styles.infoText, { color: theme.colors.text }]}>
                  Tenés una sesión en curso lista para continuar.
                </Text>
                <PrimaryButton
                  label="Reanudar sesión"
                  onPress={() => {
                    router.push(`/train/session/${summary.activeSessionId}`);
                  }}
                />
              </>
            ) : (
              <>
                <Text style={[styles.infoText, { color: theme.colors.text }]}>
                  No hay sesión activa. Podés empezar una nueva cuando quieras.
                </Text>
                <PrimaryButton
                  label="Ir a Entrenar"
                  onPress={() => {
                    router.push('/(tabs)/train');
                  }}
                />
              </>
            )}
          </View>

          <SectionTitle>Tu estado actual</SectionTitle>
          <View style={styles.statsRow}>
            <StatItem
              label="Pasos hoy"
              value={stepsData.isLoading ? '...' : stepsData.steps != null ? stepsData.steps : '—'}
            />
            <StatItem label="Rutinas" value={summary.routinesCount} />
          </View>
          <View style={styles.statsRow}>
            <StatItem label="Sesiones completadas" value={summary.completedSessionsCount} />
            <StatItem label="Sesión activa" value={summary.activeSessionId != null ? 'En curso' : 'No'} />
          </View>

          <SectionTitle>Mejores marcas</SectionTitle>
          <Card>
            {bestMarksStatus === 'loading' ? (
              <Text style={[styles.infoText, { color: theme.colors.textMuted }]}>Cargando mejores marcas...</Text>
            ) : null}

            {bestMarksStatus === 'error' ? (
              <View style={styles.stackSm}>
                <Text style={[styles.errorText, { color: theme.colors.danger }]}>
                  {bestMarksError ?? 'No pudimos cargar las marcas.'}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    void loadDashboard();
                  }}
                  style={({ pressed }) => [
                    styles.inlineButton,
                    {
                      backgroundColor: theme.colors.primary,
                      opacity: pressed ? 0.85 : 1
                    }
                  ]}
                >
                  <Text style={[styles.inlineButtonText, { color: theme.colors.onPrimary }]}>Reintentar</Text>
                </Pressable>
              </View>
            ) : null}

            {bestMarksStatus === 'success' && topBestMarks.length === 0 ? (
              <Text style={[styles.infoText, { color: theme.colors.textMuted }]}>
                Todavía no hay series con peso registradas para mostrar mejores marcas.
              </Text>
            ) : null}

            {bestMarksStatus === 'success' && topBestMarks.length > 0 ? (
              <View style={styles.stackSm}>
                {topBestMarks.map((mark) => (
                  <View
                    key={`${mark.exerciseId ?? 'snapshot'}-${mark.exerciseName}`}
                    style={[
                      styles.bestMarkRow,
                      { borderColor: theme.colors.border, backgroundColor: theme.colors.surface }
                    ]}
                  >
                    <Text style={[styles.bestMarkExercise, { color: theme.colors.text }]} numberOfLines={1}>
                      {mark.exerciseName}
                    </Text>
                    <Text style={[styles.bestMarkMetrics, { color: theme.colors.textMuted }]}>
                      {mark.weight} kg · {formatMetric(mark.reps, 'reps')} · {formatMetric(mark.rir, 'RIR')}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </Card>

          {summary.lastCompletedSessionId != null ? (
            <>
              <SectionTitle>Última sesión completada</SectionTitle>
              <View style={styles.lastSessionBody}>
                <Text style={[styles.infoText, { color: theme.colors.text }]}>
                  Rutina: {summary.lastCompletedSessionRoutineName ?? 'Sin rutina'}
                </Text>
                <Text style={[styles.metaText, { color: theme.colors.textMuted }]}>
                  Finalizada:{' '}
                  {summary.lastCompletedSessionCompletedAt != null
                    ? formatDateTime(summary.lastCompletedSessionCompletedAt)
                    : 'Fecha no disponible'}
                </Text>
              </View>
              <View style={styles.stackSm}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    router.push(
                      `/(tabs)/history?openSessionId=${summary.lastCompletedSessionId}&openRequest=${Date.now()}`
                    );
                  }}
                  style={({ pressed }) => [
                    styles.ctaSecondary,
                    {
                      backgroundColor: theme.colors.primary,
                      opacity: pressed ? 0.85 : 1
                    }
                  ]}
                >
                  <Text style={[styles.ctaSecondaryText, { color: theme.colors.onPrimary }]}>Abrir en historial</Text>
                </Pressable>
              </View>
            </>
          ) : null}

          {isFreshInstall ? (
            <EmptyState
              title="Tu instalación de Heavy está lista"
              description="Empezá creando tus primeros ejercicios y luego armá una rutina. Todo se guardará localmente en tu dispositivo."
              actionLabel="Ir a Ejercicios"
              onActionPress={() => {
                router.push('/(tabs)/exercises');
              }}
            />
          ) : null}

          <SectionTitle>Acciones rápidas</SectionTitle>
          <View style={styles.quickActionsContainer}>
            <QuickLink href="/(tabs)/exercises" label="Gestionar ejercicios" />
            <QuickLink href="/(tabs)/routines" label="Ver rutinas" />
            <QuickLink href="/(tabs)/train" label="Iniciar o reanudar entrenamiento" />
            <QuickLink href="/(tabs)/history" label="Revisar historial" />
          </View>
        </>
      ) : null}
    </Screen>
  );
}

type QuickLinkProps = {
  href: '/(tabs)/exercises' | '/(tabs)/routines' | '/(tabs)/train' | '/(tabs)/history';
  label: string;
};

const QuickLink = ({ href, label }: QuickLinkProps): React.JSX.Element => {
  const { theme } = useTheme();

  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.quickLink,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
            opacity: pressed ? 0.85 : 1
          }
        ]}
      >
        <Text style={[styles.quickLinkText, { color: theme.colors.text }]}>{label}</Text>
      </Pressable>
    </Link>
  );
};

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  settingsButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center'
  },
  spacer: {
    height: 16
  },
  titleLarge: {
    fontSize: 32,
    fontWeight: '900'
  },

  infoText: {
    fontSize: 14,
    lineHeight: 20
  },
  metaText: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '600'
  },
  errorText: {
    fontSize: 14,
    fontWeight: '700'
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12
  },
  stackSm: {
    gap: 8
  },
  bestMarkRow: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 1
  },
  bestMarkExercise: {
    fontSize: 14,
    fontWeight: '600'
  },
  bestMarkMetrics: {
    fontSize: 11,
    fontWeight: '500'
  },
  inlineButton: {
    minHeight: 40,
    alignSelf: 'flex-start',
    borderRadius: 10,
    justifyContent: 'center',
    paddingHorizontal: 12
  },
  inlineButtonText: {
    fontSize: 14,
    fontWeight: '700'
  },
  quickActionsContainer: {
    gap: 8
  },
  quickLink: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 12,
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  quickLinkText: {
    fontSize: 15,
    fontWeight: '600'
  },
  lastSessionBody: {
    gap: 4
  },
  ctaSecondary: {
    minHeight: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  ctaSecondaryText: {
    fontSize: 14,
    fontWeight: '700'
  }
});

const formatMetric = (value: number | null, unit: string): string => (value == null ? `— ${unit}` : `${value} ${unit}`);
