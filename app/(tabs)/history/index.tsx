import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  SectionList,
  StyleSheet,
  useWindowDimensions,
  View,
  type SectionListRenderItem
} from 'react-native';

import {
  createGymRepository,
  type CompletedSessionSummaryRecord,
  type WorkoutSessionRecord
} from '@/src/db/gymRepository';
import { GroupedListSkeleton, GroupedRowSeparator, useGroupedRowStyle } from '@/src/features/exercises';
import {
  buildFortnightCells,
  fortnightStartFor,
  formatFortnightTitle,
  formatSessionCount,
  formatSessionRowDate,
  formatSetLine,
  groupSessionsByDay,
  groupSessionsByMonth,
  isInFortnight,
  resolveFortnightStart,
  shiftFortnight,
  todayDateKey,
  type FortnightCell,
  type MonthSection
} from '@/src/features/history';
import { formatVolumeKg, summarizeSession } from '@/src/features/session';
import { useTheme } from '@/src/theme';
import {
  BottomSheet,
  Button,
  Divider,
  EmptyState,
  ErrorState,
  IconButton,
  ListRow,
  Screen,
  Skeleton,
  Surface,
  Text,
  triggerHaptic,
  useToast
} from '@/src/ui';
import { confirmAsync } from '@/src/utils/confirm';
import { dateKeyToDate, formatDateLabel, formatDurationMinutes, formatTime, toLocalDateKey } from '@/src/utils/date';
import { getSpainNationalHoliday } from '@/src/utils/spainHolidays';
import { toUserMessage } from '@/src/utils/userError';

type DayLoadState = {
  status: 'loading' | 'success' | 'error';
  details: WorkoutSessionRecord[];
  errorMessage: string | null;
};

const WEEKDAY_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const MAX_DOTS = 3;

type DayCellProps = {
  cell: FortnightCell;
  selected: boolean;
  onPress: (dateKey: string) => void;
};

/** One day: number in a circle (accent fill when selected, accent text for today) plus up to three session dots. */
const DayCell = memo(function DayCell({ cell, selected, onPress }: DayCellProps): React.JSX.Element {
  const { theme } = useTheme();
  const c = theme.colors;
  const numberColor = selected ? c.onAccent : cell.isToday ? c.accent : cell.holiday != null ? c.textSecondary : c.text;
  const label = [
    formatDateLabel(cell.dateKey),
    cell.isToday ? 'hoy' : null,
    cell.sessionCount > 0 ? formatSessionCount(cell.sessionCount) : 'sin entrenamientos',
    cell.holiday
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={() => onPress(cell.dateKey)}
      style={({ pressed }) => [styles.dayCell, { minHeight: theme.size.rowMin, opacity: pressed ? 0.6 : 1 }]}
    >
      <View
        style={[
          styles.dayNumber,
          {
            backgroundColor: selected ? c.accent : cell.isToday ? c.accentSubtle : 'transparent'
          }
        ]}
      >
        <Text variant={cell.isToday || selected ? 'headline' : 'body'} color={numberColor} tabular>
          {cell.dayNumber}
        </Text>
      </View>
      <View style={styles.dots}>
        {Array.from({ length: Math.min(cell.sessionCount, MAX_DOTS) }, (_, index) => (
          <View key={index} style={[styles.dot, { backgroundColor: c.accent }]} />
        ))}
      </View>
    </Pressable>
  );
});

type CalendarProps = {
  start: Date;
  cells: FortnightCell[];
  selectedDateKey: string | null;
  showsToday: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onToday: () => void;
  onSelectDay: (dateKey: string) => void;
};

