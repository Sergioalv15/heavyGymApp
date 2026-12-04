import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import { EmptyState, Screen } from '@/src/components/AppUi';
import {
  createGymRepository,
  type CompletedSessionSummaryRecord,
  type WorkoutSessionRecord
} from '@/src/db/gymRepository';
import { useTheme } from '@/src/theme';
import {
  addDays,
  dateKeyToDate,
  formatDateLabel,
  formatDurationMinutes,
  formatTime,
  startOfWeek,
  toLocalDateKey
} from '@/src/utils/date';
import { getSpainNationalHoliday } from '@/src/utils/spainHolidays';
import { toUserMessage } from '@/src/utils/userError';

type DayLoadState = {
  status: 'idle' | 'loading' | 'success' | 'error';
  details: WorkoutSessionRecord[];
  errorMessage: string | null;
};

type CalendarCell = {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
};

type DaySummary = {
  dateKey: string;
  date: Date;
  sessions: CompletedSessionSummaryRecord[];
};

const WEEKDAY_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

const toDateKeyFromDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getBiweekGrid = (weekStart: Date): CalendarCell[] => {
  const cells: CalendarCell[] = [];
  for (let index = 0; index < 14; index += 1) {
    const current = addDays(weekStart, index);
    cells.push({
      dateKey: toDateKeyFromDate(current),
      dayNumber: current.getDate(),
      inCurrentMonth: true
    });
  }
  return cells;
};

type Theme = ReturnType<typeof useTheme>['theme'];

type PressState = { pressed: boolean; focused?: boolean };

const formatSetMetric = (value: number | null, suffix: string): string =>
  value == null ? `— ${suffix}` : `${value} ${suffix}`;

/** Outlined secondary control: ink rule, paper steps when pressed, focus rule on keyboard focus. */
const outlinedButtonStyle = (theme: Theme, { pressed, focused }: PressState) => ({
  borderRadius: theme.radius.sm,
  borderWidth: theme.rules.bar,
  borderColor: focused === true ? theme.colors.focus : theme.colors.ruleStrong,
  backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent'
});

/*
 * One cell of the ruled two-week grid. A day with sessions steps the paper (surfaceMuted);
 * the selected day is the only volt on the sheet, as a fill under ink.
 */
const renderDayCell = (
  cell: CalendarCell,
  sessionsByDateKey: Map<string, CompletedSessionSummaryRecord[]>,
  selectedDateKey: string | null,
  theme: Theme,
  onPress: (dateKey: string) => void,
  cellHeight?: number,
  columnIndex = 0
): React.JSX.Element => {
  const daySessions = sessionsByDateKey.get(cell.dateKey) ?? [];
  const firstSession = daySessions[0];
  const extraCount = Math.max(0, daySessions.length - 1);
  const holidayDate = dateKeyToDate(cell.dateKey);
  const holiday = holidayDate != null ? getSpainNationalHoliday(holidayDate) : null;
  const isSelected = cell.dateKey === selectedDateKey;
  const hasSessions = firstSession != null;
  const restingBackground = hasSessions ? theme.colors.surfaceMuted : 'transparent';

  return (
    <Pressable
      key={cell.dateKey}
      accessibilityRole="button"
      onPress={() => {
        onPress(cell.dateKey);
      }}
      style={({ pressed, focused }: PressState) => [
        styles.dayCell,
        {
          backgroundColor: pressed ? (hasSessions ? theme.colors.rule : theme.colors.surfaceMuted) : restingBackground,
          borderColor: focused === true ? theme.colors.focus : 'transparent',
          borderWidth: theme.rules.bar,
          borderLeftColor: focused === true ? theme.colors.focus : theme.colors.rule,
          borderLeftWidth: focused === true ? theme.rules.bar : columnIndex > 0 ? theme.rules.hair : 0
        },
        cellHeight != null && { height: cellHeight }
      ]}
    >
      <View
        style={[
          styles.dayNumberBox,
          { borderRadius: theme.radius.sm },
          isSelected ? { backgroundColor: theme.colors.primary } : null
        ]}
      >
        <Text style={[theme.type.mono, { color: isSelected ? theme.colors.onPrimary : theme.colors.text }]}>
          {cell.dayNumber}
        </Text>
      </View>

      {hasSessions ? (
        <Text style={[theme.type.label, styles.cellText, { color: theme.colors.text }]} numberOfLines={3}>
          {firstSession.routineNameSnapshot ?? 'Sesión'}
        </Text>
      ) : null}

      {extraCount > 0 ? (
        <Text style={[theme.type.mono, styles.cellText, { color: theme.colors.textMuted }]}>+{extraCount}</Text>
      ) : null}

      {holiday != null ? (
        <Text style={[theme.type.label, styles.cellText, { color: theme.colors.textMuted }]} numberOfLines={3}>
          {holiday}
        </Text>
      ) : null}
    </Pressable>
  );
};

