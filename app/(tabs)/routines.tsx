import { Ionicons } from '@expo/vector-icons';
import { Link, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import { EmptyState, PrimaryButton, Screen } from '@/src/components/AppUi';
import { createGymRepository, type RoutineSummaryRecord } from '@/src/db/gymRepository';
import { useTheme } from '@/src/theme';

type PressState = { pressed: boolean; focused?: boolean };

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
      <Text accessibilityRole="header" style={[theme.type.display, { color: theme.colors.text }]}>
        Rutinas
      </Text>

      {status === 'loading' ? (
        <Text style={[theme.type.body, { color: theme.colors.textMuted }]}>Cargando rutinas...</Text>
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
            /* The list as a ruled sheet: one bar rule opens it, hairlines part the routines. */
            <View
              style={[
                styles.listContainer,
                { borderTopColor: theme.colors.ruleStrong, borderTopWidth: theme.rules.bar }
              ]}
            >
              {routines.map((routine, index) => (
                <View
                  key={routine.id}
                  style={{ borderBottomColor: theme.colors.rule, borderBottomWidth: theme.rules.hair }}
                >
                  <Link href={`/routines/${routine.id}`} asChild>
                    <Pressable
                      accessibilityRole="button"
                      style={({ pressed, focused }: PressState) => [
                        styles.routineRow,
                        {
                          borderRadius: theme.radius.sm,
                          borderWidth: theme.rules.bar,
                          borderColor: focused === true ? theme.colors.focus : 'transparent',
                          backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent'
                        }
                      ]}
                    >
                      <Text style={[theme.type.mono, styles.rowIndex, { color: theme.colors.textMuted }]}>
                        {String(index + 1).padStart(2, '0')}
                      </Text>
                      <View style={styles.rowBody}>
                        <Text style={[theme.type.bodyStrong, { color: theme.colors.text }]}>{routine.name}</Text>
                        <View style={styles.countRow}>
                          <Text style={[theme.type.mono, { color: theme.colors.text }]}>{routine.exerciseCount}</Text>
                          <Text style={[theme.type.label, { color: theme.colors.textMuted }]}>
                            ejercicio{routine.exerciseCount === 1 ? '' : 's'}
                          </Text>
                        </View>
                        {routine.notes != null && routine.notes.trim().length > 0 ? (
                          <Text style={[theme.type.label, { color: theme.colors.textMuted }]}>{routine.notes}</Text>
                        ) : null}
                      </View>
                      <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
                    </Pressable>
                  </Link>
                </View>
              ))}
            </View>
          )}

          <PrimaryButton
            label="Crear rutina"
            onPress={() => {
              router.push('/routines/new');
            }}
          />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  spacer: {
    height: 16
  },
  listContainer: {
    gap: 0
  },
  routineRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 6
  },
  rowIndex: {
    minWidth: 24
  },
  rowBody: {
    flex: 1,
    gap: 2
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6
  }
});