const Calendar = ({
  start,
  cells,
  selectedDateKey,
  showsToday,
  onPrevious,
  onNext,
  onToday,
  onSelectDay
}: CalendarProps): React.JSX.Element => {
  const { theme } = useTheme();
  const holidays = cells.filter((cell) => cell.holiday != null);
  const weeks = [cells.slice(0, 7), cells.slice(7, 14)];

  return (
    <Surface shape="large" padded={false} style={{ paddingVertical: theme.space.xs }} testID="history-calendar">
      <View style={[styles.calendarHeader, { paddingHorizontal: theme.space.xxs }]}>
        <IconButton icon="chevron-back" size={20} accessibilityLabel="Quincena anterior" onPress={onPrevious} />
        <View style={styles.calendarTitle}>
          <Text variant="headline" tabular align="center" accessibilityRole="header">
            {formatFortnightTitle(start)}
          </Text>
        </View>
        {showsToday ? null : (
          <Button label="Hoy" variant="tertiary" size="sm" accessibilityLabel="Ir a hoy" onPress={onToday} />
        )}
        <IconButton icon="chevron-forward" size={20} accessibilityLabel="Quincena siguiente" onPress={onNext} />
      </View>
      <View style={[styles.weekRow, { paddingHorizontal: theme.space.xs, marginTop: theme.space.xxs }]}>
        {WEEKDAY_LABELS.map((label) => (
          <Text key={label} variant="caption" tone="tertiary" align="center" style={styles.weekday}>
            {label}
          </Text>
        ))}
      </View>
      {weeks.map((week, index) => (
        <View key={index} style={[styles.weekRow, { paddingHorizontal: theme.space.xs }]}>
          {week.map((cell) => (
            <DayCell key={cell.dateKey} cell={cell} selected={cell.dateKey === selectedDateKey} onPress={onSelectDay} />
          ))}
        </View>
      ))}
      {holidays.length > 0 ? (
        <Text
          variant="footnote"
          tone="secondary"
          style={{ paddingHorizontal: theme.space.md, paddingTop: theme.space.xs }}
        >
          Festivos: {holidays.map((cell) => `${cell.dayNumber} · ${cell.holiday}`).join(' — ')}
        </Text>
      ) : null}
    </Surface>
  );
};

const DayDetailSkeleton = (): React.JSX.Element => {
  const { theme } = useTheme();
  return (
    <View accessible accessibilityLabel="Cargando detalle del día..." style={{ gap: theme.space.sm }}>
      <Skeleton width="50%" height={20} />
      <Skeleton width="70%" height={14} />
      <Skeleton height={14} />
      <Skeleton width="80%" height={14} />
    </View>
  );
};

/** One finished session in the day sheet: routine, times, totals, then exercises with their set lines. */
type SessionDetailProps = {
  session: WorkoutSessionRecord;
  deleting: boolean;
  onEdit: (sessionId: number) => void;
  onDelete: (sessionId: number) => void;
};

