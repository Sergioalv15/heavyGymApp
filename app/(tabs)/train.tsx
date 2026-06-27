import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import { Card, EmptyState, PrimaryButton, Screen, SectionTitle } from '@/src/components/AppUi';
import { createGymRepository, type RoutineSummaryRecord, type WorkoutSessionRecord } from '@/src/db/gymRepository';
import { useTheme } from '@/src/theme';
import { formatDateTime } from '@/src/utils/date';
import { toUserMessage } from '@/src/utils/userError';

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
      <SectionTitle>Entrenar</SectionTitle>

      {status === 'loading' ? (
        <Text style={[styles.infoText, { color: theme.colors.textMuted }]}>Cargando rutinas y sesión activa...</Text>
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
            <>
              <SectionTitle>Sesión activa detectada</SectionTitle>
              <Text style={[styles.infoText, { color: theme.colors.text }]}>Ya tenés una sesión en curso.</Text>
              <Text style={[styles.metaText, { color: theme.colors.textMuted }]}>Inicio: {formatDateTime(activeSession.startedAt)}</Text>
              <PrimaryButton
                label="Reanudar sesión"
                onPress={() => {
                  router.push(`/train/session/${activeSession.id}`);
                }}
              />
              <Text style={[styles.metaText, { color: theme.colors.textMuted }]}>Finalizá esta sesión para poder iniciar otra.</Text>
            </>
          ) : null}

          {actionError != null ? (
            <Text style={[styles.errorText, { color: theme.colors.danger }]}>{actionError}</Text>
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
            <View style={styles.listContainer}>
              {routines.map((routine) => {
                const disabled = activeSession != null || startingRoutineId != null;
                const isStarting = startingRoutineId === routine.id;
                return (
                  <View key={routine.id} style={styles.routineSection}>
                    <Text style={[styles.routineTitle, { color: theme.colors.text }]}>{routine.name}</Text>
                    <Text style={[styles.metaText, { color: theme.colors.textMuted }]}>Ejercicios: {routine.exerciseCount}</Text>
                    {routine.notes != null && routine.notes.trim().length > 0 ? (
                      <Text style={[styles.infoText, { color: theme.colors.textMuted }]}>{routine.notes}</Text>
                    ) : null}
                    <Pressable
                      accessibilityRole="button"
                      disabled={disabled}
                      onPress={() => {
                        void handleStartRoutine(routine.id);
                      }}
      style={({ pressed }) => [
                        styles.startButton,
                        {
                          backgroundColor: theme.colors.primary,
                          opacity: disabled ? 0.45 : pressed ? 0.85 : 1
                        }
                      ]}>
                      <Text style={[styles.startButtonText, { color: theme.colors.onPrimary }]}>
                        {isStarting ? 'Iniciando sesión...' : 'Iniciar sesión'}
                      </Text>
                    </Pressable>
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
  infoText: {
    fontSize: 14,
    lineHeight: 21
  },
  metaText: {
    fontSize: 13,
    fontWeight: '600'
  },
  errorText: {
    fontSize: 14,
    fontWeight: '600'
  },
  listContainer: {
    gap: 10
  },
  routineSection: {
    gap: 6
  },
  routineTitle: {
    fontSize: 16,
    fontWeight: '700'
  },
  startButton: {
    minHeight: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10
  },
  startButtonText: {
    fontSize: 15,
    fontWeight: '700'
  },
  spacer: {
    height: 16
  }
});
