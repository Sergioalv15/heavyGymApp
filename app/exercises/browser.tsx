import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import { Card, EmptyState, Screen } from '@/src/components/AppUi';
import { getMuscleGroupLabel, MUSCLE_GROUPS, type MuscleGroupValue } from '@/src/constants/muscleGroups';
import { createGymRepository, type ExerciseRecord } from '@/src/db/gymRepository';
import { useTheme } from '@/src/theme';

type ReturnTo = 'tab' | 'browser';

const resolveReturnTo = (value: string | string[] | undefined): ReturnTo => {
  if (value === 'browser') {
    return 'browser';
  }
  return 'tab';
};

const resolveBackPath = (returnTo: ReturnTo): '/(tabs)/exercises' | '/exercises/browser?returnTo=tab' => {
  if (returnTo === 'browser') {
    return '/exercises/browser?returnTo=tab';
  }
  return '/(tabs)/exercises';
};

export default function ExerciseBrowserScreen(): React.JSX.Element {
  const db = useSQLiteContext();
  const repository = useMemo(() => createGymRepository(db), [db]);
  const { theme } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ returnTo?: string | string[] }>();

  const [query, setQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<MuscleGroupValue | 'all'>('all');
  const [items, setItems] = useState<ExerciseRecord[]>([]);
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');

  const loadExercises = useCallback(async () => {
    try {
      setStatus('loading');
      const muscleGroup = selectedGroup === 'all' ? null : selectedGroup;
      const results = await repository.searchExercises(query, muscleGroup);
      setItems(results);
      setStatus('success');
    } catch {
      setStatus('error');
    }
  }, [query, repository, selectedGroup]);

  useFocusEffect(
    useCallback(() => {
      void loadExercises();
    }, [loadExercises])
  );

  const returnTo = resolveReturnTo(params.returnTo);

  return (
    <Screen testID="exercise-browser-screen">
      <Card title="Explorar biblioteca">
        <Text style={[styles.helperText, { color: theme.colors.textMuted }]}>Buscá por nombre o filtrá por grupo muscular.</Text>
        <TextInput
          accessibilityLabel="Buscar ejercicio por nombre"
          placeholder="Buscar por nombre"
          placeholderTextColor={theme.colors.textMuted}
          value={query}
          onChangeText={setQuery}
          style={[
            styles.input,
            {
              color: theme.colors.text,
              borderColor: theme.colors.border,
              backgroundColor: theme.colors.background
            }
          ]}
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          <FilterChip
            label="Todos"
            active={selectedGroup === 'all'}
            onPress={() => {
              setSelectedGroup('all');
            }}
          />
          {MUSCLE_GROUPS.map((group) => (
            <FilterChip
              key={group.value}
              label={group.label}
              active={selectedGroup === group.value}
              onPress={() => {
                setSelectedGroup(group.value);
              }}
            />
          ))}
        </ScrollView>

        <View style={styles.topActionsRow}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              void loadExercises();
            }}
            style={({ pressed }) => [
              styles.secondaryButton,
              {
                backgroundColor: theme.colors.surfaceMuted,
                opacity: pressed ? 0.6 : 1
              }
            ]}
          >
            <Text style={[styles.secondaryButtonText, { color: theme.colors.text }]}>Buscar</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => {
              router.push('/exercises/new?returnTo=browser');
            }}
            style={({ pressed }) => [
              styles.primaryButton,
              {
                backgroundColor: theme.colors.primary,
                opacity: pressed ? 0.6 : 1
              }
            ]}
          >
            <Text style={[styles.primaryButtonText, { color: theme.colors.onPrimary }]}>Crear ejercicio</Text>
          </Pressable>
        </View>
      </Card>

      {status === 'loading' ? (
        <Card>
          <Text style={[styles.helperText, { color: theme.colors.textMuted }]}>Cargando ejercicios...</Text>
        </Card>
      ) : null}

      {status === 'error' ? (
        <EmptyState
          title="No pudimos cargar resultados"
          description="Reintentá para volver a consultar tu biblioteca local."
          actionLabel="Reintentar"
          onActionPress={() => {
            void loadExercises();
          }}
        />
      ) : null}

      {status === 'success' && items.length === 0 ? (
        <EmptyState
          title="No hay ejercicios para esos filtros"
          description="Probá otro nombre, cambiá el grupo muscular o creá un ejercicio nuevo."
          actionLabel="Crear ejercicio"
          onActionPress={() => {
            router.push('/exercises/new?returnTo=browser');
          }}
        />
      ) : null}

      {status === 'success' && items.length > 0 ? (
        <View style={styles.listContainer}>
          {items.map((exercise) => (
            <Pressable
              key={exercise.id}
              accessibilityRole="button"
              onPress={() => {
                router.push(`/exercises/${exercise.id}?returnTo=browser`);
              }}
              style={({ pressed }) => [
                styles.exerciseItem,
                { opacity: pressed ? 0.6 : 1 }
              ]}
            >
              <Text style={[styles.exerciseName, { color: theme.colors.text }]}>{exercise.name}</Text>
              <Text style={[styles.exerciseMeta, { color: theme.colors.textMuted }]}>
                {getMuscleGroupLabel(exercise.muscleGroup)}
              </Text>
              <Text style={[styles.exerciseNotes, { color: theme.colors.textMuted }]}>
                {exercise.notes != null && exercise.notes.trim().length > 0 ? exercise.notes : 'Sin notas'}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        onPress={() => {
          router.replace(resolveBackPath(returnTo));
        }}
        style={({ pressed }) => [
          styles.backButton,
          {
            backgroundColor: theme.colors.surfaceMuted,
            opacity: pressed ? 0.6 : 1
          }
        ]}
      >
        <Text style={[styles.backButtonText, { color: theme.colors.text }]}>Volver</Text>
      </Pressable>
    </Screen>
  );
}

type FilterChipProps = {
  label: string;
  active: boolean;
  onPress: () => void;
};

const FilterChip = ({ label, active, onPress }: FilterChipProps): React.JSX.Element => {
  const { theme } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.filterChip,
        {
          borderColor: active ? theme.colors.primary : theme.colors.border,
          backgroundColor: active ? theme.colors.surfaceMuted : theme.colors.surface,
          opacity: pressed ? 0.85 : 1
        }
      ]}
    >
      <Text style={[styles.filterChipText, { color: active ? theme.colors.primary : theme.colors.textMuted }]}>{label}</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  helperText: {
    fontSize: 14,
    lineHeight: 20
  },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16
  },
  filterRow: {
    gap: 6,
    paddingRight: 8
  },
  filterChip: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600'
  },
  topActionsRow: {
    flexDirection: 'row',
    gap: 8
  },
  secondaryButton: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center'
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '600'
  },
  primaryButton: {
    flex: 1.4,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center'
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: '600'
  },
  listContainer: {
    gap: 6
  },
  exerciseItem: {
    paddingVertical: 8,
    gap: 2
  },
  exerciseName: {
    fontSize: 15,
    fontWeight: '600'
  },
  exerciseMeta: {
    fontSize: 13,
    fontWeight: '500'
  },
  exerciseNotes: {
    fontSize: 13,
    lineHeight: 19
  },
  backButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center'
  },
  backButtonText: {
    fontSize: 15,
    fontWeight: '600'
  }
});