const SessionDetail = ({ session, deleting, onEdit, onDelete }: SessionDetailProps): React.JSX.Element => {
  const { theme } = useTheme();
  const end = session.completedAt ?? session.updatedAt;
  const minutes = Math.floor((new Date(end).getTime() - new Date(session.startedAt).getTime()) / 60000);
  const totals = summarizeSession(session);

  return (
    <View style={{ gap: theme.space.sm }}>
      <View style={{ gap: theme.space.xxs }}>
        <Text variant="title2" accessibilityRole="header">
          {session.routineNameSnapshot ?? 'Sin rutina'}
        </Text>
        <Text variant="footnote" tone="secondary" tabular>
          {formatTime(session.startedAt)} – {formatTime(end)} · {formatDurationMinutes(minutes)}
          {totals.totalSets > 0 ? ` · ${totals.totalSets} ${totals.totalSets === 1 ? 'serie' : 'series'}` : ''}
          {totals.volumeKg > 0 ? ` · ${formatVolumeKg(totals.volumeKg)}` : ''}
        </Text>
      </View>
      {session.exercises.map((exercise) => (
        <View key={exercise.id} style={{ gap: 2 }}>
          <Text variant="subhead">{exercise.exerciseNameSnapshot}</Text>
          {exercise.sets.length === 0 ? (
            <Text variant="footnote" tone="tertiary">
              Sin series registradas.
            </Text>
          ) : (
            exercise.sets.map((set) => (
              <View key={set.id} style={styles.setLine}>
                <Text variant="footnote" tone="tertiary" tabular style={styles.setIndex}>
                  {set.setIndex}
                </Text>
                <Text
                  variant="footnote"
                  tone="secondary"
                  tabular
                  accessibilityLabel={`Serie ${set.setIndex}: ${formatSetLine(set)}`}
                >
                  {formatSetLine(set)}
                </Text>
              </View>
            ))
          )}
        </View>
      ))}
      <View style={[styles.sessionActions, { gap: theme.space.sm }]}>
        <Button
          label="Editar"
          icon="create-outline"
          variant="secondary"
          size="sm"
          disabled={deleting}
          accessibilityLabel={`Editar entreno ${session.routineNameSnapshot ?? 'sin rutina'}`}
          testID={`edit-session-${session.id}`}
          onPress={() => onEdit(session.id)}
        />
        <Button
          label="Eliminar"
          icon="trash-outline"
          variant="tertiary"
          size="sm"
          haptic={null}
          loading={deleting}
          disabled={deleting}
          accessibilityLabel={`Eliminar entreno ${session.routineNameSnapshot ?? 'sin rutina'}`}
          testID={`delete-session-${session.id}`}
          onPress={() => onDelete(session.id)}
        />
      </View>
    </View>
  );
};

type SessionRowProps = {
  session: CompletedSessionSummaryRecord;
  index: number;
  count: number;
  onOpen: (session: CompletedSessionSummaryRecord) => void;
};

const SessionRow = memo(function SessionRow({ session, index, count, onOpen }: SessionRowProps): React.JSX.Element {
  const groupedRowStyle = useGroupedRowStyle();
  return (
    <View style={groupedRowStyle(index, count)}>
      <ListRow
        title={session.routineNameSnapshot ?? 'Sin rutina'}
        subtitle={formatSessionRowDate(session.completedAt)}
        value={formatDurationMinutes(session.durationMinutes)}
        chevron
        accessibilityHint="Abre el detalle del día"
        onPress={() => onOpen(session)}
      />
    </View>
  );
});

