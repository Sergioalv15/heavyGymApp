import { useFocusEffect, useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { memo, useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  PermissionsAndroid,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type ListRenderItem,
  type ViewStyle
} from 'react-native';

import { getMuscleGroupLabel, MUSCLE_GROUPS, type MuscleGroupValue } from '@/src/constants/muscleGroups';
import {
  createGymRepository,
  type ExerciseRecord,
  type RoutineSummaryRecord,
  type WorkoutSessionRecord
} from '@/src/db/gymRepository';
import { notifyActiveSessionChanged, useElapsedSeconds } from '@/src/features/session';
import { useTheme } from '@/src/theme';
import {
  Button,
  Chip,
  Divider,
  EmptyState,
  ErrorState,
  ListRow,
  PressableScale,
  Screen,
  SegmentedControl,
  Skeleton,
  Surface,
  Text,
  TextField,
  triggerHaptic,
  useToast,
  type SegmentOption
} from '@/src/ui';
import { confirmAsync } from '@/src/utils/confirm';
import { formatElapsed, formatTime } from '@/src/utils/date';
import { toUserMessage } from '@/src/utils/userError';

type Segment = 'rutinas' | 'ejercicios';
type LoadStatus = 'loading' | 'success' | 'error';
type GroupFilter = MuscleGroupValue | 'all';

/**
 * Android 13+: the ongoing workout notification needs POST_NOTIFICATIONS. Asked when a workout starts; a denial
 * only hides the notification. Android stops showing the dialog after two denials, so this is cheap to repeat.
 */
const requestNotificationPermission = async (): Promise<void> => {
  if (Platform.OS !== 'android' || Number(Platform.Version) < 33) return;
  try {
    await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
  } catch {
    // Starting the workout never depends on the notification.
  }
};

const SEGMENTS: readonly SegmentOption<Segment>[] = [
  { value: 'rutinas', label: 'Rutinas' },
  { value: 'ejercicios', label: 'Ejercicios' }
];

const resolveSegment = (value: string | string[] | undefined): Segment =>
  value === 'ejercicios' ? 'ejercicios' : 'rutinas';

/** Case- and accent-insensitive search key. */
const searchKey = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

const keyById = (item: { id: number }): string => String(item.id);

/** Rounds the first/last row so consecutive FlatList rows read as one inset grouped list. */
const useGroupedRowStyle = () => {
  const { theme } = useTheme();
  return useCallback(
    (index: number, count: number): ViewStyle => ({
      backgroundColor: theme.colors.surface,
      borderTopLeftRadius: index === 0 ? theme.radius.group : 0,
      borderTopRightRadius: index === 0 ? theme.radius.group : 0,
      borderBottomLeftRadius: index === count - 1 ? theme.radius.group : 0,
      borderBottomRightRadius: index === count - 1 ? theme.radius.group : 0,
      overflow: 'hidden'
    }),
    [theme]
  );
};

const RowSeparator = (): React.JSX.Element => {
  const { theme } = useTheme();
  return (
    <View style={{ backgroundColor: theme.colors.surface }}>
      <Divider inset={theme.space.md} />
    </View>
  );
};

const ListSkeleton = (): React.JSX.Element => {
  const { theme } = useTheme();
  return (
    <View
      accessibilityLabel="Cargando"
      style={{ backgroundColor: theme.colors.surface, borderRadius: theme.radius.group, padding: theme.space.md }}
    >
      {[0, 1, 2, 3].map((row) => (
        <View key={row} style={[styles.skeletonRow, { gap: theme.space.xs, minHeight: theme.size.rowMin }]}>
          <Skeleton width="60%" height={16} />
          <Skeleton width="30%" height={12} />
        </View>
      ))}
    </View>
  );
};

type RoutineRowProps = {
  routine: RoutineSummaryRecord;
  rowStyle: ViewStyle;
  startDisabled: boolean;
  starting: boolean;
  onOpen: (routineId: number) => void;
  onStart: (routineId: number) => void;
};

/** Routine row: the body opens the editor, the trailing button starts the session in one tap. */
const RoutineRow = memo(function RoutineRow({
  routine,
  rowStyle,
  startDisabled,
  starting,
  onOpen,
  onStart
}: RoutineRowProps): React.JSX.Element {
  const { theme } = useTheme();
  const countLabel = `${routine.exerciseCount} ejercicio${routine.exerciseCount === 1 ? '' : 's'}`;
  const hasNotes = routine.notes != null && routine.notes.trim().length > 0;

  return (
    <View style={[rowStyle, styles.routineRow, { minHeight: theme.size.rowMin, paddingRight: theme.space.sm }]}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`${routine.name}, ${countLabel}`}
        accessibilityHint="Abre la rutina"
        pressedScale={0.99}
        onPress={() => onOpen(routine.id)}
        style={[styles.routineBody, { paddingVertical: theme.space.sm, paddingLeft: theme.space.md, gap: 2 }]}
      >
        <Text variant="body" numberOfLines={2}>
          {routine.name}
        </Text>
        <Text variant="footnote" tone="secondary" tabular numberOfLines={1}>
          {countLabel}
        </Text>
        {hasNotes ? (
          <Text variant="footnote" tone="tertiary" numberOfLines={2}>
            {routine.notes}
          </Text>
        ) : null}
      </PressableScale>
      <Button
        label="Iniciar"
        icon="play"
        size="sm"
        loading={starting}
        disabled={startDisabled}
        accessibilityLabel={starting ? 'Iniciando sesión...' : `Iniciar sesión con ${routine.name}`}
        onPress={() => onStart(routine.id)}
      />
    </View>
  );
});