export default function HistoryTabScreen(): React.JSX.Element {
  const db = useSQLiteContext();
  const repository = useMemo(() => createGymRepository(db), [db]);
  const router = useRouter();
  const params = useLocalSearchParams<{ openSessionId?: string; openRequest?: string }>();
  const { theme } = useTheme();
  const { height: screenHeight } = useWindowDimensions();
  const dayCellHeight = useMemo(() => {
    const nonCalendar = 16 + 30 + 44 + 24 + 20;
    return Math.max(Math.floor((screenHeight * 0.75 - nonCalendar) / 2), 140);
  }, [screenHeight]);

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sessions, setSessions] = useState<CompletedSessionSummaryRecord[]>([]);
  const [twoWeekStart, setTwoWeekStart] = useState<Date>(() => startOfWeek(new Date()));
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [detailsByDay, setDetailsByDay] = useState<Record<string, DayLoadState>>({});
  const handledAutoOpenRef = useRef<string | null>(null);

  const sessionsByDateKey = useMemo(() => {
    const map = new Map<string, CompletedSessionSummaryRecord[]>();
    for (const session of sessions) {
      const dateKey = toLocalDateKey(session.completedAt);
      const current = map.get(dateKey);
      if (current == null) {
        map.set(dateKey, [session]);
      } else {
        current.push(session);
      }
    }

    for (const list of map.values()) {
      list.sort((a, b) => new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime());
    }

    return map;
  }, [sessions]);

  const daySummaries = useMemo<DaySummary[]>(() => {
    const entries: DaySummary[] = [];
    for (const [dateKey, dateSessions] of sessionsByDateKey.entries()) {
      const date = dateKeyToDate(dateKey);
      if (date == null) {
        continue;
      }
      entries.push({ dateKey, date, sessions: dateSessions });
    }

    entries.sort((a, b) => b.date.getTime() - a.date.getTime());
    return entries;
  }, [sessionsByDateKey]);

  const loadCompletedSessions = useCallback(async () => {
    try {
      setStatus('loading');
      setLoadError(null);
      const loadedSessions = await repository.listCompletedSessions();
      setSessions(loadedSessions);

      const latestSession = loadedSessions.at(0);
      const today = new Date();
      const anchor = latestSession != null ? new Date(latestSession.completedAt) : today;
      setTwoWeekStart(anchor);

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

  const ensureDayDetails = useCallback(
    async (dateKey: string, options?: { force?: boolean }): Promise<void> => {
      const previous = detailsByDay[dateKey];
      if (!options?.force && (previous?.status === 'loading' || previous?.status === 'success')) {
        return;
      }

      const daySessions = sessionsByDateKey.get(dateKey) ?? [];
      setDetailsByDay((current) => ({
        ...current,
        [dateKey]: {
          status: 'loading',
          details: current[dateKey]?.details ?? [],
          errorMessage: null
        }
      }));

      try {
        const details = await Promise.all(daySessions.map(async (item) => repository.getWorkoutSessionById(item.id)));
        const existing = details.filter((item): item is WorkoutSessionRecord => item != null);
        setDetailsByDay((current) => ({
          ...current,
          [dateKey]: {
            status: 'success',
            details: existing,
            errorMessage: null
          }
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
    [detailsByDay, repository, sessionsByDateKey]
  );

  const openDayDetail = useCallback(
    (dateKey: string): void => {
      setSelectedDateKey(dateKey);
      setIsDetailOpen(true);
      void ensureDayDetails(dateKey);
    },
    [ensureDayDetails]
  );

  const closeDayDetail = useCallback((): void => {
    setIsDetailOpen(false);
    setSelectedDateKey(null);
  }, []);

  const openSessionIdRaw = params.openSessionId;
  const openRequest = params.openRequest;
  const openSessionId = Number(openSessionIdRaw);

  useEffect(() => {
    if (status !== 'success') {
      return;
    }

    if (!Number.isInteger(openSessionId) || openSessionId <= 0) {
      return;
    }

    const requestKey = `${openSessionId}:${openRequest ?? 'none'}`;
    if (handledAutoOpenRef.current === requestKey) {
      return;
    }

    const target = sessions.find((item) => item.id === openSessionId);
    if (target == null) {
      handledAutoOpenRef.current = requestKey;
      return;
    }

    const dateKey = toLocalDateKey(target.completedAt);
    handledAutoOpenRef.current = requestKey;
    setTwoWeekStart(new Date(target.completedAt));
    openDayDetail(dateKey);

    router.replace('/(tabs)/history');
  }, [openDayDetail, openRequest, openSessionId, router, sessions, status]);

  const weekStart = useMemo(() => startOfWeek(twoWeekStart), [twoWeekStart]);
  const biweekCells = useMemo(() => getBiweekGrid(weekStart), [weekStart]);
  const firstWeekCells = useMemo(() => biweekCells.slice(0, 7), [biweekCells]);
  const secondWeekCells = useMemo(() => biweekCells.slice(7, 14), [biweekCells]);
  const biweekTitle = useMemo(() => {
    const fmtDay = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' });
    const startLabel = fmtDay.format(weekStart);
    const endLabel = fmtDay.format(addDays(weekStart, 13));
    return `${startLabel} — ${endLabel}`;
  }, [weekStart]);

  const selectedDay = selectedDateKey != null ? detailsByDay[selectedDateKey] : undefined;
  const selectedDateLabel = selectedDateKey != null ? formatDateLabel(selectedDateKey) : '';
  const selectedDateHoliday = useMemo(() => {
    if (selectedDateKey == null) {
      return null;
    }
    const selectedDate = dateKeyToDate(selectedDateKey);
    return selectedDate != null ? getSpainNationalHoliday(selectedDate) : null;
  }, [selectedDateKey]);

  return (
    <Screen testID="history-tab-screen">
      <View style={styles.spacer} />
      <Text accessibilityRole="header" style={[theme.type.display, { color: theme.colors.text }]}>
        Historial
      </Text>

      {status === 'loading' ? (
        <Text style={[theme.type.body, { color: theme.colors.textMuted }]}>Cargando sesiones completadas...</Text>
      ) : null}

      {status === 'error' ? (
        <EmptyState
          title="No pudimos cargar tu historial"
          description={loadError ?? 'Reintentá en unos segundos para volver a consultar tus sesiones completadas.'}
          actionLabel="Reintentar"
          onActionPress={() => {
            void loadCompletedSessions();
          }}
        />
      ) : null}

      {status === 'success' && sessions.length === 0 ? (
        <EmptyState
          title="Todavía no hay sesiones finalizadas"
          description="Cuando completes tu primer entrenamiento, aparecerá acá con su detalle por día."
          actionLabel="Ir a Entrenar"
          onActionPress={() => {
            router.push('/(tabs)/train');
          }}
        />
      ) : null}

      {status === 'success' && sessions.length > 0 ? (
        <>
          {/* Two-week sheet: range + steppers, then a ruled 7×2 grid between bar rules. */}
          <View style={styles.calendar}>
            <View style={styles.monthHeader}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Quincena anterior"
                onPress={() => {
                  setTwoWeekStart((current) => addDays(current, -14));
                }}
                style={(state: PressState) => [styles.monthControl, outlinedButtonStyle(theme, state)]}
              >
                <Ionicons name="chevron-back" size={22} color={theme.colors.text} />
              </Pressable>
              <Text style={[theme.type.mono, styles.monthTitle, { color: theme.colors.text }]}>{biweekTitle}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Quincena siguiente"
                onPress={() => {
                  setTwoWeekStart((current) => addDays(current, 14));
                }}
                style={(state: PressState) => [styles.monthControl, outlinedButtonStyle(theme, state)]}
              >
                <Ionicons name="chevron-forward" size={22} color={theme.colors.text} />
              </Pressable>
            </View>

            <View
              style={{
                borderTopColor: theme.colors.ruleStrong,
                borderTopWidth: theme.rules.bar,
                borderBottomColor: theme.colors.ruleStrong,
                borderBottomWidth: theme.rules.bar
              }}
            >
              <View
                style={[
                  styles.weekHeader,
                  { borderBottomColor: theme.colors.rule, borderBottomWidth: theme.rules.hair }
                ]}
              >
                {WEEKDAY_LABELS.map((label) => (
                  <Text key={label} style={[theme.type.label, styles.weekLabel, { color: theme.colors.textMuted }]}>
                    {label}
                  </Text>
                ))}
              </View>

              <View
                style={[styles.weekRow, { borderBottomColor: theme.colors.rule, borderBottomWidth: theme.rules.hair }]}
              >
                {firstWeekCells.map((cell, i) =>
                  renderDayCell(cell, sessionsByDateKey, selectedDateKey, theme, openDayDetail, dayCellHeight, i)
                )}
              </View>
              <View style={styles.weekRow}>
                {secondWeekCells.map((cell, i) =>
                  renderDayCell(cell, sessionsByDateKey, selectedDateKey, theme, openDayDetail, dayCellHeight, i)
                )}
              </View>
            </View>
          </View>

          <Text
            accessibilityRole="header"
            style={[theme.type.title, styles.sectionTitle, { color: theme.colors.text }]}
          >
            Sesiones recientes
          </Text>
          <View
            style={{
              borderTopColor: theme.colors.ruleStrong,
              borderTopWidth: theme.rules.bar,
              borderBottomColor: theme.colors.ruleStrong,
              borderBottomWidth: theme.rules.bar
            }}
          >
            {daySummaries.slice(0, 5).map((daySummary, index) => (
              <Pressable
                key={daySummary.dateKey}
                accessibilityRole="button"
                onPress={() => {
                  openDayDetail(daySummary.dateKey);
                }}
                style={({ pressed, focused }: PressState) => [
                  styles.recentRow,
                  {
                    backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent',
                    borderColor: focused === true ? theme.colors.focus : 'transparent',
                    borderWidth: theme.rules.bar,
                    borderRadius: theme.radius.sm
                  },
                  index > 0 && focused !== true
                    ? { borderTopColor: theme.colors.rule, borderTopWidth: theme.rules.hair }
                    : null
                ]}
              >
                <Text style={[theme.type.mono, styles.rowIndex, { color: theme.colors.textMuted }]}>
                  {String(index + 1).padStart(2, '0')}
                </Text>
                <View style={styles.rowBody}>
                  <Text style={[theme.type.bodyStrong, styles.capitalize, { color: theme.colors.text }]}>
                    {formatDateLabel(daySummary.dateKey)}
                  </Text>
                  <View style={styles.metaRow}>
                    <Text style={[theme.type.mono, { color: theme.colors.text }]}>{daySummary.sessions.length}</Text>
                    <Text style={[theme.type.label, { color: theme.colors.textMuted }]}>
                      entrenamiento{daySummary.sessions.length > 1 ? 's' : ''}
                    </Text>
                  </View>
                </View>
                <View style={styles.rowAction}>
                  <Text style={[theme.type.label, { color: theme.colors.text }]}>Ver detalle</Text>
                  <Ionicons name="chevron-forward" size={16} color={theme.colors.text} />
                </View>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}

      <Modal animationType="slide" visible={isDetailOpen} transparent onRequestClose={closeDayDetail}>
        <View style={[styles.modalBackdrop, { backgroundColor: theme.colors.backdrop }]}>
          {/* Day sheet: paper, bar rule on top, sessions as ruled sections (no boxes inside it). */}
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: theme.colors.surface,
                borderTopColor: theme.colors.ruleStrong,
                borderTopWidth: theme.rules.bar,
                borderTopLeftRadius: theme.radius.sm,
                borderTopRightRadius: theme.radius.sm,
                padding: theme.spacing.md
              }
            ]}
          >
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleContainer}>
                <Text accessibilityRole="header" style={[theme.type.title, { color: theme.colors.text }]}>
                  {selectedDateLabel}
                </Text>
                {selectedDateHoliday != null ? (
                  <Text style={[theme.type.label, { color: theme.colors.textMuted }]}>{selectedDateHoliday}</Text>
                ) : null}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cerrar detalle del día"
                onPress={closeDayDetail}
                style={(state: PressState) => [styles.secondaryButton, outlinedButtonStyle(theme, state)]}
              >
                <Text style={[theme.type.button, { color: theme.colors.text }]}>Cerrar</Text>
              </Pressable>
            </View>

            {selectedDateKey == null ? (
              <Text style={[theme.type.body, { color: theme.colors.textMuted }]}>
                Seleccioná un día para ver detalles.
              </Text>
            ) : null}

            {selectedDateKey != null && selectedDay?.status === 'loading' ? (
              <Text style={[theme.type.body, { color: theme.colors.textMuted }]}>Cargando detalle del día...</Text>
            ) : null}

            {selectedDateKey != null && selectedDay?.status === 'error' ? (
              <View style={styles.errorContainer}>
                <Text style={[theme.type.bodyStrong, { color: theme.colors.danger }]}>
                  {selectedDay.errorMessage ?? 'No pudimos cargar los detalles del día.'}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    void ensureDayDetails(selectedDateKey, { force: true });
                  }}
                  style={(state: PressState) => [
                    styles.secondaryButton,
                    styles.alignStart,
                    outlinedButtonStyle(theme, state)
                  ]}
                >
                  <Text style={[theme.type.button, { color: theme.colors.text }]}>Reintentar</Text>
                </Pressable>
              </View>
            ) : null}

            {selectedDateKey != null && selectedDay?.status === 'success' && selectedDay.details.length === 0 ? (
              <Text style={[theme.type.body, { color: theme.colors.textMuted }]}>
                No hay entrenamientos finalizados en este día.
              </Text>
            ) : null}

            {selectedDateKey != null && selectedDay?.status === 'success' && selectedDay.details.length > 0 ? (
              <ScrollView contentContainerStyle={styles.modalContent}>
                <View style={styles.metaRow}>
                  <Text style={[theme.type.mono, { color: theme.colors.text }]}>{selectedDay.details.length}</Text>
                  <Text style={[theme.type.label, { color: theme.colors.textMuted }]}>
                    entrenamiento{selectedDay.details.length > 1 ? 's' : ''} registrado
                    {selectedDay.details.length > 1 ? 's' : ''}
                  </Text>
                </View>
                {selectedDay.details.map((sessionDetail) => {
                  return (
                    <View
                      key={sessionDetail.id}
                      style={[
                        styles.sessionSection,
                        { borderTopColor: theme.colors.ruleStrong, borderTopWidth: theme.rules.bar }
                      ]}
                    >
                      <View style={styles.metaRow}>
                        <Text style={[theme.type.label, { color: theme.colors.textMuted }]}>Rutina:</Text>
                        <Text style={[theme.type.title, styles.shrink, { color: theme.colors.text }]}>
                          {sessionDetail.routineNameSnapshot ?? 'Sin rutina'}
                        </Text>
                      </View>
                      <View style={styles.timeRow}>
                        <View style={styles.metaRow}>
                          <Text style={[theme.type.label, { color: theme.colors.textMuted }]}>Inicio:</Text>
                          <Text style={[theme.type.mono, { color: theme.colors.text }]}>
                            {formatTime(sessionDetail.startedAt)}
                          </Text>
                        </View>
                        <View style={styles.metaRow}>
                          <Text style={[theme.type.label, { color: theme.colors.textMuted }]}>Fin:</Text>
                          <Text style={[theme.type.mono, { color: theme.colors.text }]}>
                            {formatTime(sessionDetail.completedAt ?? sessionDetail.updatedAt)}
                          </Text>
                        </View>
                        <View style={styles.metaRow}>
                          <Text style={[theme.type.label, { color: theme.colors.textMuted }]}>Duración:</Text>
                          <Text style={[theme.type.mono, { color: theme.colors.text }]}>
                            {formatDurationMinutes(
                              Math.floor(
                                (new Date(sessionDetail.completedAt ?? sessionDetail.updatedAt).getTime() -
                                  new Date(sessionDetail.startedAt).getTime()) /
                                  60000
                              )
                            )}
                          </Text>
                        </View>
                      </View>

                      <View>
                        {sessionDetail.exercises.map((exercise, exerciseIndex) => (
                          <View
                            key={exercise.id}
                            style={[
                              styles.exerciseRow,
                              { borderTopColor: theme.colors.rule, borderTopWidth: theme.rules.hair }
                            ]}
                          >
                            <Text style={[theme.type.mono, styles.rowIndex, { color: theme.colors.textMuted }]}>
                              {String(exerciseIndex + 1).padStart(2, '0')}
                            </Text>
                            <View style={styles.rowBody}>
                              <Text style={[theme.type.bodyStrong, { color: theme.colors.text }]}>
                                {exercise.exerciseNameSnapshot}
                              </Text>

                              {exercise.sets.length === 0 ? (
                                <Text style={[theme.type.label, { color: theme.colors.textMuted }]}>
                                  Sin series registradas.
                                </Text>
                              ) : (
                                <View style={styles.setList}>
                                  {exercise.sets.map((setItem) => (
                                    <View key={setItem.id} style={styles.metaRow}>
                                      <Text style={[theme.type.label, { color: theme.colors.textMuted }]}>
                                        Serie {setItem.setIndex}:
                                      </Text>
                                      <Text style={[theme.type.mono, { color: theme.colors.text }]}>
                                        {formatSetMetric(setItem.weight, 'kg')} ·{' '}
                                        {formatSetMetric(setItem.reps, 'reps')} · {formatSetMetric(setItem.rir, 'RIR')}
                                      </Text>
                                    </View>
                                  ))}
                                </View>
                              )}
                            </View>
                          </View>
                        ))}
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  spacer: {
    height: 16
  },
  calendar: {
    gap: 12
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  monthTitle: {
    flex: 1,
    textAlign: 'center'
  },
  monthControl: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center'
  },
  weekHeader: {
    flexDirection: 'row',
    paddingVertical: 6
  },
  weekLabel: {
    flex: 1,
    textAlign: 'center'
  },
  weekRow: {
    flexDirection: 'row'
  },
  dayCell: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    paddingTop: 4,
    paddingHorizontal: 1,
    gap: 4,
    overflow: 'hidden'
  },
  dayNumberBox: {
    minWidth: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center'
  },
  cellText: {
    textAlign: 'center'
  },
  sectionTitle: {
    marginTop: 8
  },
  recentRow: {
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
    gap: 4
  },
  rowAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  capitalize: {
    textTransform: 'capitalize'
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: 6
  },
  shrink: {
    flexShrink: 1
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end'
  },
  modalSheet: {
    minHeight: '60%',
    maxHeight: '88%',
    gap: 12
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12
  },
  modalTitleContainer: {
    flex: 1,
    gap: 2
  },
  secondaryButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16
  },
  alignStart: {
    alignSelf: 'flex-start'
  },
  errorContainer: {
    gap: 12
  },
  modalContent: {
    gap: 16,
    paddingBottom: 24
  },
  sessionSection: {
    paddingTop: 12,
    gap: 8
  },
  timeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 16,
    rowGap: 4
  },
  exerciseRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 10
  },
  setList: {
    gap: 2
  }
});
