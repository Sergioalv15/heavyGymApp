import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import { Card, EmptyState, Screen, SectionTitle } from '@/src/components/AppUi';
import { createGymRepository, type CompletedSessionSummaryRecord, type WorkoutSessionRecord } from '@/src/db/gymRepository';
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

const CalendarDivider = ({ theme }: { theme: ReturnType<typeof useTheme>['theme'] }): React.JSX.Element => (
  <LinearGradient
    colors={['transparent', theme.colors.border, 'transparent']}
    locations={[0, 0.5, 1]}
    style={styles.calendarDivider}
  />
);

const formatSetMetric = (value: number | null, suffix: string): string => (value == null ? `— ${suffix}` : `${value} ${suffix}`);

const renderDayCell = (
  cell: CalendarCell,
  sessionsByDateKey: Map<string, CompletedSessionSummaryRecord[]>,
  selectedDateKey: string | null,
  theme: ReturnType<typeof useTheme>['theme'],
  onPress: (dateKey: string) => void,
  cellHeight?: number
): React.JSX.Element => {
  const daySessions = sessionsByDateKey.get(cell.dateKey) ?? [];
  const firstSession = daySessions[0];
  const extraCount = Math.max(0, daySessions.length - 1);
  const holidayDate = dateKeyToDate(cell.dateKey);
  const holiday = holidayDate != null ? getSpainNationalHoliday(holidayDate) : null;
  const isSelected = cell.dateKey === selectedDateKey;
  const hasSessions = firstSession != null;

  return (
    <Pressable
      key={cell.dateKey}
      accessibilityRole="button"
      onPress={() => { onPress(cell.dateKey); }}
      style={({ pressed }) => [styles.dayCell, { opacity: pressed ? 0.6 : 1 }, cellHeight != null && { height: cellHeight }]}
    >
      <View style={[styles.dayNumberCircle, isSelected && { backgroundColor: theme.colors.primary }]}>
        <Text style={[styles.dayNumber, { color: isSelected ? theme.colors.onPrimary : theme.colors.text }]}>
          {cell.dayNumber}
        </Text>
      </View>

      {hasSessions ? (
        <View style={[styles.sessionDot, { backgroundColor: theme.colors.primary }]} />
      ) : (
        <View style={[styles.sessionDot, { backgroundColor: 'transparent' }]} />
      )}

      {hasSessions ? (
        <Text style={[styles.dayRoutine, { color: theme.colors.text }]} numberOfLines={1}>
          {firstSession.routineNameSnapshot ?? 'Sesión'}
        </Text>
      ) : null}

      {extraCount > 0 ? (
        <Text style={[styles.dayMeta, { color: theme.colors.textMuted }]}>+{extraCount}</Text>
      ) : null}

      {holiday != null ? (
        <Text style={[styles.dayHoliday, { color: theme.colors.primary }]} numberOfLines={1}>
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
      <SectionTitle>Historial</SectionTitle>

      {status === 'loading' ? (
        <Card>
          <Text style={[styles.infoText, { color: theme.colors.textMuted }]}>Cargando sesiones completadas...</Text>
        </Card>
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
          <View>
            <View style={styles.monthHeader}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Quincena anterior"
                onPress={() => {
                  setTwoWeekStart((current) => addDays(current, -14));
                }}
                style={({ pressed }) => [
                  styles.monthControl,
                  {
                    backgroundColor: theme.colors.surfaceMuted,
                    borderColor: theme.colors.border,
                    opacity: pressed ? 0.8 : 1
                  }
                ]}
              >
                <Text style={[styles.monthControlText, { color: theme.colors.text }]}>‹</Text>
              </Pressable>
              <Text style={[styles.monthTitle, { color: theme.colors.text }]}>{biweekTitle}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Quincena siguiente"
                onPress={() => {
                  setTwoWeekStart((current) => addDays(current, 14));
                }}
                style={({ pressed }) => [
                  styles.monthControl,
                  {
                    backgroundColor: theme.colors.surfaceMuted,
                    borderColor: theme.colors.border,
                    opacity: pressed ? 0.8 : 1
                  }
                ]}
              >
                <Text style={[styles.monthControlText, { color: theme.colors.text }]}>›</Text>
              </Pressable>
            </View>

            <View style={styles.weekHeader}>
              {WEEKDAY_LABELS.map((label) => (
                <Text key={label} style={[styles.weekLabel, { color: theme.colors.textMuted }]}>
                  {label}
                </Text>
              ))}
            </View>

            <View style={styles.biweekGrid}>
              <View style={[styles.weekRow, { borderBottomWidth: 1, borderColor: theme.colors.border, paddingBottom: 6 }]}>
                {firstWeekCells.flatMap((cell, i) => [
                  ...(i > 0 ? [<CalendarDivider key={`div-${cell.dateKey}`} theme={theme} />] : []),
                  renderDayCell(cell, sessionsByDateKey, selectedDateKey, theme, openDayDetail, dayCellHeight)
                ])}
              </View>
              <View style={styles.weekRow}>
                {secondWeekCells.flatMap((cell, i) => [
                  ...(i > 0 ? [<CalendarDivider key={`div-${cell.dateKey}`} theme={theme} />] : []),
                  renderDayCell(cell, sessionsByDateKey, selectedDateKey, theme, openDayDetail, dayCellHeight)
                ])}
              </View>
            </View>
          </View>

          <SectionTitle>Sesiones recientes</SectionTitle>
          <View>
            {daySummaries.slice(0, 5).map((daySummary) => (
              <Pressable
                key={daySummary.dateKey}
                accessibilityRole="button"
                onPress={() => {
                  openDayDetail(daySummary.dateKey);
                }}
                style={({ pressed }) => [
                  styles.recentRow,
                  { opacity: pressed ? 0.85 : 1 }
                ]}
              >
                <View>
                  <Text style={[styles.recentDate, { color: theme.colors.text }]}>{formatDateLabel(daySummary.dateKey)}</Text>
                  <Text style={[styles.recentMeta, { color: theme.colors.textMuted }]}>
                    {daySummary.sessions.length} entrenamiento{daySummary.sessions.length > 1 ? 's' : ''}
                  </Text>
                </View>
                <Text style={[styles.recentAction, { color: theme.colors.primary }]}>Ver detalle</Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}

      <Modal animationType="slide" visible={isDetailOpen} transparent onRequestClose={closeDayDetail}>
        <View style={[styles.modalBackdrop, { backgroundColor: theme.colors.backdrop }]}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border
              }
            ]}
          >
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleContainer}>
                <Text style={[styles.modalTitle, { color: theme.colors.text }]}>{selectedDateLabel}</Text>
                {selectedDateHoliday != null ? (
                  <Text style={[styles.modalSubtitle, { color: theme.colors.primary }]}>{selectedDateHoliday}</Text>
                ) : null}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cerrar detalle del día"
                onPress={closeDayDetail}
                style={({ pressed }) => [styles.closeButton, { backgroundColor: theme.colors.primary, opacity: pressed ? 0.85 : 1 }]}
              >
                <Text style={[styles.closeButtonText, { color: theme.colors.onPrimary }]}>Cerrar</Text>
              </Pressable>
            </View>

            {selectedDateKey == null ? (
              <Text style={[styles.infoText, { color: theme.colors.textMuted }]}>Seleccioná un día para ver detalles.</Text>
            ) : null}

            {selectedDateKey != null && selectedDay?.status === 'loading' ? (
              <Text style={[styles.infoText, { color: theme.colors.textMuted }]}>Cargando detalle del día...</Text>
            ) : null}

            {selectedDateKey != null && selectedDay?.status === 'error' ? (
              <View style={styles.errorContainer}>
                <Text style={[styles.errorText, { color: theme.colors.danger }]}>
                  {selectedDay.errorMessage ?? 'No pudimos cargar los detalles del día.'}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    void ensureDayDetails(selectedDateKey, { force: true });
                  }}
                  style={({ pressed }) => [
                    styles.retryButton,
                    {
                      backgroundColor: theme.colors.primary,
                      opacity: pressed ? 0.85 : 1
                    }
                  ]}
                >
                  <Text style={[styles.retryButtonText, { color: theme.colors.onPrimary }]}>Reintentar</Text>
                </Pressable>
              </View>
            ) : null}

            {selectedDateKey != null && selectedDay?.status === 'success' && selectedDay.details.length === 0 ? (
              <Text style={[styles.infoText, { color: theme.colors.textMuted }]}>No hay entrenamientos finalizados en este día.</Text>
            ) : null}

            {selectedDateKey != null && selectedDay?.status === 'success' && selectedDay.details.length > 0 ? (
              <ScrollView contentContainerStyle={styles.modalContent}>
                <Text style={[styles.modalCount, { color: theme.colors.textMuted }]}>
                  {selectedDay.details.length} entrenamiento{selectedDay.details.length > 1 ? 's' : ''} registrado
                  {selectedDay.details.length > 1 ? 's' : ''}
                </Text>
                {selectedDay.details.map((sessionDetail) => {
                  return (
                    <View
                      key={sessionDetail.id}
                      style={[
                        styles.sessionCard,
                        {
                          borderColor: theme.colors.border,
                          backgroundColor: theme.colors.background
                        }
                      ]}
                    >
                      <Text style={[styles.sessionTitle, { color: theme.colors.text }]}>Rutina: {sessionDetail.routineNameSnapshot ?? 'Sin rutina'}</Text>
                      <Text style={[styles.sessionMeta, { color: theme.colors.textMuted }]}>Inicio: {formatTime(sessionDetail.startedAt)}</Text>
                      <Text style={[styles.sessionMeta, { color: theme.colors.textMuted }]}>Fin: {formatTime(sessionDetail.completedAt ?? sessionDetail.updatedAt)}</Text>
                      <Text style={[styles.sessionMeta, { color: theme.colors.textMuted }]}>Duración: {formatDurationMinutes(Math.floor((new Date(sessionDetail.completedAt ?? sessionDetail.updatedAt).getTime() - new Date(sessionDetail.startedAt).getTime()) / 60000))}</Text>

                      <View style={styles.exerciseList}>
                        {sessionDetail.exercises.map((exercise, exerciseIndex) => (
                          <View key={exercise.id} style={styles.exerciseItem}>
                            <Text style={[styles.exerciseTitle, { color: theme.colors.text }]}>
                              {exerciseIndex + 1}. {exercise.exerciseNameSnapshot}
                            </Text>

                            {exercise.sets.length === 0 ? (
                              <Text style={[styles.sessionMeta, { color: theme.colors.textMuted }]}>Sin series registradas.</Text>
                            ) : (
                              <View style={styles.setList}>
                                {exercise.sets.map((setItem) => (
                                  <Text key={setItem.id} style={[styles.setText, { color: theme.colors.textMuted }]}>
                                    Serie {setItem.setIndex}: {formatSetMetric(setItem.weight, 'kg')} · {formatSetMetric(setItem.reps, 'reps')} ·{' '}
                                    {formatSetMetric(setItem.rir, 'RIR')}
                                  </Text>
                                ))}
                              </View>
                            )}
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
  infoText: {
    fontSize: 14,
    lineHeight: 20
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  monthTitle: {
    fontSize: 20,
    fontWeight: '700'
  },
  monthControl: {
    minWidth: 44,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  monthControlText: {
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 24
  },
  weekHeader: {
    flexDirection: 'row',
    marginBottom: 4
  },
  weekLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    paddingVertical: 2
  },
  biweekGrid: {
    gap: 6,
    marginTop: 2
  },
  weekRow: {
    flexDirection: 'row',
    gap: 0
  },
  calendarDivider: {
    width: 1,
    alignSelf: 'stretch'
  },
  dayCell: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 4,
    gap: 3,
    overflow: 'hidden'
  },
  dayNumberCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center'
  },
  dayNumber: {
    fontSize: 15,
    fontWeight: '700'
  },
  sessionDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5
  },
  dayRoutine: {
    fontSize: 10,
    lineHeight: 13,
    fontWeight: '600',
    textAlign: 'center'
  },
  dayMeta: {
    fontSize: 10,
    lineHeight: 12,
    textAlign: 'center'
  },
  dayHoliday: {
    fontSize: 9,
    lineHeight: 11,
    fontWeight: '700',
    textAlign: 'center'
  },
  recentRow: {
    minHeight: 52,
    paddingHorizontal: 4,
    paddingVertical: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  recentDate: {
    fontSize: 14,
    fontWeight: '700',
    textTransform: 'capitalize'
  },
  recentMeta: {
    fontSize: 12
  },
  recentAction: {
    fontSize: 13,
    fontWeight: '700'
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end'
  },
  modalCard: {
    minHeight: '60%',
    maxHeight: '88%',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 12
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10
  },
  modalTitleContainer: {
    flex: 1,
    gap: 2
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    textTransform: 'capitalize'
  },
  modalSubtitle: {
    fontSize: 13,
    fontWeight: '700'
  },
  closeButton: {
    minHeight: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10
  },
  closeButtonText: {
    fontSize: 13,
    fontWeight: '700'
  },
  errorContainer: {
    gap: 10
  },
  errorText: {
    fontSize: 14,
    fontWeight: '700'
  },
  retryButton: {
    alignSelf: 'flex-start',
    minHeight: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: '700'
  },
  modalContent: {
    gap: 10,
    paddingBottom: 20
  },
  modalCount: {
    fontSize: 13,
    fontWeight: '600'
  },
  sessionCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    gap: 6
  },
  sessionTitle: {
    fontSize: 15,
    fontWeight: '800'
  },
  sessionMeta: {
    fontSize: 12,
    lineHeight: 17
  },
  exerciseList: {
    gap: 8,
    marginTop: 4
  },
  exerciseItem: {
    gap: 4
  },
  exerciseTitle: {
    fontSize: 14,
    fontWeight: '700'
  },
  setList: {
    gap: 2
  },
  setText: {
    fontSize: 12,
    lineHeight: 16
  },
  spacer: {
    height: 16
  }
});
