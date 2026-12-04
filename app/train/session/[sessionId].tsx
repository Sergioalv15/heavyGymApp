import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import { EmptyState, PrimaryButton, Screen } from '@/src/components/AppUi';
import { createGymRepository, type WorkoutSessionRecord } from '@/src/db/gymRepository';
import { useTheme } from '@/src/theme';
import { formatDateTime } from '@/src/utils/date';
import { toUserMessage } from '@/src/utils/userError';

type PressState = { pressed: boolean; focused?: boolean };

type SetDraft = {
  weight: string;
  reps: string;
  rir: string;
};

const normalizeNumberInput = (value: string): string => value.replace(',', '.').trim();

const parseOptionalDecimal = (value: string): number | null | 'invalid' => {
  const normalized = normalizeNumberInput(value);
  if (normalized.length === 0) {
    return null;
  }
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) {
    return 'invalid';
  }
  return parsed;
};

const parseOptionalInteger = (value: string): number | null | 'invalid' => {
  const normalized = normalizeNumberInput(value);
  if (normalized.length === 0) {
    return null;
  }
  const parsed = Number(normalized);
  if (!Number.isInteger(parsed)) {
    return 'invalid';
  }
  return parsed;
};

const formatMetric = (value: number | null, suffix: string): string => {
  if (value == null) {
    return `- ${suffix}`;
  }
  return `${value} ${suffix}`;
};