type ResumeSurfaceProps = {
  session: WorkoutSessionRecord;
  visible: boolean;
  discarding: boolean;
  onResume: () => void;
  onDiscard: () => void;
};

const ResumeSurface = ({
  session,
  visible,
  discarding,
  onResume,
  onDiscard
}: ResumeSurfaceProps): React.JSX.Element => {
  const { theme } = useTheme();
  const elapsed = formatElapsed(useElapsedSeconds(session.startedAt, visible));

  return (
    <Surface shape="large" testID="train-active-session" style={{ gap: theme.space.sm }}>
      <Text variant="footnote" tone="accent" accessibilityRole="header">
        Sesión activa
      </Text>
      <View style={styles.resumeTitleRow}>
        <Text variant="title2" numberOfLines={2} style={styles.flex}>
          {session.routineNameSnapshot ?? 'Sesión en curso'}
        </Text>
        <Text variant="title2" tabular accessibilityLabel={`Tiempo transcurrido ${elapsed}`}>
          {elapsed}
        </Text>
      </View>
      <Text variant="footnote" tone="secondary" tabular>
        Iniciada a las {formatTime(session.startedAt)}
      </Text>
      <Button label="Reanudar sesión" icon="play" size="lg" fullWidth onPress={onResume} />
      <Button
        label="Descartar"
        variant="tertiary"
        haptic={null}
        fullWidth
        loading={discarding}
        disabled={discarding}
        accessibilityHint="Borra esta sesión sin guardarla en el historial"
        testID="discard-active-session"
        onPress={onDiscard}
      />
      <Text variant="footnote" tone="tertiary">
        Finaliza o descarta esta sesión para poder iniciar otra.
      </Text>
    </Surface>
  );
};

