import { Ionicons } from '@expo/vector-icons';
import { Link, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState, type PropsWithChildren } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import { Card, EmptyState, PrimaryButton, Screen } from '@/src/components/AppUi';
import { ThemeToggle } from '@/src/components/ThemeToggle';
import { useDailySteps } from '@/src/hooks/useDailySteps';
import { createGymRepository, type DashboardSummary, type TopBestMarkRecord } from '@/src/db/gymRepository';
import { useTheme } from '@/src/theme';
import { formatDateTime } from '@/src/utils/date';
import { toUserMessage } from '@/src/utils/userError';

type PressState = { pressed: boolean; focused?: boolean };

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

  const hasActiveSession = summary.activeSessionId != null;

  return (
    <Screen testID="home-screen">
      <View style={styles.headerRow}>
        <Text accessibilityRole="header" style={[theme.type.display, { color: theme.colors.text }]}>
          HEAVY
        </Text>
        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Abrir ajustes"
            onPress={() => router.push('/settings')}
            style={({ pressed, focused }: PressState) => [
              styles.iconButton,
              {
                borderRadius: theme.radius.sm,
                borderWidth: theme.rules.bar,
                borderColor: focused === true ? theme.colors.focus : theme.colors.text,
                backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent'
              }
            ]}
          >
            <Ionicons name="settings-outline" size={22} color={theme.colors.text} />
          </Pressable>
          <ThemeToggle />
        </View>
      </View>

      {summaryStatus === 'loading' ? (
        <Card>
          <Text style={[theme.type.body, { color: theme.colors.textMuted }]}>Cargando tu inicio...</Text>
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
          {/* Signature: today's figures under the bar rule, parted by hairlines. */}
          <Section title="Tu estado actual">
            <View
              style={[
                styles.figureGrid,
                { borderBottomColor: theme.colors.ruleStrong, borderBottomWidth: theme.rules.bar }
              ]}
            >
              <View style={styles.figureRow}>
                <FigureCell
                  label="Pasos hoy"
                  value={stepsData.isLoading ? '...' : stepsData.steps != null ? stepsData.steps : '—'}
                  first
                  wide
                />
                <FigureCell
                  label="Sesión activa"
                  value={hasActiveSession ? 'En curso' : 'No'}
                  highlighted={hasActiveSession}
                />
              </View>
              <View style={[styles.figureRow, { borderTopColor: theme.colors.rule, borderTopWidth: theme.rules.hair }]}>
                <FigureCell label="Rutinas" value={summary.routinesCount} first wide />
                <FigureCell label="Sesiones completadas" value={summary.completedSessionsCount} />
              </View>
            </View>
          </Section>

          <Section title={hasActiveSession ? 'Sesión activa' : 'Siguiente paso'}>
            {hasActiveSession ? (
              <>
                <Text style={[theme.type.body, { color: theme.colors.text }]}>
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
                <Text style={[theme.type.body, { color: theme.colors.text }]}>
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
          </Section>

          <Section title="Mejores marcas">
            {bestMarksStatus === 'loading' ? (
              <Text style={[theme.type.body, { color: theme.colors.textMuted }]}>Cargando mejores marcas...</Text>
            ) : null}

            {bestMarksStatus === 'error' ? (
              <View style={styles.stackSm}>
                <Text style={[theme.type.bodyStrong, { color: theme.colors.danger }]}>
                  {bestMarksError ?? 'No pudimos cargar las marcas.'}
                </Text>
                <SecondaryButton
                  label="Reintentar"
                  onPress={() => {
                    void loadDashboard();
                  }}
                />
              </View>
            ) : null}

            {bestMarksStatus === 'success' && topBestMarks.length === 0 ? (
              <Text style={[theme.type.body, { color: theme.colors.textMuted }]}>
                Todavía no hay series con peso registradas para mostrar mejores marcas.
              </Text>
            ) : null}

            {bestMarksStatus === 'success' && topBestMarks.length > 0 ? (
              <View>
                {topBestMarks.map((mark, index) => (
                  <View
                    key={`${mark.exerciseId ?? 'snapshot'}-${mark.exerciseName}`}
                    style={[
                      styles.ruledRow,
                      {
                        borderTopColor: theme.colors.rule,
                        borderTopWidth: index === 0 ? 0 : theme.rules.hair
                      }
                    ]}
                  >
                    <Text style={[theme.type.bodyStrong, { color: theme.colors.text }]} numberOfLines={1}>
                      {mark.exerciseName}
                    </Text>
                    <Text style={[theme.type.mono, { color: theme.colors.text }]}>
                      {mark.weight} kg · {formatMetric(mark.reps, 'reps')} · {formatMetric(mark.rir, 'RIR')}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </Section>

          {summary.lastCompletedSessionId != null ? (
            <Section title="Última sesión completada">
              <View style={styles.lastSessionBody}>
                <Text style={[theme.type.bodyStrong, { color: theme.colors.text }]}>
                  Rutina: {summary.lastCompletedSessionRoutineName ?? 'Sin rutina'}
                </Text>
                <Text style={[theme.type.label, { color: theme.colors.textMuted }]}>
                  Finalizada:{' '}
                  <Text style={[theme.type.mono, { color: theme.colors.text }]}>
                    {summary.lastCompletedSessionCompletedAt != null
                      ? formatDateTime(summary.lastCompletedSessionCompletedAt)
                      : 'Fecha no disponible'}
                  </Text>
                </Text>
              </View>
              <SecondaryButton
                label="Abrir en historial"
                onPress={() => {
                  router.push(
                    `/(tabs)/history?openSessionId=${summary.lastCompletedSessionId}&openRequest=${Date.now()}`
                  );
                }}
              />
            </Section>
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

          <Section title="Acciones rápidas">
            <View style={{ borderBottomColor: theme.colors.rule, borderBottomWidth: theme.rules.hair }}>
              <QuickLink href="/(tabs)/exercises" label="Gestionar ejercicios" />
              <QuickLink href="/(tabs)/routines" label="Ver rutinas" />
              <QuickLink href="/(tabs)/train" label="Iniciar o reanudar entrenamiento" />
              <QuickLink href="/(tabs)/history" label="Revisar historial" />
            </View>
          </Section>
        </>
      ) : null}
    </Screen>
  );
}

/** A section opened by the 2px bar rule; never a boxed card. */
const Section = ({ title, children }: PropsWithChildren<{ title: string }>): React.JSX.Element => {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.section,
        { borderTopColor: theme.colors.ruleStrong, borderTopWidth: theme.rules.bar, paddingTop: theme.spacing.sm }
      ]}
    >
      <Text accessibilityRole="header" style={[theme.type.title, { color: theme.colors.text }]}>
        {title}
      </Text>
      {children}
    </View>
  );
};

type FigureCellProps = {
  label: string;
  value: string | number;
  first?: boolean;
  wide?: boolean;
  highlighted?: boolean;
};

const FigureCell = ({
  label,
  value,
  first = false,
  wide = false,
  highlighted = false
}: FigureCellProps): React.JSX.Element => {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.figureCell,
        {
          flex: wide ? 1.4 : 1,
          borderLeftColor: theme.colors.rule,
          borderLeftWidth: first ? 0 : theme.rules.hair,
          paddingLeft: first ? 0 : theme.spacing.md,
          backgroundColor: highlighted ? theme.colors.primary : 'transparent',
          borderRadius: highlighted ? theme.radius.sm : 0
        }
      ]}
    >
      <Text
        style={[theme.type.figure, { color: highlighted ? theme.colors.onPrimary : theme.colors.text }]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
      <Text style={[theme.type.label, { color: highlighted ? theme.colors.onPrimary : theme.colors.textMuted }]}>
        {label}
      </Text>
    </View>
  );
};

type SecondaryButtonProps = {
  label: string;
  onPress: () => void;
};

/** The second control of the pair: bordered 2px in ink, display caps. */
const SecondaryButton = ({ label, onPress }: SecondaryButtonProps): React.JSX.Element => {
  const { theme } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed, focused }: PressState) => [
        styles.secondaryButton,
        {
          borderRadius: theme.radius.sm,
          borderWidth: theme.rules.bar,
          borderColor: focused === true ? theme.colors.focus : theme.colors.text,
          backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent'
        }
      ]}
    >
      <Text style={[theme.type.button, { color: theme.colors.text }]}>{label}</Text>
    </Pressable>
  );
};

