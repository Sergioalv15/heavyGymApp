import { useIsFocused, useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useHeaderHeight } from 'expo-router/build/react-navigation/elements';
import { useSQLiteContext } from 'expo-sqlite';
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  View,
  type FlatList,
  type ListRenderItem,
  type NativeScrollEvent,
  type NativeSyntheticEvent
} from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  createGymRepository,
  type SessionExerciseRecord,
  type WorkoutSessionRecord,
  type WorkoutSetRecord
} from '@/src/db/gymRepository';
import {
  formatFinishSummary,
  isDraftDirty,
  isSetCompleted,
  mergeSessionRecords,
  parseSetDraft,
  removeSetAndReindex,
  replaceSetRecord,
  SessionExerciseSection,
  SessionExerciseSkeleton,
  summarizeSession,
  useElapsedSeconds,
  useKeyboardFocus,
  withSetValues,
  type SetDraft
} from '@/src/features/session';
import { useTheme } from '@/src/theme';
import {
  Button,
  easing,
  EmptyState,
  ErrorState,
  Screen,
  Skeleton,
  Text,
  triggerHaptic,
  useReducedMotion,
  useToast
} from '@/src/ui';
import { confirmAsync } from '@/src/utils/confirm';
import { elapsedSecondsSince, formatDateTime, formatElapsed } from '@/src/utils/date';
import { toUserMessage } from '@/src/utils/userError';

/** Toasts sit above the finish bar. */
const TOAST_OFFSET = 80;

const findSet = (session: WorkoutSessionRecord | null, setId: number): WorkoutSetRecord | null => {
  if (session == null) return null;
  for (const exercise of session.exercises) {
    const found = exercise.sets.find((set) => set.id === setId);
    if (found != null) return found;
  }
  return null;
};

/** A fresh ISO stamp guaranteed to differ from `createdAt`, so the optimistic record reads as completed. */
const optimisticStamp = (createdAt: string): string => {
  const now = new Date().toISOString();
  return now === createdAt ? new Date(Date.now() + 1).toISOString() : now;
};