export default function TrainTabScreen(): React.JSX.Element {
  const db = useSQLiteContext();
  const repository = useMemo(() => createGymRepository(db), [db]);
  const router = useRouter();
  const toast = useToast();
  const { theme } = useTheme();
  const isFocused = useIsFocused();
  const params = useLocalSearchParams<{ segment?: string | string[] }>();
  const segment = resolveSegment(params.segment);
  const groupedRowStyle = useGroupedRowStyle();

  const [status, setStatus] = useState<LoadStatus>('loading');
  const [routines, setRoutines] = useState<RoutineSummaryRecord[]>([]);
  const [activeSession, setActiveSession] = useState<WorkoutSessionRecord | null>(null);
  const [startingRoutineId, setStartingRoutineId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [discarding, setDiscarding] = useState(false);

  const [exercisesStatus, setExercisesStatus] = useState<LoadStatus>('loading');
  const [exercises, setExercises] = useState<ExerciseRecord[]>([]);
  const [query, setQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<GroupFilter>('all');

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

  const loadExercises = useCallback(async () => {
    try {
      setExercisesStatus('loading');
      setExercises(await repository.listExercises());
      setExercisesStatus('success');
    } catch {
      setExercisesStatus('error');
    }
  }, [repository]);

  useFocusEffect(
    useCallback(() => {
      void loadData();
      void loadExercises();
    }, [loadData, loadExercises])
  );

  const handleStartRoutine = useCallback(
    async (routineId: number): Promise<void> => {
      try {
        setStartingRoutineId(routineId);
        setActionError(null);
        const sessionId = await repository.startWorkoutSession({ routineId });
        await requestNotificationPermission();
        notifyActiveSessionChanged();
        router.push(`/train/session/${sessionId}`);
      } catch (error) {
        setActionError(toUserMessage(error, 'No pudimos iniciar la sesión. Reintentá en unos segundos.'));
        await loadData();
      } finally {
        setStartingRoutineId(null);
      }
    },
    [loadData, repository, router]
  );

  /** Deletes the active session (never reaches the history) so a new routine can be started right away. */
  const handleDiscardSession = useCallback(async (): Promise<void> => {
    if (activeSession == null) {
      return;
    }

    const confirmed = await confirmAsync({
      title: 'Descartar entrenamiento',
      message: 'Se borrará esta sesión y las series registradas. No aparecerá en el historial.',
      confirmLabel: 'Descartar',
      cancelLabel: 'Seguir entrenando',
      destructive: true
    });
    if (!confirmed) {
      return;
    }

    setDiscarding(true);
    try {
      setActionError(null);
      await repository.discardActiveSession(activeSession.id);
      triggerHaptic('warning');
      toast.show({ message: 'Entrenamiento descartado.' });
      notifyActiveSessionChanged();
      await loadData();
    } catch (error) {
      setActionError(toUserMessage(error, 'No pudimos descartar el entrenamiento.'));
    } finally {
      setDiscarding(false);
    }
  }, [activeSession, loadData, repository, toast]);

  const openRoutine = useCallback((routineId: number) => router.push(`/routines/${routineId}`), [router]);
  const startRoutine = useCallback((routineId: number) => void handleStartRoutine(routineId), [handleStartRoutine]);
  const createRoutine = useCallback(() => router.push('/routines/new'), [router]);
  const createExercise = useCallback(() => router.push('/exercises/new?returnTo=tab'), [router]);
  const openExercise = useCallback(
    (exerciseId: number) => router.push(`/exercises/${exerciseId}?returnTo=tab`),
    [router]
  );

  const filteredExercises = useMemo(() => {
    const needle = searchKey(query);
    return exercises.filter(
      (exercise) =>
        (selectedGroup === 'all' || exercise.muscleGroup === selectedGroup) &&
        (needle.length === 0 || searchKey(exercise.name).includes(needle))
    );
  }, [exercises, query, selectedGroup]);

  const startDisabled = activeSession != null || startingRoutineId != null;
  const routineCount = routines.length;
  const renderRoutine = useCallback<ListRenderItem<RoutineSummaryRecord>>(
    ({ item, index }) => (
      <RoutineRow
        routine={item}
        rowStyle={groupedRowStyle(index, routineCount)}
        startDisabled={startDisabled}
        starting={startingRoutineId === item.id}
        onOpen={openRoutine}
        onStart={startRoutine}
      />
    ),
    [groupedRowStyle, openRoutine, routineCount, startDisabled, startRoutine, startingRoutineId]
  );

  const exerciseCount = filteredExercises.length;
  const renderExercise = useCallback<ListRenderItem<ExerciseRecord>>(
    ({ item, index }) => (
      <View style={groupedRowStyle(index, exerciseCount)}>
        <ListRow
          title={item.name}
          subtitle={getMuscleGroupLabel(item.muscleGroup)}
          chevron
          accessibilityHint="Abre el ejercicio"
          onPress={() => openExercise(item.id)}
        />
      </View>
    ),
    [exerciseCount, groupedRowStyle, openExercise]
  );

  const clearFilters = useCallback(() => {
    setQuery('');
    setSelectedGroup('all');
  }, []);

  const header = (
    <View style={{ gap: theme.space.md, paddingBottom: theme.space.md }}>
      <Text variant="largeTitle" accessibilityRole="header">
        Entrenar
      </Text>
      {activeSession != null ? (
        <ResumeSurface
          session={activeSession}
          visible={isFocused}
          discarding={discarding}
          onResume={() => router.push(`/train/session/${activeSession.id}`)}
          onDiscard={() => void handleDiscardSession()}
        />
      ) : null}
      <SegmentedControl
        options={SEGMENTS}
        value={segment}
        onChange={(next) => router.setParams({ segment: next })}
        accessibilityLabel="Sección de Entrenar"
        testID="train-segment"
      />
      {segment === 'rutinas' && actionError != null ? (
        <Text variant="callout" tone="danger" accessibilityRole="alert">
          {actionError}
        </Text>
      ) : null}
      {segment === 'ejercicios' ? (
        <>
          <TextField
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar por nombre"
            accessibilityLabel="Buscar ejercicios"
            clearable
            autoCorrect={false}
            returnKeyType="search"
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
        </>
      ) : null}
    </View>
  );

  const listProps = {
    ListHeaderComponent: header,
    ItemSeparatorComponent: RowSeparator,
    contentContainerStyle: {
      paddingHorizontal: theme.space.gutter,
      paddingTop: theme.space.md,
      paddingBottom: theme.space.xxl
    },
    keyboardShouldPersistTaps: 'handled' as const,
    keyboardDismissMode: Platform.OS === 'ios' ? ('interactive' as const) : ('on-drag' as const)
  };

  return (
    <Screen scroll={false} padded={false} testID="train-tab-screen">
      {segment === 'rutinas' ? (
        <FlatList
          {...listProps}
          testID="routines-tab-screen"
          data={status === 'success' ? routines : []}
          keyExtractor={keyById}
          renderItem={renderRoutine}
          extraData={startingRoutineId}
          ListEmptyComponent={
            status === 'loading' ? (
              <ListSkeleton />
            ) : status === 'error' ? (
              <ErrorState
                title="No pudimos cargar Entrenar"
                description="Reintentá para consultar tus rutinas guardadas y la sesión activa de este dispositivo."
                onRetry={() => void loadData()}
              />
            ) : (
              <EmptyState
                icon="list-outline"
                title="Todavía no tenés rutinas"
                description="Creá tu primera rutina para organizar el orden de ejercicios que querés repetir."
                actionLabel="Crear rutina"
                onAction={createRoutine}
              />
            )
          }
          ListFooterComponent={
            status === 'success' && routineCount > 0 ? (
              <Button
                label="Nueva rutina"
                icon="add"
                variant="secondary"
                fullWidth
                onPress={createRoutine}
                style={{ marginTop: theme.space.lg }}
              />
            ) : null
          }
        />
      ) : (
        <FlatList
          {...listProps}
          testID="exercises-tab-screen"
          data={exercisesStatus === 'success' ? filteredExercises : []}
          keyExtractor={keyById}
          renderItem={renderExercise}
          ListEmptyComponent={
            exercisesStatus === 'loading' ? (
              <ListSkeleton />
            ) : exercisesStatus === 'error' ? (
              <ErrorState
                title="No pudimos cargar la biblioteca"
                description="Reintentá para volver a consultar tus ejercicios guardados en el dispositivo."
                onRetry={() => void loadExercises()}
              />
            ) : exercises.length === 0 ? (
              <EmptyState
                icon="barbell-outline"
                title="Tu biblioteca está vacía"
                description="Creá tu primer ejercicio para poder usarlo después en tus rutinas y sesiones."
                actionLabel="Crear ejercicio"
                onAction={createExercise}
              />
            ) : (
              <EmptyState
                icon="search-outline"
                title="Sin resultados"
                description="Probá con otro nombre o grupo muscular."
                actionLabel="Limpiar filtros"
                onAction={clearFilters}
              />
            )
          }
          ListFooterComponent={
            exercisesStatus === 'success' && exercises.length > 0 ? (
              <View style={{ gap: theme.space.xs, marginTop: theme.space.lg }}>
                <Button label="Crear ejercicio" icon="add" variant="secondary" fullWidth onPress={createExercise} />
                <Button
                  label="Abrir biblioteca"
                  variant="tertiary"
                  fullWidth
                  accessibilityHint="Abre el buscador de ejercicios"
                  onPress={() => router.push('/exercises/browser?returnTo=tab')}
                />
              </View>
            ) : null
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  skeletonRow: { justifyContent: 'center' },
  routineRow: { flexDirection: 'row', alignItems: 'center' },
  routineBody: { flex: 1, justifyContent: 'center' },
  resumeTitleRow: { flexDirection: 'row', alignItems: 'baseline', gap: 12 }
});