type QuickLinkProps = {
  href: '/(tabs)/exercises' | '/(tabs)/routines' | '/(tabs)/train' | '/(tabs)/history';
  label: string;
};

const QuickLink = ({ href, label }: QuickLinkProps): React.JSX.Element => {
  const { theme } = useTheme();

  return (
    <View style={{ borderTopColor: theme.colors.rule, borderTopWidth: theme.rules.hair }}>
      <Link href={href} asChild>
        <Pressable
          accessibilityRole="button"
          style={({ pressed, focused }: PressState) => [
            styles.quickLink,
            {
              borderRadius: theme.radius.sm,
              borderWidth: theme.rules.bar,
              borderColor: focused === true ? theme.colors.focus : 'transparent',
              backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent'
            }
          ]}
        >
          <Text style={[theme.type.bodyStrong, styles.quickLinkText, { color: theme.colors.text }]}>{label}</Text>
          <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
        </Pressable>
      </Link>
    </View>
  );
};

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    paddingTop: 16
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center'
  },
  section: {
    gap: 12
  },
  figureGrid: {
    paddingBottom: 4
  },
  figureRow: {
    flexDirection: 'row',
    alignItems: 'stretch'
  },
  figureCell: {
    justifyContent: 'flex-end',
    paddingVertical: 10,
    paddingRight: 12,
    gap: 2
  },
  stackSm: {
    gap: 8
  },
  ruledRow: {
    paddingVertical: 10,
    gap: 2
  },
  lastSessionBody: {
    gap: 4
  },
  secondaryButton: {
    minHeight: 44,
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16
  },
  quickLink: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 8,
    paddingVertical: 10
  },
  quickLinkText: {
    flex: 1
  }
});

const formatMetric = (value: number | null, unit: string): string => (value == null ? `— ${unit}` : `${value} ${unit}`);
