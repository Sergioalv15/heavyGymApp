import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState, type PropsWithChildren } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import { EmptyState, PrimaryButton, Screen } from '@/src/components/AppUi';
import { createGymRepository } from '@/src/db/gymRepository';
import { useTheme } from '@/src/theme';

type PressState = { pressed: boolean; focused?: boolean };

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
      <Text accessibilityRole="header" style={[theme.type.display, { color: theme.colors.text }]}>
        Biblioteca de ejercicios
      </Text>

      {status === 'loading' ? (
        <Text style={[theme.type.body, { color: theme.colors.textMuted }]}>Cargando resumen de ejercicios...</Text>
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
          <Section title="Resumen">
            <View
              style={[
                styles.resumeBody,
                { borderBottomColor: theme.colors.rule, borderBottomWidth: theme.rules.hair }
              ]}
            >
              <Text style={[theme.type.figure, { color: theme.colors.text }]}>{exercisesCount}</Text>
              <Text style={[theme.type.label, { color: theme.colors.textMuted }]}>ejercicios guardados</Text>
            </View>
          </Section>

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
              onPress={() => {
                router.push('/exercises/new?returnTo=tab');
              }}
            />
            <SecondaryButton
              label="Abrir biblioteca"
              onPress={() => {
                router.push('/exercises/browser?returnTo=tab');
              }}
            />
          </View>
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

const styles = StyleSheet.create({
  spacer: {
    height: 16
  },
  section: {
    gap: 12
  },
  resumeBody: {
    gap: 2,
    paddingBottom: 12
  },
  actionsContainer: {
    gap: 10
  },
  secondaryButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16
  }
});
