import { Link, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import { Card, EmptyState, PrimaryButton, Screen, SectionTitle } from '@/src/components/AppUi';
import { createGymRepository, type RoutineSummaryRecord } from '@/src/db/gymRepository';
import { useTheme } from '@/src/theme';

export default function RoutinesTabScreen(): React.JSX.Element {
  const db = useSQLiteContext();
  const repository = useMemo(() => createGymRepository(db), [db]);
  const router = useRouter();
  const { theme } = useTheme();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [routines, setRoutines] = useState<RoutineSummaryRecord[]>([]);

  const loadRoutines = useCallback(async () => {
    try {
      setStatus('loading');
      const data = await repository.listRoutineSummaries();
      setRoutines(data);
      setStatus('success');
    } catch {
      setStatus('error');
    }
  }, [repository]);

  useFocusEffect(
    useCallback(() => {
      void loadRoutines();
    }, [loadRoutines])
  );

  return (
    <Screen testID="routines-tab-screen">
      <View style={styles.spacer} />
      <SectionTitle>Rutinas</SectionTitle>

      {status === 'loading' ? (
        <Card>
          <Text style={[styles.infoText, { color: theme.colors.textMuted }]}>Cargando rutinas...</Text>
        </Card>
      ) : null}

      {status === 'error' ? (
        <EmptyState
          title="No pudimos cargar tus rutinas"
          description="Reintentá para volver a consultar tus rutinas guardadas en este dispositivo."
          actionLabel="Reintentar"
          onActionPress={() => {
            void loadRoutines();
          }}
        />
      ) : null}

      {status === 'success' ? (
        <>
          {routines.length === 0 ? (
            <EmptyState
              title="Todavía no tenés rutinas"
              description="Creá tu primera rutina para organizar el orden de ejercicios que querés repetir."
              actionLabel="Crear rutina"
              onActionPress={() => {
                router.push('/routines/new');
              }}
            />
          ) : (
            <View style={styles.listContainer}>
              {routines.map((routine) => (
                <Link key={routine.id} href={`/routines/${routine.id}`} asChild>
                  <Pressable
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.routineCard,
                      {
                        borderColor: theme.colors.border,
                        backgroundColor: theme.colors.surface,
                        opacity: pressed ? 0.85 : 1
                      }
                    ]}
                  >
                    <Text style={[styles.routineName, { color: theme.colors.text }]}>{routine.name}</Text>
                    <Text style={[styles.exerciseCount, { color: theme.colors.textMuted }]}>
                      {routine.exerciseCount} ejercicio{routine.exerciseCount === 1 ? '' : 's'}
                    </Text>
                    {routine.notes != null && routine.notes.trim().length > 0 ? (
                      <Text style={[styles.routineNotes, { color: theme.colors.textMuted }]}>{routine.notes}</Text>
                    ) : null}
                  </Pressable>
                </Link>
              ))}
            </View>
          )}

          <PrimaryButton
            label="Crear rutina"
            onPress={() => { router.push('/routines/new'); }}
          />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  infoText: {
    fontSize: 15,
    lineHeight: 22
  },
  listContainer: {
    gap: 10
  },
  routineCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 4
  },
  routineName: {
    fontSize: 16,
    fontWeight: '700'
  },
  exerciseCount: {
    fontSize: 13,
    fontWeight: '600'
  },
  routineNotes: {
    fontSize: 13,
    lineHeight: 19
  },
  spacer: {
    height: 16
  }
});
