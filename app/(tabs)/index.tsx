import { useFocusEffect, useIsFocused, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { ThemeToggle } from '@/src/components/ThemeToggle';
import { createGymRepository, type DashboardSummary, type TopBestMarkRecord } from '@/src/db/gymRepository';
import {
  countSessionsInWeek,
  formatBestMarkDetail,
  formatBestMarkValue,
  formatCount,
  formatStepsValue,
  formatTodayLabel,
  isFreshInstall
} from '@/src/features/home';
import { useActiveSession, useElapsedSeconds, type ActiveSessionSummary } from '@/src/features/session';
import { useDailySteps } from '@/src/hooks/useDailySteps';
import { useTheme } from '@/src/theme';
import {
  Button,
  EmptyState,
  ErrorState,
  IconButton,
  ListGroup,
  ListRow,
  Screen,
  Skeleton,
  Surface,
  Text
} from '@/src/ui';
import { formatDateTime, formatElapsed, formatTime } from '@/src/utils/date';
import { toUserMessage } from '@/src/utils/userError';

type LoadStatus = 'loading' | 'success' | 'error';

const initialSummary: DashboardSummary = {
  exercisesCount: 0,
  routinesCount: 0,
  completedSessionsCount: 0,
  activeSessionId: null,
  lastCompletedSessionId: null,
  lastCompletedSessionCompletedAt: null,
  lastCompletedSessionRoutineName: null
};

type ResumeCardProps = { session: ActiveSessionSummary; visible: boolean; onResume: () => void };

/** Lead card while a workout is running: routine, live elapsed time and one big resume action. */
const ResumeCard = ({ session, visible, onResume }: ResumeCardProps): React.JSX.Element => {
  const { theme } = useTheme();
  const elapsed = formatElapsed(useElapsedSeconds(session.startedAt, visible));

  return (
    <Surface shape="large" testID="home-active-session" style={{ gap: theme.space.sm }}>
      <Text variant="footnote" tone="accent" accessibilityRole="header">
        Sesión activa
      </Text>
      <View style={styles.baselineRow}>
        <Text variant="title2" numberOfLines={2} style={styles.flex}>
          {session.routineName ?? 'Sesión en curso'}
        </Text>
        <Text variant="title2" tabular accessibilityLabel={`Tiempo transcurrido ${elapsed}`}>
          {elapsed}
        </Text>
      </View>
      <Text variant="footnote" tone="secondary" tabular>
        Tenés una sesión en curso lista para continuar. Iniciada a las {formatTime(session.startedAt)}.
      </Text>
      <Button label="Reanudar sesión" icon="play" size="lg" fullWidth onPress={onResume} />
    </Surface>
  );
};

type StatProps = { label: string; value: string; accessibilityLabel: string; children?: React.ReactNode };

const Stat = ({ label, value, accessibilityLabel, children }: StatProps): React.JSX.Element => (
  <View style={styles.stat}>
    <View accessible accessibilityLabel={accessibilityLabel} style={styles.statBody}>
      <Text variant="title2" tabular numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {value}
      </Text>
      <Text variant="caption" tone="secondary" numberOfLines={2}>
        {label}
      </Text>
    </View>
    {children}
  </View>
);

const HomeSkeleton = (): React.JSX.Element => {
  const { theme } = useTheme();
  return (
    <View accessible accessibilityLabel="Cargando tu inicio..." style={{ gap: theme.space.md }}>
      <Surface shape="large" style={{ gap: theme.space.sm }}>
        <Skeleton width="40%" height={14} />
        <Skeleton width="70%" height={22} />
        <Skeleton height={theme.size.button.lg} radius={theme.radius.group} />
      </Surface>
      <Surface style={styles.statRow}>
        {[0, 1, 2, 3].map((cell) => (
          <View key={cell} style={[styles.stat, { gap: theme.space.xxs }]}>
            <Skeleton width="60%" height={22} />
            <Skeleton width="80%" height={12} />
          </View>
        ))}
      </Surface>
    </View>
  );
};

export default function HomeScreen(): React.JSX.Element {
  const db = useSQLiteContext();
  const repository = useMemo(() => createGymRepository(db), [db]);
  const router = useRouter();
  const { theme } = useTheme();
  const isFocused = useIsFocused();
  const { session: activeSession, refresh: refreshActiveSession } = useActiveSession();
  const stepsData = useDailySteps();

  const [summary, setSummary] = useState<DashboardSummary>(initialSummary);
  const [summaryStatus, setSummaryStatus] = useState<LoadStatus>('loading');
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [weekSessions, setWeekSessions] = useState<number | null>(null);
  const [topBestMarks, setTopBestMarks] = useState<TopBestMarkRecord[]>([]);
  const [bestMarksStatus, setBestMarksStatus] = useState<LoadStatus>('loading');
  const [bestMarksError, setBestMarksError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const hasLoaded = useRef(false);

  /** First load shows skeletons; later loads (focus, pull-to-refresh) keep the current figures on screen. */
  const loadDashboard = useCallback(async () => {
    if (!hasLoaded.current) {
      setSummaryStatus('loading');
      setBestMarksStatus('loading');
    }

    const [summaryResult, bestMarksResult, sessionsResult] = await Promise.allSettled([
      repository.getDashboardSummary(),
      repository.listTopBestMarks(3),
      repository.listCompletedSessions()
    ]);

    if (summaryResult.status === 'fulfilled') {
      setSummary(summaryResult.value);
      setSummaryError(null);
      setSummaryStatus('success');
      hasLoaded.current = true;
    } else {
      setSummaryStatus('error');
      setSummaryError(toUserMessage(summaryResult.reason, 'No pudimos cargar tu resumen.'));
    }

    if (bestMarksResult.status === 'fulfilled') {
      setTopBestMarks(bestMarksResult.value);
      setBestMarksError(null);
      setBestMarksStatus('success');
    } else {
      setBestMarksStatus('error');
      setBestMarksError(toUserMessage(bestMarksResult.reason, 'No pudimos cargar tus mejores marcas.'));
    }

    setWeekSessions(
      sessionsResult.status === 'fulfilled' ? countSessionsInWeek(sessionsResult.value, new Date()) : null
    );
  }, [repository]);

  useFocusEffect(
    useCallback(() => {
      void loadDashboard();
    }, [loadDashboard])
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([loadDashboard(), stepsData.reload(), refreshActiveSession()]);
    } finally {
      setRefreshing(false);
    }
  }, [loadDashboard, refreshActiveSession, stepsData]);

  const retry = useCallback(() => {
    hasLoaded.current = false;
    void loadDashboard();
  }, [loadDashboard]);

  const activeSessionId = activeSession?.id ?? summary.activeSessionId;
  const stepsMissing = !stepsData.isLoading && stepsData.steps == null && Platform.OS !== 'web';
  const today = formatTodayLabel(new Date());

  return (
    <Screen
      testID="home-screen"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void handleRefresh()}
          tintColor={theme.colors.accent}
          colors={[theme.colors.accent]}
          progressBackgroundColor={theme.colors.surface}
        />
      }
    >
      <View style={styles.headerRow}>
        <View style={styles.flex}>
          <Text variant="footnote" tone="secondary">
            {today}
          </Text>
          <Text variant="largeTitle" accessibilityRole="header">
            Inicio
          </Text>
        </View>
        <View style={[styles.headerActions, { gap: theme.space.xs }]}>
          <IconButton
            icon="settings-outline"
            variant="filled"
            accessibilityLabel="Abrir ajustes"
            onPress={() => router.push('/settings')}
          />
          <ThemeToggle />
        </View>
      </View>

      {summaryStatus === 'loading' ? <HomeSkeleton /> : null}

      {summaryStatus === 'error' ? (
        <ErrorState
          title="No pudimos cargar tus datos"
          description={
            summaryError ??
            'Reintentá en unos segundos. Si el problema sigue, reiniciá la app para volver a intentar la inicialización local.'
          }
          onRetry={retry}
        />
      ) : null}

      {summaryStatus === 'success' ? (
        <>
          {activeSession != null ? (
            <ResumeCard
              session={activeSession}
              visible={isFocused}
              onResume={() => router.push(`/train/session/${activeSession.id}`)}
            />
          ) : activeSessionId != null ? (
            <Button
              label="Reanudar sesión"
              icon="play"
              size="lg"
              fullWidth
              onPress={() => router.push(`/train/session/${activeSessionId}`)}
            />
          ) : (
            <Button
              label="Empezar entrenamiento"
              icon="barbell"
              size="lg"
              fullWidth
              accessibilityHint="Abre Entrenar para elegir una rutina"
              onPress={() => router.push('/(tabs)/train')}
            />
          )}

          {/* Today's figures: one flat surface, four tabular cells. */}
          <Surface style={styles.statRow} testID="home-stats">
            <Stat
              label="Pasos hoy"
              value={formatStepsValue(stepsData.steps, stepsData.isLoading)}
              accessibilityLabel={`Pasos hoy: ${stepsData.steps == null ? 'sin datos' : formatCount(stepsData.steps)}`}
            >
              {stepsMissing ? (
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel="Conceder permiso"
                  accessibilityHint="Abre Ajustes para permitir la lectura de pasos"
                  hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
                  onPress={() => router.push('/settings')}
                  style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1, marginTop: theme.space.xxs })}
                >
                  <Text variant="caption" tone="accent" numberOfLines={2}>
                    Conceder permiso
                  </Text>
                </Pressable>
              ) : null}
            </Stat>
            <Stat
              label="Esta semana"
              value={weekSessions == null ? '—' : formatCount(weekSessions)}
              accessibilityLabel={`Sesiones esta semana: ${weekSessions ?? 'sin datos'}`}
            />
            <Stat
              label="Sesiones completadas"
              value={formatCount(summary.completedSessionsCount)}
              accessibilityLabel={`Sesiones completadas: ${summary.completedSessionsCount}`}
            />
            <Stat
              label="Rutinas"
              value={formatCount(summary.routinesCount)}
              accessibilityLabel={`Rutinas: ${summary.routinesCount}`}
            />
          </Surface>

          {bestMarksStatus === 'loading' ? (
            <View accessible accessibilityLabel="Cargando mejores marcas..." style={{ gap: theme.space.xs }}>
              <Skeleton width="35%" height={14} />
              <Skeleton height={theme.size.rowMin * 2} radius={theme.radius.group} />
            </View>
          ) : null}

          {bestMarksStatus === 'error' ? (
            <ErrorState
              title="Mejores marcas"
              description={bestMarksError ?? 'No pudimos cargar las marcas.'}
              onRetry={() => void loadDashboard()}
            />
          ) : null}

          {bestMarksStatus === 'success' ? (
            topBestMarks.length === 0 ? (
              <ListGroup header="Mejores marcas">
                <ListRow
                  icon="trophy-outline"
                  title="Sin marcas todavía"
                  subtitle="Todavía no hay series con peso registradas para mostrar mejores marcas."
                />
              </ListGroup>
            ) : (
              <ListGroup header="Mejores marcas" testID="home-best-marks">
                {topBestMarks.map((mark) => (
                  <ListRow
                    key={`${mark.exerciseId ?? 'snapshot'}-${mark.exerciseName}`}
                    icon="trophy-outline"
                    title={mark.exerciseName}
                    subtitle={formatBestMarkDetail(mark)}
                    value={formatBestMarkValue(mark)}
                  />
                ))}
              </ListGroup>
            )
          ) : null}

          {summary.lastCompletedSessionId != null ? (
            <ListGroup header="Última sesión completada">
              <ListRow
                icon="checkmark-circle-outline"
                title={summary.lastCompletedSessionRoutineName ?? 'Sin rutina'}
                subtitle={
                  summary.lastCompletedSessionCompletedAt != null
                    ? `Finalizada: ${formatDateTime(summary.lastCompletedSessionCompletedAt)}`
                    : 'Fecha no disponible'
                }
                chevron
                accessibilityHint="Abrir en historial"
                onPress={() =>
                  router.push(
                    `/(tabs)/history?openSessionId=${summary.lastCompletedSessionId}&openRequest=${Date.now()}`
                  )
                }
              />
            </ListGroup>
          ) : null}

          {isFreshInstall(summary) ? (
            <EmptyState
              icon="sparkles-outline"
              title="Tu instalación de Heavy está lista"
              description="Empezá creando tus primeros ejercicios y luego armá una rutina. Todo se guardará localmente en tu dispositivo."
              actionLabel="Ir a Ejercicios"
              onAction={() => router.push('/(tabs)/train?segment=ejercicios')}
            />
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  headerRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  baselineRow: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  statRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  stat: { flex: 1 },
  statBody: { gap: 2 }
});
