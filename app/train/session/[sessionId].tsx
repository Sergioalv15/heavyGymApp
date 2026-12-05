import { useIsFocused, useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useHeaderHeight } from 'expo-router/build/react-navigation/elements';
import { useSQLiteContext } from 'expo-sqlite';
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  LayoutAnimationConfig,
  useAnimatedReaction,
  useAnimatedRef,
  useScrollOffset,
  useSharedValue
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import {
  createGymRepository,
  type ExerciseHistoryRecord,
  type WorkoutSessionRecord,
  type WorkoutSetRecord
} from '@/src/db/gymRepository';
import {
  buildGhostSets,
  collectDirtyDrafts,
  formatGhostDate,
  ghostSourceLabel,
  notifyActiveSessionChanged,
  formatFinishSummary,
  isDraftDirty,
  isHeaderInView,
  isSetCompleted,
  mergeSessionRecords,
  parseSessionTimeFields,
  parseSetDraft,
  removeSetAndReindex,
  replaceSetRecord,
  SessionExerciseSection,
  SessionExerciseSkeleton,
  summarizeSession,
  toSessionTimeFields,
  useElapsedSeconds,
  useKeyboardFocus,
  withSetValues,
  type GhostSet,
  type SessionTimeFields,
  type SetDraft
} from '@/src/features/session';
import { useTheme } from '@/src/theme';
import {
  BottomSheet,
  Button,
  EmptyState,
  ErrorState,
  Screen,
  Skeleton,
  Text,
  TextField,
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

/** The typed end is earlier than the start, so the session crosses midnight. */
const endsNextDay = (fields: SessionTimeFields): boolean => {
  const parsed = parseSessionTimeFields(fields);
  return parsed.ok && parsed.endsNextDay;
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
  const params = useLocalSearchParams<{ sessionId?: string; edit?: string; finish?: string }>();

  const sessionId = Number(params.sessionId);
  const isValidSessionId = Number.isInteger(sessionId) && sessionId > 0;

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [session, setSession] = useState<WorkoutSessionRecord | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<ReadonlySet<number>>(() => new Set());
  const [addingExerciseId, setAddingExerciseId] = useState<number | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  /** Past of each session exercise (active session only), for the informative ghost rows. */
  const [history, setHistory] = useState<Record<number, ExerciseHistoryRecord> | null>(null);
  /** Open "Fecha y hora" sheet fields; null while closed. */
  const [timeFields, setTimeFields] = useState<SessionTimeFields | null>(null);
  const [timeError, setTimeError] = useState<string | null>(null);
  const [savingTimes, setSavingTimes] = useState(false);
  /** Set once the screen is being left on purpose (saved or deleted), so the back guard lets it go. */
  const leavingRef = useRef(false);

  /** Latest session, updated synchronously with every change so stable callbacks can read it. */
  const sessionRef = useRef<WorkoutSessionRecord | null>(null);
  /** Uncommitted row text by set id (survives virtualization and optimistic reverts). */
  const draftsRef = useRef(new Map<number, SetDraft>());
  /** Optimistic set records whose write is still in flight; reapplied over reloads. */
  const pendingSetsRef = useRef(new Map<number, WorkoutSetRecord>());
  const pendingDeletesRef = useRef(new Set<number>());
  /** Database writes run one at a time (the repository uses exclusive transactions). */
  const queueRef = useRef<Promise<unknown>>(Promise.resolve());
  /** Scroll offset tracked on the UI thread (no JS onScroll events). */
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrollOffset = useScrollOffset(scrollRef);
  /** Header height; Infinity until measured so the timer ticks from the start. */
  const headerBottom = useSharedValue(Number.POSITIVE_INFINITY);
  /** False while the header (and its timer) is scrolled out of view: the timer stops re-rendering then. */
  const [headerVisible, setHeaderVisible] = useState(true);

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

  // Ghost rows: read once per active session; the past does not change while training.
  const sessionIsActive = session?.status === 'active';
  useEffect(() => {
    if (!sessionIsActive) {
      return undefined;
    }
    let cancelled = false;
    repository
      .getExerciseHistoryForSession(sessionId)
      .then((loaded) => {
        if (!cancelled) setHistory(loaded);
      })
      .catch(() => {
        // Ghosts are informative only: without them the session works as before.
      });
    return () => {
      cancelled = true;
    };
  }, [repository, sessionId, sessionIsActive]);

  /** Stable per exercise so the memoized sections only re-render when their own ghosts change. */
  const ghostsByExercise = useMemo(() => {
    const result = new Map<number, { ghosts: GhostSet[]; label: string; tag: string; firstTime: boolean }>();
    if (history == null) return result;
    for (const [id, past] of Object.entries(history)) {
      const ghosts = buildGhostSets(past);
      result.set(Number(id), {
        ghosts,
        label: ghostSourceLabel(past, ghosts),
        tag: past.lastCompletedAt == null ? '' : formatGhostDate(past.lastCompletedAt),
        firstTime: past.lastCompletedAt == null && past.best == null
      });
    }
    return result;
  }, [history]);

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
      // The ✓ only exists while the screen is editable: an active session or a finished one in edit mode.
      if (current == null || target == null) {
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
        // After the write: the notification re-reads "x de y series" from the database.
        notifyActiveSessionChanged();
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
      message: '¿Quieres finalizar la sesión? Podrás corregirla después desde el historial.',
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
      notifyActiveSessionChanged();
      const summary = summarizeSession(sessionRef.current ?? current);
      toast.show({ message: formatFinishSummary(summary), tone: 'success' });
      router.replace(`/(tabs)/history?openSessionId=${current.id}&openRequest=${Date.now()}`);
    } catch (error) {
      setFinishing(false);
      showError(toUserMessage(error, 'No pudimos guardar los cambios de la sesión.'));
    }
  }, [repository, router, serial, showError, toast]);

  /** Discards an active session or deletes a finished one, with its exercises and sets. */
  const handleDeleteSession = useCallback(async (): Promise<void> => {
    const current = sessionRef.current;
    if (current == null) {
      return;
    }
    const active = current.status === 'active';

    const confirmed = await confirmAsync(
      active
        ? {
            title: 'Descartar entrenamiento',
            message: 'Se borrará esta sesión y las series registradas. No aparecerá en el historial.',
            confirmLabel: 'Descartar',
            cancelLabel: 'Seguir entrenando',
            destructive: true
          }
        : {
            title: 'Eliminar entreno',
            message: 'Se borrará este entreno del historial con todas sus series. Esta acción no se puede deshacer.',
            confirmLabel: 'Eliminar',
            cancelLabel: 'Cancelar',
            destructive: true
          }
    );
    if (!confirmed) {
      return;
    }

    setDeleting(true);
    leavingRef.current = true;
    try {
      await serial(() =>
        active ? repository.discardActiveSession(current.id) : repository.deleteWorkoutSession(current.id)
      );
      triggerHaptic('warning');
      notifyActiveSessionChanged();
      toast.show({ message: active ? 'Entrenamiento descartado.' : 'Entreno eliminado.' });
      router.replace(active ? '/(tabs)/train' : '/(tabs)/history');
    } catch (error) {
      leavingRef.current = false;
      setDeleting(false);
      showError(toUserMessage(error, 'No pudimos eliminar el entreno.'));
    }
  }, [repository, router, serial, showError, toast]);

  const handleRemoveExercise = useCallback(
    async (sessionExerciseId: number): Promise<void> => {
      const exercise = sessionRef.current?.exercises.find((item) => item.id === sessionExerciseId);
      if (exercise == null) {
        return;
      }
      const confirmed = await confirmAsync({
        title: 'Quitar ejercicio',
        message: `Se quitará ${exercise.exerciseNameSnapshot} y sus series de este entreno.`,
        confirmLabel: 'Quitar',
        cancelLabel: 'Cancelar',
        destructive: true
      });
      if (!confirmed) {
        return;
      }

      try {
        await serial(() => repository.removeSessionExercise(sessionExerciseId));
        triggerHaptic('warning');
        applySession((s) =>
          s == null ? s : { ...s, exercises: s.exercises.filter((item) => item.id !== sessionExerciseId) }
        );
        for (const set of exercise.sets) draftsRef.current.delete(set.id);
      } catch (error) {
        showError(toUserMessage(error, 'No pudimos quitar el ejercicio.'));
        void refreshSilently();
      }
    },
    [applySession, refreshSilently, repository, serial, showError]
  );

  const openTimesSheet = useCallback(() => {
    const current = sessionRef.current;
    if (current?.completedAt == null) {
      return;
    }
    setTimeError(null);
    setTimeFields(toSessionTimeFields(current.startedAt, current.completedAt));
  }, []);

  const handleSaveTimes = useCallback(async (): Promise<void> => {
    const current = sessionRef.current;
    if (current == null || timeFields == null) {
      return;
    }
    const parsed = parseSessionTimeFields(timeFields);
    if (!parsed.ok) {
      triggerHaptic('warning');
      setTimeError(parsed.message);
      return;
    }

    setSavingTimes(true);
    try {
      await serial(() =>
        repository.updateSessionTimes({
          sessionId: current.id,
          startedAt: parsed.startedAt,
          completedAt: parsed.completedAt
        })
      );
      triggerHaptic('success');
      setTimeFields(null);
      await refreshSilently();
    } catch (error) {
      setTimeError(toUserMessage(error, 'No pudimos guardar la fecha y hora.'));
    } finally {
      setSavingTimes(false);
    }
  }, [refreshSilently, repository, serial, timeFields]);

  /** Edit mode: saves the rows typed but not confirmed with ✓. False (and an error toast) when one is invalid. */
  const saveDirtyDrafts = useCallback(async (): Promise<boolean> => {
    const current = sessionRef.current;
    if (current == null) {
      return true;
    }
    const collected = collectDirtyDrafts(current, draftsRef.current);
    if (!collected.ok) {
      triggerHaptic('warning');
      showError(collected.message);
      return false;
    }
    try {
      for (const update of collected.updates) {
        await serial(() => repository.updateSet({ setId: update.setId, ...update.values }));
        draftsRef.current.delete(update.setId);
      }
      // Also waits for any ✓ still in flight; one that failed puts its draft back, so check again.
      await serial(async () => undefined);
      const afterQueue = sessionRef.current;
      if (afterQueue == null) return true;
      const recheck = collectDirtyDrafts(afterQueue, draftsRef.current);
      return recheck.ok && recheck.updates.length === 0;
    } catch (error) {
      showError(toUserMessage(error, 'No pudimos guardar los cambios de la sesión.'));
      void refreshSilently();
      return false;
    }
  }, [refreshSilently, repository, serial, showError]);

  const savingEditsRef = useRef(false);
  const handleFinishEditing = useCallback(async (): Promise<void> => {
    // A second tap while saving would run a second back() and leave the history too.
    if (savingEditsRef.current || leavingRef.current) {
      return;
    }
    savingEditsRef.current = true;
    const saved = await saveDirtyDrafts();
    savingEditsRef.current = false;
    if (!saved) {
      return;
    }
    leavingRef.current = true;
    // Back to the history (its focus reload picks up changed dates); a deep link would open the old day.
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/history');
  }, [router, saveDirtyDrafts]);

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
  const onRemoveExercise = useCallback(
    (exerciseId: number) => void handleRemoveExercise(exerciseId),
    [handleRemoveExercise]
  );

  const scrollBy = useCallback(
    (dy: number) => {
      scrollRef.current?.scrollTo({ y: scrollOffset.get() + dy, animated: !reducedMotion });
    },
    [reducedMotion, scrollOffset, scrollRef]
  );
  const { keyboardVisible, ensureFocusedVisible } = useKeyboardFocus(scrollBy);

  // Runs on the UI thread per scroll event; crosses to JS only when the header enters or leaves the viewport.
  useAnimatedReaction(
    () => isHeaderInView(scrollOffset.get(), headerBottom.get()),
    (visible, previous) => {
      if (visible !== previous) scheduleOnRN(setHeaderVisible, visible);
    }
  );
  const handleHeaderLayout = useCallback(
    (event: LayoutChangeEvent) => {
      headerBottom.set(event.nativeEvent.layout.height);
    },
    [headerBottom]
  );

  /** A finished session opened from the history with "Editar". */
  const editing = session != null && session.status === 'completed' && params.edit === '1';

  // Edit mode: leaving with back (button or gesture) saves unconfirmed rows first, like "Listo".
  useEffect(() => {
    if (!editing) {
      return undefined;
    }
    return navigation.addListener('beforeRemove', (event) => {
      const current = sessionRef.current;
      if (leavingRef.current || current == null) {
        return;
      }
      const collected = collectDirtyDrafts(current, draftsRef.current);
      if (collected.ok && collected.updates.length === 0) {
        return;
      }
      event.preventDefault();
      void saveDirtyDrafts().then((saved) => {
        if (!saved) return;
        leavingRef.current = true;
        navigation.dispatch(event.data.action);
      });
    });
  }, [editing, navigation, saveDirtyDrafts]);
  const readOnly = session == null || finishing || deleting || (session.status !== 'active' && !editing);

  const summary = useMemo(() => (session == null ? null : summarizeSession(session)), [session]);

  // The notification shows "x de y series": refresh it when the active session's progress changes.
  const completedSets = summary?.completedSets;
  const totalSets = summary?.totalSets;
  useEffect(() => {
    if (sessionIsActive) notifyActiveSessionChanged();
  }, [completedSets, totalSets, sessionIsActive]);

  // "Finalizar" in the notification opens heavy://train/session/<id>?finish=1: ask here, with the usual dialog.
  useEffect(() => {
    // session.id === sessionId: right after a link to another session, the old one is still loaded for a render.
    if (params.finish !== '1' || status !== 'success' || !sessionIsActive || session?.id !== sessionId) {
      return;
    }
    router.setParams({ finish: undefined });
    void handleFinishSession();
  }, [handleFinishSession, params.finish, router, session?.id, sessionId, sessionIsActive, status]);
  const showFinishBar = session != null && session.status === 'active' && !keyboardVisible;
  const showEditBar = editing && !keyboardVisible;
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
      {/*
        A plain ScrollView, not a FlatList: a session holds a handful of exercises, so every section mounts once and
        stays mounted (no windowing bookkeeping on each scroll event, no cells mounting mid-scroll). Rows mounted with
        the list skip their entering fade; only later add/remove/expand animates.
      */}
      <LayoutAnimationConfig skipEntering>
        <Animated.ScrollView
          ref={scrollRef}
          contentContainerStyle={{
            paddingBottom: showFinishBar || showEditBar ? theme.space.md : insets.bottom + theme.space.xxl
          }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        >
          <SessionHeader
            routineName={session.routineNameSnapshot}
            status={session.status}
            startedAt={session.startedAt}
            completedAt={session.completedAt}
            timerVisible={headerVisible}
            onLayout={handleHeaderLayout}
            onEditTimes={editing ? openTimesSheet : undefined}
          />
          {session.exercises.length === 0 ? (
            <EmptyState
              icon="barbell-outline"
              title="Esta sesión no tiene ejercicios"
              description={
                session.status === 'active'
                  ? 'No hay series para registrar. Podés finalizarla cuando quieras.'
                  : 'No se registraron ejercicios en esta sesión.'
              }
            />
          ) : (
            session.exercises.map((exercise) => (
              <SessionExerciseSection
                key={exercise.id}
                exercise={exercise}
                readOnly={readOnly}
                collapsed={collapsed.has(exercise.id)}
                adding={addingExerciseId === exercise.id}
                onToggle={handleToggle}
                onAddSet={onAddSet}
                getDraft={getDraft}
                onDraftChange={handleDraftChange}
                onComplete={onComplete}
                onDelete={onDelete}
                onFieldFocus={ensureFocusedVisible}
                onRemove={editing ? onRemoveExercise : undefined}
                ghosts={sessionIsActive ? ghostsByExercise.get(exercise.id)?.ghosts : undefined}
                ghostLabel={ghostsByExercise.get(exercise.id)?.label}
                ghostTag={ghostsByExercise.get(exercise.id)?.tag}
                firstTime={sessionIsActive ? ghostsByExercise.get(exercise.id)?.firstTime : undefined}
              />
            ))
          )}
        </Animated.ScrollView>
      </LayoutAnimationConfig>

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
          <Button
            label="Descartar"
            variant="tertiary"
            haptic={null}
            disabled={finishing || deleting}
            accessibilityHint="Borra esta sesión sin guardarla en el historial"
            testID="discard-session"
            onPress={() => {
              void handleDeleteSession();
            }}
          />
        </View>
      ) : null}

      {showEditBar ? (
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
          <Button
            label="Eliminar entreno"
            variant="destructive"
            haptic={null}
            loading={deleting}
            disabled={deleting}
            testID="delete-session"
            onPress={() => {
              void handleDeleteSession();
            }}
          />
          <Button
            label="Listo"
            disabled={deleting}
            testID="finish-editing"
            onPress={() => {
              void handleFinishEditing();
            }}
            style={styles.fill}
          />
        </View>
      ) : null}

      <BottomSheet
        visible={timeFields != null}
        onClose={() => setTimeFields(null)}
        title="Fecha y hora"
        testID="session-times-sheet"
      >
        {timeFields == null ? null : (
          <View style={{ gap: theme.space.md }}>
            <TextField
              label="Fecha (DD/MM/AAAA)"
              value={timeFields.date}
              keyboardType="numbers-and-punctuation"
              onChangeText={(date) => setTimeFields({ ...timeFields, date })}
              testID="session-times-date"
            />
            <View style={[styles.finishBar, { gap: theme.space.md, borderTopWidth: 0 }]}>
              <TextField
                label="Inicio (HH:MM)"
                value={timeFields.start}
                keyboardType="numbers-and-punctuation"
                onChangeText={(start) => setTimeFields({ ...timeFields, start })}
                containerStyle={styles.fill}
                testID="session-times-start"
              />
              <TextField
                label="Fin (HH:MM)"
                value={timeFields.end}
                keyboardType="numbers-and-punctuation"
                onChangeText={(end) => setTimeFields({ ...timeFields, end })}
                containerStyle={styles.fill}
                testID="session-times-end"
              />
            </View>
            {timeError == null && endsNextDay(timeFields) ? (
              <Text variant="footnote" tone="secondary" testID="session-times-next-day">
                Termina el día siguiente.
              </Text>
            ) : null}
            {timeError != null ? (
              <Text variant="footnote" tone="danger" accessibilityLiveRegion="polite">
                {timeError}
              </Text>
            ) : null}
            <Button
              label="Guardar"
              loading={savingTimes}
              disabled={savingTimes}
              testID="session-times-save"
              onPress={() => {
                void handleSaveTimes();
              }}
            />
          </View>
        )}
      </BottomSheet>
    </Screen>
  );
}