export default function HistoryTabScreen(): React.JSX.Element {
  const db = useSQLiteContext();
  const repository = useMemo(() => createGymRepository(db), [db]);
  const router = useRouter();
  const params = useLocalSearchParams<{ openSessionId?: string; openRequest?: string }>();
  const { theme } = useTheme();
  const { height: windowHeight } = useWindowDimensions();

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [sessions, setSessions] = useState<CompletedSessionSummaryRecord[]>([]);
  const [fortnightStart, setFortnightStart] = useState<Date | null>(null);
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [detailsByDay, setDetailsByDay] = useState<Record<string, DayLoadState>>({});
  const sessionsRef = useRef<CompletedSessionSummaryRecord[]>([]);
  const detailsRef = useRef<Record<string, DayLoadState>>({});
  const handledAutoOpenRef = useRef<string | null>(null);

  detailsRef.current = detailsByDay;

  const sessionsByDay = useMemo(() => groupSessionsByDay(sessions), [sessions]);
  const sections = useMemo(() => groupSessionsByMonth(sessions), [sessions]);
  const todayKey = todayDateKey();

  /**
   * Loads the completed sessions. Only the first load shows skeletons; the shown fortnight is kept unless it is
   * the first load or the fortnight lost all its sessions (resolveFortnightStart). Day details are re-fetched.
   */
  const loadCompletedSessions = useCallback(async () => {
    try {
      setLoadError(null);
      const loaded = await repository.listCompletedSessions();
      const previous = sessionsRef.current;
      sessionsRef.current = loaded;
      setSessions(loaded);
      setDetailsByDay({});
      setFortnightStart((current) =>
        resolveFortnightStart({ current, previousSessions: previous, nextSessions: loaded, today: new Date() })
      );
      setStatus('success');
    } catch (error) {
      setStatus('error');
      setLoadError(toUserMessage(error, 'No pudimos cargar el historial. Reintentá en unos segundos.'));
    }
  }, [repository]);

  useFocusEffect(
    useCallback(() => {
      void loadCompletedSessions();
    }, [loadCompletedSessions])
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadCompletedSessions();
    } finally {
      setRefreshing(false);
    }
  }, [loadCompletedSessions]);

  const ensureDayDetails = useCallback(
    async (dateKey: string, options?: { force?: boolean }): Promise<void> => {
      const previous = detailsRef.current[dateKey];
      if (!options?.force && (previous?.status === 'loading' || previous?.status === 'success')) {
        return;
      }

      const daySessions = groupSessionsByDay(sessionsRef.current).get(dateKey) ?? [];
      setDetailsByDay((current) => ({
        ...current,
        [dateKey]: { status: 'loading', details: current[dateKey]?.details ?? [], errorMessage: null }
      }));

      try {
        const details = await Promise.all(daySessions.map(async (item) => repository.getWorkoutSessionById(item.id)));
        const existing = details.filter((item): item is WorkoutSessionRecord => item != null);
        setDetailsByDay((current) => ({
          ...current,
          [dateKey]: { status: 'success', details: existing, errorMessage: null }
        }));
      } catch (error) {
        setDetailsByDay((current) => ({
          ...current,
          [dateKey]: {
            status: 'error',
            details: current[dateKey]?.details ?? [],
            errorMessage: toUserMessage(error, 'No pudimos cargar el detalle del día.')
          }
        }));
      }
    },
    [repository]
  );

  const openDayDetail = useCallback(
    (dateKey: string): void => {
      triggerHaptic('selection');
      setSelectedDateKey(dateKey);
      setIsDetailOpen(true);
      void ensureDayDetails(dateKey);
    },
    [ensureDayDetails]
  );

  const openSessionDay = useCallback(
    (session: CompletedSessionSummaryRecord): void => {
      const date = new Date(session.completedAt);
      setFortnightStart((current) =>
        current != null && isInFortnight(current, date) ? current : fortnightStartFor(date)
      );
      openDayDetail(toLocalDateKey(session.completedAt));
    },
    [openDayDetail]
  );

  const closeDayDetail = useCallback((): void => {
    setIsDetailOpen(false);
  }, []);

  const toast = useToast();
  const [deletingSessionId, setDeletingSessionId] = useState<number | null>(null);

  const handleEditSession = useCallback(
    (sessionId: number): void => {
      setIsDetailOpen(false);
      router.push(`/train/session/${sessionId}?edit=1`);
    },
    [router]
  );

  const handleDeleteSession = useCallback(
    async (sessionId: number): Promise<void> => {
      const confirmed = await confirmAsync({
        title: 'Eliminar entreno',
        message: 'Se borrará este entreno del historial con todas sus series. Esta acción no se puede deshacer.',
        confirmLabel: 'Eliminar',
        cancelLabel: 'Cancelar',
        destructive: true
      });
      if (!confirmed) {
        return;
      }

      setDeletingSessionId(sessionId);
      try {
        await repository.deleteWorkoutSession(sessionId);
        triggerHaptic('warning');
        toast.show({ message: 'Entreno eliminado.' });
        await loadCompletedSessions();
        const dateKey = selectedDateKey;
        const dayStillHasSessions =
          dateKey != null && (groupSessionsByDay(sessionsRef.current).get(dateKey)?.length ?? 0) > 0;
        if (dateKey != null && dayStillHasSessions) {
          await ensureDayDetails(dateKey, { force: true });
        } else {
          setIsDetailOpen(false);
        }
      } catch (error) {
        toast.show({ message: toUserMessage(error, 'No pudimos eliminar el entreno.'), tone: 'danger' });
      } finally {
        setDeletingSessionId(null);
      }
    },
    [ensureDayDetails, loadCompletedSessions, repository, selectedDateKey, toast]
  );
  const onDeleteSession = useCallback(
    (sessionId: number) => void handleDeleteSession(sessionId),
    [handleDeleteSession]
  );

  // Deep link: /(tabs)/history?openSessionId=…&openRequest=… opens that session's day once per request.
  const openSessionId = Number(params.openSessionId);
  const openRequest = params.openRequest;

  useEffect(() => {
    if (status !== 'success' || !Number.isInteger(openSessionId) || openSessionId <= 0) {
      return;
    }

    const requestKey = `${openSessionId}:${openRequest ?? 'none'}`;
    if (handledAutoOpenRef.current === requestKey) {
      return;
    }
    handledAutoOpenRef.current = requestKey;

    const target = sessions.find((item) => item.id === openSessionId);
    if (target == null) {
      return;
    }

    setFortnightStart(fortnightStartFor(new Date(target.completedAt)));
    openDayDetail(toLocalDateKey(target.completedAt));
    router.replace('/(tabs)/history');
  }, [openDayDetail, openRequest, openSessionId, router, sessions, status]);

  const shownStart = fortnightStart ?? fortnightStartFor(new Date());
  const cells = useMemo(
    () => buildFortnightCells(shownStart, sessionsByDay, todayKey),
    [shownStart, sessionsByDay, todayKey]
  );
  const showsToday = isInFortnight(shownStart, new Date());

  const selectedDay = selectedDateKey != null ? detailsByDay[selectedDateKey] : undefined;
  const selectedHoliday = useMemo(() => {
    const date = selectedDateKey != null ? dateKeyToDate(selectedDateKey) : null;
    return date != null ? getSpainNationalHoliday(date) : null;
  }, [selectedDateKey]);

  const renderSession = useCallback<
    SectionListRenderItem<CompletedSessionSummaryRecord, MonthSection<CompletedSessionSummaryRecord>>
  >(
    ({ item, index, section }) => (
      <SessionRow session={item} index={index} count={section.data.length} onOpen={openSessionDay} />
    ),
    [openSessionDay]
  );

  const header = (
    <View style={{ gap: theme.space.md, paddingBottom: theme.space.xs }}>
      <Text variant="largeTitle" accessibilityRole="header">
        Historial
      </Text>
      {status === 'success' && sessions.length > 0 ? (
        <Calendar
          start={shownStart}
          cells={cells}
          selectedDateKey={selectedDateKey}
          showsToday={showsToday}
          onPrevious={() => setFortnightStart(shiftFortnight(shownStart, -1))}
          onNext={() => setFortnightStart(shiftFortnight(shownStart, 1))}
          onToday={() => setFortnightStart(fortnightStartFor(new Date()))}
          onSelectDay={openDayDetail}
        />
      ) : null}
    </View>
  );

  return (
    <Screen scroll={false} padded={false} testID="history-tab-screen">
      <SectionList
        sections={status === 'success' ? sections : []}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderSession}
        renderSectionHeader={({ section }) => (
          <Text
            variant="footnote"
            tone="secondary"
            accessibilityRole="header"
            style={{
              paddingHorizontal: theme.space.md,
              paddingTop: theme.space.lg,
              paddingBottom: theme.space.xs,
              backgroundColor: theme.colors.background
            }}
          >
            {section.title}
          </Text>
        )}
        ItemSeparatorComponent={GroupedRowSeparator}
        ListHeaderComponent={header}
        ListEmptyComponent={
          status === 'loading' ? (
            <View style={{ gap: theme.space.md }}>
              <Skeleton height={220} radius={theme.radius.surface} />
              <GroupedListSkeleton rows={3} accessibilityLabel="Cargando sesiones completadas..." />
            </View>
          ) : status === 'error' ? (
            <ErrorState
              title="No pudimos cargar tu historial"
              description={loadError ?? 'Reintentá en unos segundos para volver a consultar tus sesiones completadas.'}
              onRetry={() => {
                setStatus('loading');
                void loadCompletedSessions();
              }}
            />
          ) : (
            <EmptyState
              icon="calendar-outline"
              title="Todavía no hay sesiones finalizadas"
              description="Cuando completes tu primer entrenamiento, aparecerá acá con su detalle por día."
              actionLabel="Ir a Entrenar"
              onAction={() => router.push('/(tabs)/train')}
            />
          )
        }
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{
          paddingHorizontal: theme.space.gutter,
          paddingTop: theme.space.md,
          paddingBottom: theme.space.xxl
        }}
        initialNumToRender={12}
        windowSize={7}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void handleRefresh()}
            tintColor={theme.colors.accent}
            colors={[theme.colors.accent]}
            progressBackgroundColor={theme.colors.surface}
          />
        }
      />

      <BottomSheet
        visible={isDetailOpen}
        onClose={closeDayDetail}
        closeLabel="Cerrar detalle del día"
        testID="history-day-sheet"
      >
        <View style={{ gap: theme.space.xxs, paddingBottom: theme.space.sm }}>
          <Text variant="title2" accessibilityRole="header" style={styles.capitalize}>
            {selectedDateKey != null ? formatDateLabel(selectedDateKey) : ''}
          </Text>
          {selectedHoliday != null ? (
            <Text variant="footnote" tone="secondary">
              {selectedHoliday}
            </Text>
          ) : null}
          {selectedDay?.status === 'success' && selectedDay.details.length > 0 ? (
            <Text variant="footnote" tone="secondary" tabular>
              {formatSessionCount(selectedDay.details.length)} registrado{selectedDay.details.length > 1 ? 's' : ''}
            </Text>
          ) : null}
        </View>

        <ScrollView style={{ maxHeight: windowHeight * 0.6 }} contentContainerStyle={{ paddingBottom: theme.space.md }}>
          {selectedDateKey == null ? (
            <Text variant="callout" tone="secondary">
              Seleccioná un día para ver detalles.
            </Text>
          ) : null}

          {selectedDateKey != null && (selectedDay == null || selectedDay.status === 'loading') ? (
            <DayDetailSkeleton />
          ) : null}

          {selectedDateKey != null && selectedDay?.status === 'error' ? (
            <ErrorState
              title="No pudimos cargar los detalles del día."
              description={selectedDay.errorMessage ?? undefined}
              onRetry={() => void ensureDayDetails(selectedDateKey, { force: true })}
            />
          ) : null}

          {selectedDay?.status === 'success' && selectedDay.details.length === 0 ? (
            <Text variant="callout" tone="secondary">
              No hay entrenamientos finalizados en este día.
            </Text>
          ) : null}

          {selectedDay?.status === 'success'
            ? selectedDay.details.map((detail, index) => (
                <View key={detail.id}>
                  {index > 0 ? <Divider style={{ marginVertical: theme.space.md }} /> : null}
                  <SessionDetail
                    session={detail}
                    deleting={deletingSessionId === detail.id}
                    onEdit={handleEditSession}
                    onDelete={onDeleteSession}
                  />
                </View>
              ))
            : null}
        </ScrollView>

        <Button
          label="Cerrar"
          variant="secondary"
          fullWidth
          accessibilityLabel="Cerrar detalle del día"
          onPress={closeDayDetail}
        />
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  sessionActions: { flexDirection: 'row', flexWrap: 'wrap' },
  calendarHeader: { flexDirection: 'row', alignItems: 'center' },
  calendarTitle: { flex: 1 },
  weekRow: { flexDirection: 'row' },
  weekday: { flex: 1 },
  dayCell: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 4, gap: 3 },
  dayNumber: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', gap: 3, height: 5 },
  dot: { width: 5, height: 5, borderRadius: 2.5 },
  setLine: { flexDirection: 'row', gap: 8 },
  setIndex: { minWidth: 16 },
  capitalize: { textTransform: 'capitalize' }
});