export default function SessionDetailScreen(): React.JSX.Element {
  const db = useSQLiteContext();
  const repository = useMemo(() => createGymRepository(db), [db]);
  const router = useRouter();
  const navigation = useNavigation();
  const { theme } = useTheme();
  const params = useLocalSearchParams<{ sessionId?: string }>();

  const sessionId = Number(params.sessionId);
  const isValidSessionId = Number.isInteger(sessionId) && sessionId > 0;

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [session, setSession] = useState<WorkoutSessionRecord | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionStatus, setActionStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [draftsBySetId, setDraftsBySetId] = useState<Record<number, SetDraft>>({});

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

      setSession(loaded);
      setStatus('success');
      setErrorMessage(null);
    } catch (error) {
      setStatus('error');
      setErrorMessage(toUserMessage(error, 'No pudimos cargar la sesión. Reintentá nuevamente.'));
    }
  }, [isValidSessionId, repository, sessionId]);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  const routineTitle = session?.routineNameSnapshot ?? 'Sesión';

  useLayoutEffect(() => {
    navigation.setOptions({ title: routineTitle });
  }, [navigation, routineTitle]);

  const setDraftField = (setId: number, field: keyof SetDraft, value: string): void => {
    setDraftsBySetId((previous) => {
      const current = previous[setId] ?? { weight: '', reps: '', rir: '' };
      return {
        ...previous,
        [setId]: {
          ...current,
          [field]: value
        }
      };
    });
  };

  const withSavingAction = async (action: () => Promise<void>): Promise<boolean> => {
    try {
      setActionStatus('saving');
      setActionMessage(null);
      await action();
      setActionStatus('success');
      await loadSession();
      return true;
    } catch (error) {
      setActionStatus('error');
      setActionMessage(toUserMessage(error, 'No pudimos guardar los cambios de la sesión.'));
      return false;
    }
  };

  const handleAddSet = async (sessionExerciseId: number): Promise<void> => {
    await withSavingAction(async () => {
      await repository.addSetToSessionExercise({ sessionExerciseId });
    });
  };

  const handleSaveSet = async (setId: number): Promise<void> => {
    if (session == null) {
      return;
    }

    const targetSet = session.exercises.flatMap((exercise) => exercise.sets).find((item) => item.id === setId);
    if (targetSet == null) {
      return;
    }

    const draft = draftsBySetId[setId] ?? {
      weight: targetSet.weight?.toString() ?? '',
      reps: targetSet.reps?.toString() ?? '',
      rir: targetSet.rir?.toString() ?? ''
    };

    const weight = parseOptionalDecimal(draft.weight);
    if (weight === 'invalid') {
      setActionStatus('error');
      setActionMessage('El peso debe ser un número válido.');
      return;
    }

    const reps = parseOptionalInteger(draft.reps);
    if (reps === 'invalid') {
      setActionStatus('error');
      setActionMessage('Las repeticiones deben ser un número entero.');
      return;
    }

    const rir = parseOptionalDecimal(draft.rir);
    if (rir === 'invalid') {
      setActionStatus('error');
      setActionMessage('El RIR debe ser un número válido.');
      return;
    }

    await withSavingAction(async () => {
      await repository.updateSet({
        setId,
        weight,
        reps,
        rir
      });
    });
  };

  const handleDeleteSet = async (setId: number): Promise<void> => {
    Alert.alert('Eliminar serie', '¿Seguro que querés eliminar esta serie? Esta acción no se puede deshacer.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          void withSavingAction(async () => {
            await repository.deleteSet(setId);
          });
        }
      }
    ]);
  };

  const handleFinishSession = async (): Promise<void> => {
    if (session == null) {
      return;
    }

    Alert.alert(
      'Finalizar entrenamiento',
      '¿Querés finalizar la sesión? Después de finalizarla no vas a poder editar las series.',
      [
        { text: 'Seguir entrenando', style: 'cancel' },
        {
          text: 'Finalizar',
          style: 'default',
          onPress: async () => {
            const ok = await withSavingAction(async () => {
              await repository.finishWorkoutSession(session.id);
            });

            if (ok) {
              router.replace(`/(tabs)/history?openSessionId=${session.id}&openRequest=${Date.now()}`);
            }
          }
        }
      ]
    );
  };

  const isLocked = session == null || session.status !== 'active' || actionStatus === 'saving';

  return (
    <Screen testID="session-detail-screen">
      {status === 'loading' ? (
        <Text style={[theme.type.body, { color: theme.colors.textMuted }]}>Cargando sesión activa...</Text>
      ) : null}

      {status === 'error' ? (
        <EmptyState
          title="No pudimos abrir esta sesión"
          description={errorMessage ?? 'Volvé a Entrenar e intentá reanudar la sesión desde allí.'}
          actionLabel="Volver a Entrenar"
          onActionPress={() => {
            router.replace('/(tabs)/train');
          }}
        />
      ) : null}

      {status === 'success' && session != null ? (
        <View style={styles.contentContainer}>
          <Text accessibilityRole="header" style={[theme.type.display, styles.heading, { color: theme.colors.text }]}>
            {session.routineNameSnapshot ?? 'Sesión sin rutina'}
          </Text>

          {/* Session facts as a ruled ledger: label left, value right. */}
          <View
            style={{
              borderTopColor: theme.colors.ruleStrong,
              borderTopWidth: theme.rules.bar,
              borderBottomColor: theme.colors.ruleStrong,
              borderBottomWidth: theme.rules.bar
            }}
          >
            <View style={styles.factRow}>
              <Text style={[theme.type.label, { color: theme.colors.textMuted }]}>Estado:</Text>
              <View style={styles.factValue}>
                {session.status === 'active' ? (
                  <View
                    style={[
                      styles.liveMarker,
                      { backgroundColor: theme.colors.primary, borderColor: theme.colors.onPrimary }
                    ]}
                  />
                ) : null}
                <Text style={[theme.type.bodyStrong, { color: theme.colors.text }]}>
                  {session.status === 'active' ? 'Activa' : 'Completada'}
                </Text>
              </View>
            </View>
            <View style={[styles.factRow, { borderTopColor: theme.colors.rule, borderTopWidth: theme.rules.hair }]}>
              <Text style={[theme.type.label, { color: theme.colors.textMuted }]}>Inicio:</Text>
              <Text style={[theme.type.mono, { color: theme.colors.text }]}>{formatDateTime(session.startedAt)}</Text>
            </View>
            <View style={[styles.factRow, { borderTopColor: theme.colors.rule, borderTopWidth: theme.rules.hair }]}>
              <Text style={[theme.type.label, { color: theme.colors.textMuted }]}>Fin:</Text>
              {session.completedAt != null ? (
                <Text style={[theme.type.mono, { color: theme.colors.text }]}>
                  {formatDateTime(session.completedAt)}
                </Text>
              ) : (
                <Text style={[theme.type.bodyStrong, { color: theme.colors.text }]}>En curso</Text>
              )}
            </View>
          </View>

          {actionStatus === 'error' && actionMessage != null ? (
            <Text style={[theme.type.bodyStrong, { color: theme.colors.danger }]}>{actionMessage}</Text>
          ) : null}

          {actionStatus === 'success' ? (
            <Text style={[theme.type.bodyStrong, { color: theme.colors.success }]}>
              Cambios guardados correctamente.
            </Text>
          ) : null}

          {session.exercises.map((exercise, exerciseIndex) => {
            /* The set being logged: first set without reps while the session runs. */
            const currentSetId =
              session.status === 'active' ? (exercise.sets.find((item) => item.reps == null)?.id ?? null) : null;

            return (
              <View key={exercise.id} style={styles.exerciseSection}>
                <View style={styles.exerciseHeader}>
                  <Text style={[theme.type.mono, styles.exerciseIndex, { color: theme.colors.textMuted }]}>
                    {String(exerciseIndex + 1).padStart(2, '0')}
                  </Text>
                  <Text
                    accessibilityRole="header"
                    style={[theme.type.title, styles.exerciseName, { color: theme.colors.text }]}
                  >
                    {exercise.exerciseNameSnapshot}
                  </Text>
                </View>

                {exercise.sets.length === 0 ? (
                  <Text
                    style={[
                      theme.type.body,
                      styles.emptySets,
                      {
                        color: theme.colors.textMuted,
                        borderTopColor: theme.colors.ruleStrong,
                        borderTopWidth: theme.rules.bar,
                        borderBottomColor: theme.colors.ruleStrong,
                        borderBottomWidth: theme.rules.bar
                      }
                    ]}
                  >
                    Todavía no agregaste series para este ejercicio.
                  </Text>
                ) : (
                  /* The set log as a results sheet: bar rule opens and closes it, hairlines part the sets. */
                  <View
                    style={{
                      borderTopColor: theme.colors.ruleStrong,
                      borderTopWidth: theme.rules.bar,
                      borderBottomColor: theme.colors.ruleStrong,
                      borderBottomWidth: theme.rules.bar
                    }}
                  >
                    {exercise.sets.map((setRecord, setPosition) => {
                      const setDraft = draftsBySetId[setRecord.id] ?? {
                        weight: setRecord.weight?.toString() ?? '',
                        reps: setRecord.reps?.toString() ?? '',
                        rir: setRecord.rir?.toString() ?? ''
                      };
                      const isCurrent = setRecord.id === currentSetId;

                      return (
                        <View
                          key={setRecord.id}
                          style={[
                            styles.setRow,
                            {
                              backgroundColor: isCurrent ? theme.colors.surfaceMuted : 'transparent',
                              borderRadius: theme.radius.sm
                            },
                            setPosition > 0
                              ? { borderTopColor: theme.colors.rule, borderTopWidth: theme.rules.hair }
                              : null
                          ]}
                        >
                          <View style={styles.setHeader}>
                            {isCurrent ? (
                              <View style={[styles.currentMarker, { backgroundColor: theme.colors.primary }]} />
                            ) : null}
                            <Text style={[theme.type.label, { color: theme.colors.text }]}>Serie</Text>
                            <Text style={[theme.type.mono, { color: theme.colors.text }]}>{setRecord.setIndex}</Text>
                            <Text style={[theme.type.mono, styles.setPreview, { color: theme.colors.textMuted }]}>
                              {formatMetric(setRecord.weight, 'kg')} · {formatMetric(setRecord.reps, 'reps')} ·{' '}
                              {formatMetric(setRecord.rir, 'RIR')}
                            </Text>
                          </View>

                          <View style={styles.rowInputs}>
                            <MetricInput
                              label="Peso"
                              value={setDraft.weight}
                              placeholder="kg"
                              onChangeText={(value) => {
                                setDraftField(setRecord.id, 'weight', value);
                              }}
                            />
                            <MetricInput
                              label="Reps"
                              value={setDraft.reps}
                              placeholder="reps"
                              onChangeText={(value) => {
                                setDraftField(setRecord.id, 'reps', value);
                              }}
                            />
                            <MetricInput
                              label="RIR"
                              value={setDraft.rir}
                              placeholder="RIR"
                              onChangeText={(value) => {
                                setDraftField(setRecord.id, 'rir', value);
                              }}
                            />
                          </View>

                          <View style={styles.inlineActions}>
                            <SheetButton
                              label="Guardar"
                              disabled={isLocked}
                              onPress={() => {
                                void handleSaveSet(setRecord.id);
                              }}
                            />
                            <SheetButton
                              label="Eliminar"
                              danger
                              disabled={isLocked}
                              onPress={() => {
                                void handleDeleteSet(setRecord.id);
                              }}
                            />
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}

                <SheetButton
                  label="Añadir serie"
                  icon="add"
                  disabled={isLocked}
                  onPress={() => {
                    void handleAddSet(exercise.id);
                  }}
                />
              </View>
            );
          })}

          <View
            style={[styles.finishSection, { borderTopColor: theme.colors.ruleStrong, borderTopWidth: theme.rules.bar }]}
          >
            <PrimaryButton
              label={actionStatus === 'saving' ? 'Finalizando sesión...' : 'Finalizar entrenamiento'}
              disabled={session.status !== 'active' || actionStatus === 'saving'}
              onPress={() => {
                void handleFinishSession();
              }}
            />
          </View>
        </View>
      ) : null}
    </Screen>
  );
}

type SheetButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  danger?: boolean;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
};

/** Bordered sheet control: ink for logging actions, danger for removal. Never filled. */
const SheetButton = ({
  label,
  onPress,
  disabled = false,
  danger = false,
  icon
}: SheetButtonProps): React.JSX.Element => {
  const { theme } = useTheme();
  const tone = disabled ? theme.colors.textMuted : danger ? theme.colors.danger : theme.colors.text;

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed, focused }: PressState) => [
        styles.sheetButton,
        {
          borderRadius: theme.radius.sm,
          borderWidth: theme.rules.hair,
          borderColor: focused === true ? theme.colors.focus : disabled ? theme.colors.rule : tone,
          backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent'
        }
      ]}
    >
      {icon != null ? <Ionicons name={icon} size={18} color={tone} /> : null}
      <Text style={[theme.type.label, { color: tone }]}>{label}</Text>
    </Pressable>
  );
};