type SessionHeaderProps = {
  routineName: string | null;
  status: WorkoutSessionRecord['status'];
  startedAt: string;
  completedAt: string | null;
  /** The header is on screen; the live timer only ticks then. */
  timerVisible: boolean;
  onLayout: (event: LayoutChangeEvent) => void;
  /** Edit mode only: opens the "Fecha y hora" sheet. */
  onEditTimes?: (() => void) | undefined;
};

/**
 * Routine name, live (or final) duration and the session facts. Primitive props keep it from re-rendering when a
 * set changes. Only <ElapsedTimer> ticks.
 */
const SessionHeader = memo(function SessionHeader({
  routineName,
  status,
  startedAt,
  completedAt,
  timerVisible,
  onLayout,
  onEditTimes
}: SessionHeaderProps): React.JSX.Element {
  const { theme } = useTheme();
  const active = status === 'active';

  return (
    <View
      onLayout={onLayout}
      style={{
        paddingHorizontal: theme.space.gutter,
        paddingTop: theme.space.md,
        paddingBottom: theme.space.lg,
        gap: theme.space.xxs
      }}
    >
      <Text variant="title1" accessibilityRole="header">
        {routineName ?? 'Sesión sin rutina'}
      </Text>
      <View style={[styles.metaRow, { gap: theme.space.xs }]}>
        {active ? (
          <ElapsedTimer startedAt={startedAt} visible={timerVisible} />
        ) : (
          <Text variant="title2" tabular tone="secondary">
            {formatElapsed(completedAt != null ? elapsedSecondsSince(startedAt, new Date(completedAt).getTime()) : 0)}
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
        Inicio: {formatDateTime(startedAt)}
        {completedAt != null ? ` · Fin: ${formatDateTime(completedAt)}` : ''}
      </Text>
      {onEditTimes != null ? (
        <Button
          label="Cambiar fecha y hora"
          icon="calendar-outline"
          variant="secondary"
          size="sm"
          testID="edit-session-times"
          onPress={onEditTimes}
          style={{ alignSelf: 'flex-start', marginTop: theme.space.xs }}
        />
      ) : null}
    </View>
  );
});

/**
 * The only component that re-renders every second; pauses while scrolled out of view, when the screen loses focus
 * or the app backgrounds, and catches up immediately when shown again.
 */
const ElapsedTimer = memo(function ElapsedTimer({
  startedAt,
  visible
}: {
  startedAt: string;
  visible: boolean;
}): React.JSX.Element {
  const focused = useIsFocused();
  const elapsed = formatElapsed(useElapsedSeconds(startedAt, focused && visible));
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
