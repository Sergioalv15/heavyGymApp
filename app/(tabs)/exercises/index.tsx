import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import { Card, EmptyState, PrimaryButton, Screen, SectionTitle } from '@/src/components/AppUi';
import { createGymRepository } from '@/src/db/gymRepository';
import { useTheme } from '@/src/theme';

export default function ExercisesTabScreen(): React.JSX.Element {
  const db = useSQLiteContext();
  const repository = useMemo(() => createGymRepository(db), [db]);
  const router = useRouter();
  const { theme } = useTheme();

  const [exercisesCount, setExercisesCount] = useState(0);
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');

  const loadSummary = useCallback(async () => {
    try {
      setStatus('loading');
      const summary = await repository.getDashboardSummary();
      setExercisesCount(summary.exercisesCount);
      setStatus('success');
    } catch {
      setStatus('error');
    }
  }, [repository]);

  useFocusEffect(
    useCallback(() => {
      void loadSummary();
    }, [loadSummary])
  );

  return (
    <Screen testID="exercises-tab-screen">
      <View style={styles.spacer} />
      <SectionTitle>Biblioteca de ejercicios</SectionTitle>

      {status === 'loading' ? (
        <Card>
          <Text style={[styles.bodyText, { color: theme.colors.textMuted }]}>Cargando resumen de ejercicios...</Text>
        </Card>
      ) : null}

      {status === 'error' ? (
        <EmptyState
          title="No pudimos cargar la biblioteca"
          description="Reintentá para volver a consultar tus ejercicios guardados en el dispositivo."
          actionLabel="Reintentar"
          onActionPress={() => {
            void loadSummary();
          }}
        />
      ) : null}

      {status === 'success' ? (
        <>
          <SectionTitle>Resumen</SectionTitle>
          <View style={styles.resumeBody}>
            <Text style={[styles.countText, { color: theme.colors.text }]}>{exercisesCount}</Text>
            <Text style={[styles.bodyText, { color: theme.colors.textMuted }]}>ejercicios guardados</Text>
          </View>

          {exercisesCount === 0 ? (
            <EmptyState
              title="Tu biblioteca está vacía"
              description="Creá tu primer ejercicio para poder usarlo después en tus rutinas y sesiones."
              actionLabel="Crear ejercicio"
              onActionPress={() => {
                router.push('/exercises/new?returnTo=tab');
              }}
            />
          ) : null}

          <View style={styles.actionsContainer}>
            <PrimaryButton
              label="Crear ejercicio"
              onPress={() => { router.push('/exercises/new?returnTo=tab'); }}
            />
            <PrimaryButton
              label="Abrir biblioteca"
              onPress={() => { router.push('/exercises/browser?returnTo=tab'); }}
            />
          </View>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  bodyText: {
    fontSize: 15,
    lineHeight: 22
  },
  countText: {
    fontSize: 34,
    fontWeight: '800'
  },
  resumeBody: {
    gap: 2
  },
  actionsContainer: {
    gap: 10
  },
  spacer: {
    height: 16
  }
});
