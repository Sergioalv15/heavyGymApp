import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import { EmptyState, PrimaryButton, Screen } from '@/src/components/AppUi';
import { getMuscleGroupLabel, MUSCLE_GROUPS, type MuscleGroupValue } from '@/src/constants/muscleGroups';
import { createGymRepository, type ExerciseRecord } from '@/src/db/gymRepository';
import { useTheme } from '@/src/theme';

type ReturnTo = 'tab' | 'browser';

type PressState = { pressed: boolean; focused?: boolean };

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
  const [queryFocused, setQueryFocused] = useState(false);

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
      <View style={styles.header}>
        <Text accessibilityRole="header" style={[theme.type.display, { color: theme.colors.text }]}>
          Explorar biblioteca
        </Text>
        <Text style={[theme.type.body, { color: theme.colors.textMuted }]}>
          Buscá por nombre o filtrá por grupo muscular.
        </Text>
      </View>

      {/* Filter bar: input, group chips and actions under one bar rule. */}
      <View
        style={[
          styles.filterBar,
          { borderTopColor: theme.colors.ruleStrong, borderTopWidth: theme.rules.bar, paddingTop: theme.spacing.md }
        ]}
      >
        <TextInput
          accessibilityLabel="Buscar ejercicio por nombre"
          placeholder="Buscar por nombre"
          placeholderTextColor={theme.colors.textMuted}
          value={query}
          onChangeText={setQuery}
          onFocus={() => {
            setQueryFocused(true);
          }}
          onBlur={() => {
            setQueryFocused(false);
          }}
          style={[
            styles.input,
            theme.type.body,
            {
              color: theme.colors.text,
              borderColor: queryFocused ? theme.colors.focus : theme.colors.border,
              borderWidth: theme.rules.hair,
              borderRadius: theme.radius.sm,
              backgroundColor: theme.colors.surface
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
          <View style={styles.secondaryAction}>
            <SecondaryButton
              label="Buscar"
              onPress={() => {
                void loadExercises();
              }}
            />
          </View>
          <View style={styles.primaryAction}>
            <PrimaryButton
              label="Crear ejercicio"
              onPress={() => {
                router.push('/exercises/new?returnTo=browser');
              }}
            />
          </View>
        </View>
      </View>

      {status === 'loading' ? (
        <Text style={[theme.type.body, { color: theme.colors.textMuted }]}>Cargando ejercicios...</Text>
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

      {/* Signature: the library as a ruled ledger, one hairline per exercise. */}
      {status === 'success' && items.length > 0 ? (
        <View
          style={{
            borderTopColor: theme.colors.ruleStrong,
            borderTopWidth: theme.rules.bar,
            borderBottomColor: theme.colors.ruleStrong,
            borderBottomWidth: theme.rules.bar
          }}
        >
          {items.map((exercise, index) => (
            <View
              key={exercise.id}
              style={{ borderTopColor: theme.colors.rule, borderTopWidth: index === 0 ? 0 : theme.rules.hair }}
            >
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  router.push(`/exercises/${exercise.id}?returnTo=browser`);
                }}
                style={({ pressed, focused }: PressState) => [
                  styles.exerciseItem,
                  {
                    borderRadius: theme.radius.sm,
                    borderWidth: theme.rules.bar,
                    borderColor: focused === true ? theme.colors.focus : 'transparent',
                    backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent'
                  }
                ]}
              >
                <View style={styles.exerciseMain}>
                  <Text style={[theme.type.bodyStrong, { color: theme.colors.text }]} numberOfLines={1}>
                    {exercise.name}
                  </Text>
                  <Text style={[theme.type.label, { color: theme.colors.textMuted }]} numberOfLines={2}>
                    {exercise.notes != null && exercise.notes.trim().length > 0 ? exercise.notes : 'Sin notas'}
                  </Text>
                </View>
                <Text style={[theme.type.label, styles.exerciseMeta, { color: theme.colors.text }]} numberOfLines={1}>
                  {getMuscleGroupLabel(exercise.muscleGroup)}
                </Text>
                <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}

      <SecondaryButton
        label="Volver"
        onPress={() => {
          router.replace(resolveBackPath(returnTo));
        }}
      />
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
      style={({ pressed, focused }: PressState) => [
        styles.filterChip,
        {
          borderRadius: theme.radius.sm,
          borderWidth: theme.rules.hair,
          borderColor: focused === true ? theme.colors.focus : active ? theme.colors.onPrimary : theme.colors.border,
          backgroundColor: active ? theme.colors.primary : pressed ? theme.colors.surfaceMuted : 'transparent'
        }
      ]}
    >
      <Text style={[theme.type.label, { color: active ? theme.colors.onPrimary : theme.colors.text }]}>{label}</Text>
    </Pressable>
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
  header: {
    gap: 4,
    paddingTop: 8
  },
  filterBar: {
    gap: 12
  },
  input: {
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  filterRow: {
    gap: 6,
    paddingRight: 8
  },
  filterChip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12
  },
  topActionsRow: {
    flexDirection: 'row',
    gap: 8
  },
  secondaryAction: {
    flex: 1
  },
  primaryAction: {
    flex: 1.4
  },
  secondaryButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16
  },
  exerciseItem: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 6,
    paddingVertical: 8
  },
  exerciseMain: {
    flex: 1,
    gap: 2
  },
  exerciseMeta: {
    maxWidth: '38%',
    textAlign: 'right'
  }
});
