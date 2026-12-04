import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Platform, ScrollView, View, type ListRenderItem, type ViewStyle } from 'react-native';

import { getMuscleGroupLabel, MUSCLE_GROUPS } from '@/src/constants/muscleGroups';
import { createGymRepository, type ExerciseRecord } from '@/src/db/gymRepository';
import {
  GroupedListSkeleton,
  GroupedRowSeparator,
  hasActiveFilters,
  resolveExerciseBackPath,
  resolveReturnTo,
  useGroupedRowStyle,
  type GroupFilter
} from '@/src/features/exercises';
import { useTheme } from '@/src/theme';
import { Button, Chip, EmptyState, ErrorState, ListRow, Screen, Text, TextField } from '@/src/ui';

/** Typing pause before the library query runs. */
const SEARCH_DEBOUNCE_MS = 200;

const keyById = (item: ExerciseRecord): string => String(item.id);

type BrowserRowProps = { exercise: ExerciseRecord; rowStyle: ViewStyle; onOpen: (exerciseId: number) => void };

const BrowserRow = memo(function BrowserRow({ exercise, rowStyle, onOpen }: BrowserRowProps): React.JSX.Element {
  const hasNotes = exercise.notes != null && exercise.notes.trim().length > 0;
  return (
    <View style={rowStyle}>
      <ListRow
        title={exercise.name}
        subtitle={hasNotes ? (exercise.notes ?? undefined) : 'Sin notas'}
        value={getMuscleGroupLabel(exercise.muscleGroup)}
        chevron
        accessibilityHint="Abre el ejercicio"
        onPress={() => onOpen(exercise.id)}
      />
    </View>
  );
});

export default function ExerciseBrowserScreen(): React.JSX.Element {
  const db = useSQLiteContext();
  const repository = useMemo(() => createGymRepository(db), [db]);
  const { theme } = useTheme();
  const router = useRouter();
  const groupedRowStyle = useGroupedRowStyle();
  const params = useLocalSearchParams<{ returnTo?: string | string[] }>();

  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<GroupFilter>('all');
  const [items, setItems] = useState<ExerciseRecord[]>([]);
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  /** Ignores responses of superseded searches. */
  const requestRef = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query]);

  const loadExercises = useCallback(async () => {
    const request = ++requestRef.current;
    try {
      // Keep the current results on screen while a refinement loads (no skeleton flash per keystroke).
      setStatus((current) => (current === 'success' ? current : 'loading'));
      const muscleGroup = selectedGroup === 'all' ? null : selectedGroup;
      const results = await repository.searchExercises(debouncedQuery, muscleGroup);
      if (request !== requestRef.current) return;
      setItems(results);
      setStatus('success');
    } catch {
      if (request !== requestRef.current) return;
      setStatus('error');
    }
  }, [debouncedQuery, repository, selectedGroup]);

  useFocusEffect(
    useCallback(() => {
      void loadExercises();
    }, [loadExercises])
  );

  const returnTo = resolveReturnTo(params.returnTo);
  const filtersActive = hasActiveFilters(debouncedQuery, selectedGroup);

  const createExercise = useCallback(() => router.push('/exercises/new?returnTo=browser'), [router]);
  const openExercise = useCallback(
    (exerciseId: number) => router.push(`/exercises/${exerciseId}?returnTo=browser`),
    [router]
  );
  const clearFilters = useCallback(() => {
    setQuery('');
    setDebouncedQuery('');
    setSelectedGroup('all');
  }, []);

  const count = items.length;
  const renderItem = useCallback<ListRenderItem<ExerciseRecord>>(
    ({ item, index }) => <BrowserRow exercise={item} rowStyle={groupedRowStyle(index, count)} onOpen={openExercise} />,
    [count, groupedRowStyle, openExercise]
  );

  const header = (
    <View style={{ gap: theme.space.md, paddingBottom: theme.space.md }}>
      <Text variant="callout" tone="secondary">
        Buscá por nombre o filtrá por grupo muscular.
      </Text>
      <TextField
        value={query}
        onChangeText={setQuery}
        placeholder="Buscar por nombre"
        accessibilityLabel="Buscar ejercicio por nombre"
        clearable
        autoCorrect={false}
        returnKeyType="search"
        onSubmitEditing={() => setDebouncedQuery(query)}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={{ marginHorizontal: -theme.space.gutter }}
        contentContainerStyle={{ gap: theme.space.xs, paddingHorizontal: theme.space.gutter }}
      >
        <Chip label="Todos" selected={selectedGroup === 'all'} onPress={() => setSelectedGroup('all')} />
        {MUSCLE_GROUPS.map((group) => (
          <Chip
            key={group.value}
            label={group.label}
            selected={selectedGroup === group.value}
            onPress={() => setSelectedGroup(selectedGroup === group.value ? 'all' : group.value)}
          />
        ))}
      </ScrollView>
    </View>
  );

  return (
    <Screen scroll={false} padded={false}>
      <FlatList
        testID="exercise-browser-screen"
        data={status === 'success' ? items : []}
        keyExtractor={keyById}
        renderItem={renderItem}
        ItemSeparatorComponent={GroupedRowSeparator}
        ListHeaderComponent={header}
        ListEmptyComponent={
          status === 'loading' ? (
            <GroupedListSkeleton accessibilityLabel="Cargando ejercicios..." />
          ) : status === 'error' ? (
            <ErrorState
              title="No pudimos cargar resultados"
              description="Reintentá para volver a consultar tu biblioteca local."
              onRetry={() => void loadExercises()}
            />
          ) : filtersActive ? (
            <EmptyState
              icon="search-outline"
              title="No hay ejercicios para esos filtros"
              description="Probá otro nombre, cambiá el grupo muscular o creá un ejercicio nuevo."
              actionLabel="Limpiar filtros"
              onAction={clearFilters}
            />
          ) : (
            <EmptyState
              icon="barbell-outline"
              title="Tu biblioteca está vacía"
              description="Creá tu primer ejercicio para poder usarlo después en tus rutinas y sesiones."
              actionLabel="Crear ejercicio"
              onAction={createExercise}
            />
          )
        }
        ListFooterComponent={
          <View style={{ gap: theme.space.xs, marginTop: theme.space.lg }}>
            <Button label="Crear ejercicio" icon="add" variant="secondary" fullWidth onPress={createExercise} />
            <Button
              label="Volver"
              variant="tertiary"
              fullWidth
              onPress={() => {
                router.replace(resolveExerciseBackPath(returnTo));
              }}
            />
          </View>
        }
        contentContainerStyle={{
          paddingHorizontal: theme.space.gutter,
          paddingTop: theme.space.md,
          paddingBottom: theme.space.xxl
        }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        initialNumToRender={12}
      />
    </Screen>
  );
}