type MetricInputProps = {
  label: string;
  value: string;
  placeholder: string;
  onChangeText: (value: string) => void;
};

const MetricInput = ({ label, value, placeholder, onChangeText }: MetricInputProps): React.JSX.Element => {
  const { theme } = useTheme();
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={styles.metricInputContainer}>
      <Text style={[theme.type.label, { color: theme.colors.textMuted }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        keyboardType="default"
        value={value}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.textMuted}
        onChangeText={onChangeText}
        onFocus={() => {
          setIsFocused(true);
        }}
        onBlur={() => {
          setIsFocused(false);
        }}
        style={[
          styles.metricInput,
          theme.type.mono,
          {
            color: theme.colors.text,
            backgroundColor: theme.colors.surface,
            borderColor: isFocused ? theme.colors.focus : theme.colors.border,
            borderWidth: theme.rules.hair,
            borderRadius: theme.radius.sm
          }
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  contentContainer: {
    paddingBottom: 24,
    gap: 16
  },
  heading: {
    paddingTop: 8
  },
  factRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 6
  },
  factValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  liveMarker: {
    width: 10,
    height: 10,
    borderWidth: 1
  },
  exerciseSection: {
    gap: 10
  },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10
  },
  exerciseIndex: {
    minWidth: 24
  },
  exerciseName: {
    flex: 1
  },
  emptySets: {
    paddingVertical: 12,
    paddingHorizontal: 6
  },
  setRow: {
    paddingVertical: 12,
    paddingHorizontal: 8,
    gap: 10
  },
  setHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: 6
  },
  currentMarker: {
    width: 4,
    height: 16,
    alignSelf: 'center'
  },
  setPreview: {
    marginLeft: 'auto'
  },
  rowInputs: {
    flexDirection: 'row',
    gap: 8
  },
  metricInputContainer: {
    flex: 1,
    gap: 4
  },
  metricInput: {
    minHeight: 44,
    paddingHorizontal: 10,
    paddingVertical: 8
  },
  inlineActions: {
    flexDirection: 'row',
    gap: 8
  },
  sheetButton: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12
  },
  finishSection: {
    paddingTop: 16
  }
});