export default function SessionDetailScreen(): React.JSX.Element {
  const db = useSQLiteContext();
  const repository = useMemo(() => createGymRepository(db), [db]);
  const router = useRouter();
  const navigation = useNavigation();
  const toast = useToast();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const reducedMotion = useReducedMotion();
  const params = useLocalSearchParams<{ sessionId?: string }>();

  const sessionId = Number(params.sessionId);
  const isValidSessionId = Number.isInteger(sessionId) && sessionId > 0;

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [session, setSession] = useState<WorkoutSessionRecord | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<ReadonlySet<number>>(() => new Set());
  const [addingExerciseId, setAddingExerciseId] = useState<number | null>(null);
  const [finishing, setFinishing] = useState(false);

  /** Latest session, updated synchronously with every change so stable callbacks can read it. */
  const sessionRef = useRef<WorkoutSessionRecord | null>(null);
  /** Uncommitted row text by set id (survives virtualization and optimistic reverts). */
  const draftsRef = useRef(new Map<number, SetDraft>());
  /** Optimistic set records whose write is still in flight; reapplied over reloads. */
  const pendingSetsRef = useRef(new Map<number, WorkoutSetRecord>());
  const pendingDeletesRef = useRef(new Set<number>());
  /** Database writes run one at a time (the repository uses exclusive transactions). */
  const queueRef = useRef<Promise<unknown>>(Promise.resolve());
  const listRef = useRef<FlatList<SessionExerciseRecord>>(null);
  const scrollOffsetRef = useRef(0);

  const applySession = useCallback((update: (current: WorkoutSessionRecord | null) => WorkoutSessionRecord | null) => {
    const next = update(sessionRef.current);
    sessionRef.current = next;
    setSession(next);
  }, []);

  const serial = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const run = queueRef.current.then(task, task);
    queueRef.current = run.catch(() => undefined);
    return run;
  }, []);

  /** Merge a fresh read into the screen, keeping in-flight optimistic changes on top. */
  const applyLoaded = useCallback(
    (loaded: WorkoutSessionRecord) => {
      applySession((current) => {
        let next = mergeSessionRecords(current, loaded);
        for (const record of pendingSetsRef.current.values()) next = replaceSetRecord(next, record);
        for (const setId of pendingDeletesRef.current) next = removeSetAndReindex(next, setId);
        return next;
      });
    },
    [applySession]
  );

  const loadSession = useCallback(async () => {
    if (!isValidSessionId) {
      setStatus('error');
      setErrorMessage('El identificador de sesión no es válido.');
      return;
    }

    try {
      setStatus('loading');
      const loaded = await repository.getWorkoutSessionById(sessionId);
      if (loaded == null) {
        setStatus('error');
        setErrorMessage('No encontramos la sesión solicitada.');
        return;
      }

      applyLoaded(loaded);
      setStatus('success');
      setErrorMessage(null);
    } catch (error) {
      setStatus('error');
      setErrorMessage(toUserMessage(error, 'No pudimos cargar la sesión. Reintentá nuevamente.'));
    }
  }, [applyLoaded, isValidSessionId, repository, sessionId]);

  /** Background reload after a structural change; failures keep the current screen. */
  const refreshSilently = useCallback(async () => {
    try {
      const loaded = await repository.getWorkoutSessionById(sessionId);
      if (loaded != null) applyLoaded(loaded);
    } catch {
      // The visible state stays; the next action or visit reloads.
    }
  }, [applyLoaded, repository, sessionId]);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  const routineTitle = session?.routineNameSnapshot ?? 'Sesión';

  useLayoutEffect(() => {
    navigation.setOptions({ title: routineTitle });
  }, [navigation, routineTitle]);

  const showError = useCallback(
    (message: string) => {
      toast.show({ message, tone: 'danger', bottomOffset: TOAST_OFFSET });
    },
    [toast]
  );

  const getDraft = useCallback((setId: number) => draftsRef.current.get(setId), []);
  const handleDraftChange = useCallback((setId: number, draft: SetDraft) => {
    draftsRef.current.set(setId, draft);
  }, []);

  /** ✓: validate, show the set as completed at once, persist with updateSet, revert on failure. */
  const handleCompleteSet = useCallback(
    async (setId: number, draft: SetDraft): Promise<void> => {
      const current = sessionRef.current;
      const target = findSet(current, setId);
      if (current == null || current.status !== 'active' || target == null) {
        return;
      }

      const parsed = parseSetDraft(draft);
      if (!parsed.ok) {
        triggerHaptic('warning');
        showError(parsed.message);
        return;
      }
      if (isSetCompleted(target) && !isDraftDirty(draft, target)) {
        return;
      }

      const optimistic: WorkoutSetRecord = {
        ...target,
        ...parsed.values,
        updatedAt: optimisticStamp(target.createdAt)
      };
      draftsRef.current.delete(setId);
      pendingSetsRef.current.set(setId, optimistic);
      applySession((s) => (s == null ? s : withSetValues(s, setId, parsed.values, optimistic.updatedAt)));
      triggerHaptic('success');
      AccessibilityInfo.announceForAccessibility('Cambios guardados correctamente.');

      try {
        await serial(() => repository.updateSet({ setId, ...parsed.values }));
        if (pendingSetsRef.current.get(setId) === optimistic) pendingSetsRef.current.delete(setId);
      } catch (error) {
        if (pendingSetsRef.current.get(setId) === optimistic) pendingSetsRef.current.delete(setId);
        draftsRef.current.set(setId, draft);
        applySession((s) =>
          s == null || findSet(s, setId)?.updatedAt !== optimistic.updatedAt ? s : replaceSetRecord(s, target)
        );
        showError(toUserMessage(error, 'No pudimos guardar los cambios de la sesión.'));
      }
    },
    [applySession, repository, serial, showError]
  );

  const handleDeleteSet = useCallback(
    async (setId: number): Promise<void> => {
      const confirmed = await confirmAsync({
        title: 'Eliminar serie',
        message: '¿Seguro que querés eliminar esta serie? Esta acción no se puede deshacer.',
        confirmLabel: 'Eliminar',
        cancelLabel: 'Cancelar',
        destructive: true
      });
      if (!confirmed) {
        return;
      }
      const snapshot = sessionRef.current?.exercises.find((exercise) => exercise.sets.some((set) => set.id === setId));
      if (snapshot == null) {
        return;
      }

      triggerHaptic('warning');
      pendingDeletesRef.current.add(setId);
      applySession((s) => (s == null ? s : removeSetAndReindex(s, setId)));

      try {
        await serial(() => repository.deleteSet(setId));
        pendingDeletesRef.current.delete(setId);
        draftsRef.current.delete(setId);
      } catch (error) {
        pendingDeletesRef.current.delete(setId);
        applySession((s) =>
          s == null
            ? s
            : { ...s, exercises: s.exercises.map((exercise) => (exercise.id === snapshot.id ? snapshot : exercise)) }
        );
        showError(toUserMessage(error, 'No pudimos guardar los cambios de la sesión.'));
        void refreshSilently();
      }
    },
    [applySession, refreshSilently, repository, serial, showError]
  );

  const handleAddSet = useCallback(
    async (sessionExerciseId: number): Promise<void> => {
      setAddingExerciseId(sessionExerciseId);
      try {
        // The repository prefills the new set from the exercise's last set.
        await serial(() => repository.addSetToSessionExercise({ sessionExerciseId }));
        await refreshSilently();
      } catch (error) {
        showError(toUserMessage(error, 'No pudimos guardar los cambios de la sesión.'));
      } finally {
        setAddingExerciseId(null);
      }
    },
    [refreshSilently, repository, serial, showError]
  );

  const handleFinishSession = useCallback(async (): Promise<void> => {
    const current = sessionRef.current;
    if (current == null) {
      return;
    }

    const confirmed = await confirmAsync({
      title: 'Finalizar entrenamiento',
      message: '¿Querés finalizar la sesión? Después de finalizarla no vas a poder editar las series.',
      confirmLabel: 'Finalizar',
      cancelLabel: 'Seguir entrenando'
    });
    if (!confirmed) {
      return;
    }

    setFinishing(true);
    try {
      // Queued behind any in-flight set write.
      await serial(() => repository.finishWorkoutSession(current.id));
      triggerHaptic('success');
      const summary = summarizeSession(sessionRef.current ?? current);
      toast.show({ message: formatFinishSummary(summary), tone: 'success' });
      router.replace(`/(tabs)/history?openSessionId=${current.id}&openRequest=${Date.now()}`);
    } catch (error) {
      setFinishing(false);
      showError(toUserMessage(error, 'No pudimos guardar los cambios de la sesión.'));
    }
  }, [repository, router, serial, showError, toast]);

  const handleToggle = useCallback((exerciseId: number) => {
    setCollapsed((previous) => {
      const next = new Set(previous);
      if (next.has(exerciseId)) next.delete(exerciseId);
      else next.add(exerciseId);
      return next;
    });
  }, []);

  const onComplete = useCallback(
    (setId: number, draft: SetDraft) => void handleCompleteSet(setId, draft),
    [handleCompleteSet]
  );
  const onDelete = useCallback((setId: number) => void handleDeleteSet(setId), [handleDeleteSet]);
  const onAddSet = useCallback((exerciseId: number) => void handleAddSet(exerciseId), [handleAddSet]);

  const scrollBy = useCallback(
    (dy: number) => {
      listRef.current?.scrollToOffset({ offset: scrollOffsetRef.current + dy, animated: !reducedMotion });
    },
    [reducedMotion]
  );
  const { keyboardVisible, ensureFocusedVisible } = useKeyboardFocus(scrollBy);
  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollOffsetRef.current = event.nativeEvent.contentOffset.y;
  }, []);

  const readOnly = session == null || session.status !== 'active' || finishing;

  const renderItem: ListRenderItem<SessionExerciseRecord> = useCallback(
    ({ item }) => (
      <SessionExerciseSection
        exercise={item}
        readOnly={readOnly}
        collapsed={collapsed.has(item.id)}
        adding={addingExerciseId === item.id}
        onToggle={handleToggle}
        onAddSet={onAddSet}
        getDraft={getDraft}
        onDraftChange={handleDraftChange}
        onComplete={onComplete}
        onDelete={onDelete}
        onFieldFocus={ensureFocusedVisible}
      />
    ),
    [
      addingExerciseId,
      collapsed,
      ensureFocusedVisible,
      getDraft,
      handleDraftChange,
      handleToggle,
      onAddSet,
      onComplete,
      onDelete,
      readOnly
    ]
  );

  const summary = useMemo(() => (session == null ? null : summarizeSession(session)), [session]);
  const showFinishBar = session != null && session.status === 'active' && !keyboardVisible;
  const keyboardOffset = Platform.OS === 'ios' ? headerHeight : 0;

  if (status === 'error') {
    return (
      <Screen testID="session-detail-screen">
        <ErrorState
          title="No pudimos abrir esta sesión"
          description={errorMessage ?? 'Volvé a Entrenar e intentá reanudar la sesión desde allí.'}
          onRetry={isValidSessionId ? () => void loadSession() : undefined}
        />
        <Button
          label="Volver a Entrenar"
          variant="tertiary"
          onPress={() => {
            router.replace('/(tabs)/train');
          }}
        />
      </Screen>
    );
  }

  if (session == null) {
    return (
      <Screen testID="session-detail-screen" scroll={false} padded={false}>
        <View accessible accessibilityLabel="Cargando sesión activa..." style={styles.fill}>
          <SessionHeaderSkeleton />
          <SessionExerciseSkeleton />
          <SessionExerciseSkeleton />
        </View>
      </Screen>
    );
  }

  return (
    <Screen testID="session-detail-screen" scroll={false} padded={false} keyboardVerticalOffset={keyboardOffset}>
      <Animated.FlatList
        ref={listRef}
        data={session.exercises}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        extraData={renderItem}
        {...(reducedMotion ? {} : { itemLayoutAnimation: LinearTransition.duration(200).easing(easing.standard) })}
        ListHeaderComponent={<SessionHeader session={session} />}
        ListEmptyComponent={
          <EmptyState
            icon="barbell-outline"
            title="Esta sesión no tiene ejercicios"
            description={
              session.status === 'active'
                ? 'No hay series para registrar. Podés finalizarla cuando quieras.'
                : 'No se registraron ejercicios en esta sesión.'
            }
          />
        }
        contentContainerStyle={{ paddingBottom: showFinishBar ? theme.space.md : insets.bottom + theme.space.xxl }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        onScroll={handleScroll}
        scrollEventThrottle={32}
        initialNumToRender={4}
        windowSize={7}
        removeClippedSubviews={false}
      />

      {showFinishBar ? (
        <View
          style={[
            styles.finishBar,
            {
              gap: theme.space.md,
              paddingHorizontal: theme.space.gutter,
              paddingTop: theme.space.xs,
              paddingBottom: insets.bottom + theme.space.xs,
              backgroundColor: theme.colors.background,
              borderTopColor: theme.colors.separator
            }
          ]}
        >
          <View
            accessible
            accessibilityLabel={`${summary?.completedSets ?? 0} de ${summary?.totalSets ?? 0} series completadas`}
          >
            <Text variant="caption" tone="secondary">
              Series
            </Text>
            <Text variant="headline" tabular>
              {summary?.completedSets ?? 0}/{summary?.totalSets ?? 0}
            </Text>
          </View>
          <Button
            label={finishing ? 'Finalizando sesión...' : 'Finalizar entrenamiento'}
            haptic={null}
            loading={finishing}
            disabled={finishing}
            onPress={() => {
              void handleFinishSession();
            }}
            style={styles.fill}
          />
        </View>
      ) : null}
    </Screen>
  );
}

