import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import { EmptyState, PrimaryButton, Screen } from '@/src/components/AppUi';
import { createGymRepository, type RoutineSummaryRecord, type WorkoutSessionRecord } from '@/src/db/gymRepository';
import { useTheme } from '@/src/theme';
import { formatDateTime } from '@/src/utils/date';
import { toUserMessage } from '@/src/utils/userError';

type PressState = { pressed: boolean; focused?: boolean };

export default function TrainTabScreen(): React.JSX.Element {
  const db = useSQLiteContext();
  const repository = useMemo(() => createGymRepository(db), [db]);
  const router = useRouter();
  const { theme } = useTheme();

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [routines, setRoutines] = useState<RoutineSummaryRecord[]>([]);
  const [activeSession, setActiveSession] = useState<WorkoutSessionRecord | null>(null);
  const [startingRoutineId, setStartingRoutineId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setStatus('loading');
      const [loadedRoutines, loadedActiveSession] = await Promise.all([
        repository.listRoutineSummaries(),
        repository.getActiveWorkoutSession()
      ]);

      setRoutines(loadedRoutines);
      setActiveSession(loadedActiveSession);
      setActionError(null);
      setStatus('success');
    } catch {
      setStatus('error');
    }
  }, [repository]);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData])
  );

  const handleStartRoutine = async (routineId: number): Promise<void> => {
    try {
      setStartingRoutineId(routineId);
      setActionError(null);
      const sessionId = await repository.startWorkoutSession({ routineId });
      router.push(`/train/session/${sessionId}`);
    } catch (error) {
      setActionError(toUserMessage(error, 'No pudimos iniciar la sesión. Reintentá en unos segundos.'));
      await loadData();
    } finally {
      setStartingRoutineId(null);
    }
  };

  return (
    <Screen testID="train-tab-screen">
      <View style={styles.spacer} />
      <Text accessibilityRole="header" style={[theme.type.display, { color: theme.colors.text }]}>
        Entrenar
      </Text>

      {status === 'loading' ? (
        <Text style={[theme.type.body, { color: theme.colors.textMuted }]}>Cargando rutinas y sesión activa...</Text>
      ) : null}

      {status === 'error' ? (
        <EmptyState
          title="No pudimos cargar Entrenar"
          description="Reintentá para consultar tus rutinas guardadas y la sesión activa de este dispositivo."
          actionLabel="Reintentar"
          onActionPress={() => {
            void loadData();
          }}
        />
      ) : null}

      {status === 'success' ? (
        <>
          {activeSession != null ? (
            /* The running session as one ink band: the only volt on the screen is its resume fill. */
            <View
              style={[
                styles.activeBand,
                { backgroundColor: theme.colors.ink, borderRadius: theme.radius.sm, padding: theme.spacing.md }
              ]}
            >
              <Text accessibilityRole="header" style={[theme.type.title, { color: theme.colors.onInk }]}>
                Sesión activa detectada
              </Text>
              <Text style={[theme.type.body, { color: theme.colors.onInk }]}>Ya tenés una sesión en curso.</Text>
              <View style={styles.metaRow}>
                <Text style={[theme.type.label, { color: theme.colors.onInk }]}>Inicio:</Text>
                <Text style={[theme.type.mono, { color: theme.colors.onInk }]}>
                  {formatDateTime(activeSession.startedAt)}
                </Text>
              </View>
              <PrimaryButton
                label="Reanudar sesión"
                onPress={() => {
                  router.push(`/train/session/${activeSession.id}`);
                }}
              />
              <Text style={[theme.type.label, { color: theme.colors.onInk }]}>
                Finalizá esta sesión para poder iniciar otra.
              </Text>
            </View>
          ) : null}

          {actionError != null ? (
            <Text style={[theme.type.bodyStrong, { color: theme.colors.danger }]}>{actionError}</Text>
          ) : null}

          {routines.length === 0 ? (
            <EmptyState
              title="No tenés rutinas disponibles"
              description="Para empezar a entrenar, primero creá al menos una rutina desde la pestaña Rutinas."
              actionLabel="Ir a rutinas"
              onActionPress={() => {
                router.push('/(tabs)/routines');
              }}
            />
          ) : (
            /* Routines as a ruled start sheet: bar rule opens and closes it, hairlines part the rows. */
            <View
              style={{
                borderTopColor: theme.colors.ruleStrong,
                borderTopWidth: theme.rules.bar,
                borderBottomColor: theme.colors.ruleStrong,
                borderBottomWidth: theme.rules.bar
              }}
            >
              {routines.map((routine, index) => {
                const disabled = activeSession != null || startingRoutineId != null;
                const isStarting = startingRoutineId === routine.id;
                const tone = disabled ? theme.colors.textMuted : theme.colors.text;
                return (
                  <View
                    key={routine.id}
                    style={[
                      styles.routineRow,
                      index > 0 ? { borderTopColor: theme.colors.rule, borderTopWidth: theme.rules.hair } : null
                    ]}
                  >
                    <Text style={[theme.type.mono, styles.rowIndex, { color: theme.colors.textMuted }]}>
                      {String(index + 1).padStart(2, '0')}
                    </Text>
                    <View style={styles.rowBody}>
                      <Text style={[theme.type.bodyStrong, { color: theme.colors.text }]}>{routine.name}</Text>
                      <View style={styles.metaRow}>
                        <Text style={[theme.type.label, { color: theme.colors.textMuted }]}>Ejercicios:</Text>
                        <Text style={[theme.type.mono, { color: theme.colors.text }]}>{routine.exerciseCount}</Text>
                      </View>
                      {routine.notes != null && routine.notes.trim().length > 0 ? (
                        <Text style={[theme.type.label, { color: theme.colors.textMuted }]}>{routine.notes}</Text>
                      ) : null}
                      <Pressable
                        accessibilityRole="button"
                        disabled={disabled}
                        onPress={() => {
                          void handleStartRoutine(routine.id);
                        }}
                        style={({ pressed, focused }: PressState) => [
                          styles.startButton,
                          {
                            borderRadius: theme.radius.sm,
                            borderWidth: theme.rules.bar,
                            borderColor: focused === true ? theme.colors.focus : disabled ? theme.colors.rule : tone,
                            backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent'
                          }
                        ]}
                      >
                        <Ionicons name="play" size={16} color={tone} />
                        <Text style={[theme.type.button, { color: tone }]}>
                          {isStarting ? 'Iniciando sesión...' : 'Iniciar sesión'}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  spacer: {
    height: 16
  },
  activeBand: {
    gap: 12
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: 6
  },
  routineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 6
  },
  rowIndex: {
    minWidth: 24,
    paddingTop: 2
  },
  rowBody: {
    flex: 1,
    gap: 6
  },
  startButton: {
    minHeight: 44,
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16
  }
});