/** Routine name, live (or final) duration and the session facts. Only <ElapsedTimer> ticks. */
const SessionHeader = memo(function SessionHeader({ session }: { session: WorkoutSessionRecord }): React.JSX.Element {
  const { theme } = useTheme();
  const active = session.status === 'active';

  return (
    <View
      style={{
        paddingHorizontal: theme.space.gutter,
        paddingTop: theme.space.md,
        paddingBottom: theme.space.lg,
        gap: theme.space.xxs
      }}
    >
      <Text variant="title1" accessibilityRole="header">
        {session.routineNameSnapshot ?? 'Sesión sin rutina'}
      </Text>
      <View style={[styles.metaRow, { gap: theme.space.xs }]}>
        {active ? (
          <ElapsedTimer startedAt={session.startedAt} />
        ) : (
          <Text variant="title2" tabular tone="secondary">
            {formatElapsed(
              session.completedAt != null
                ? elapsedSecondsSince(session.startedAt, new Date(session.completedAt).getTime())
                : 0
            )}
          </Text>
        )}
        <View
          style={[styles.statusDot, { backgroundColor: active ? theme.colors.accent : theme.colors.textTertiary }]}
        />
        <Text variant="subhead" tone="secondary">
          {active ? 'Activa' : 'Completada'}
        </Text>
      </View>
      <Text variant="footnote" tone="secondary" tabular>
        Inicio: {formatDateTime(session.startedAt)}
        {session.completedAt != null ? ` · Fin: ${formatDateTime(session.completedAt)}` : ''}
      </Text>
    </View>
  );
});

/** The only component that re-renders every second; pauses when the screen loses focus or the app backgrounds. */
const ElapsedTimer = memo(function ElapsedTimer({ startedAt }: { startedAt: string }): React.JSX.Element {
  const focused = useIsFocused();
  const elapsed = formatElapsed(useElapsedSeconds(startedAt, focused));
  return (
    <Text variant="title2" tabular tone="accent" accessibilityLabel={`Tiempo transcurrido ${elapsed}`}>
      {elapsed}
    </Text>
  );
});

/** Same geometry as SessionHeader. */
const SessionHeaderSkeleton = (): React.JSX.Element => {
  const { theme } = useTheme();
  return (
    <View
      style={{
        paddingHorizontal: theme.space.gutter,
        paddingTop: theme.space.md,
        paddingBottom: theme.space.lg,
        gap: theme.space.xxs
      }}
    >
      <Skeleton width="60%" height={30} />
      <Skeleton width={140} height={26} />
      <Skeleton width="45%" height={18} />
    </View>
  );
};

const styles = StyleSheet.create({
  fill: { flex: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center' },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  finishBar: { flexDirection: 'row', alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth }
});
