import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import { EmptyState, PrimaryButton, Screen } from '@/src/components/AppUi';
import { createGymRepository, type WorkoutSessionRecord } from '@/src/db/gymRepository';
import { useTheme } from '@/src/theme';
import { formatDateTime } from '@/src/utils/date';
import { toUserMessage } from '@/src/utils/userError';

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
    Alert.alert(
      'Eliminar serie',
      '¿Seguro que querés eliminar esta serie? Esta acción no se puede deshacer.',
      [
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
      ]
    );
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

  return (
    <Screen testID="session-detail-screen">
      {status === 'loading' ? (
        <Text style={[styles.infoText, { color: theme.colors.textMuted }]}>Cargando sesión activa...</Text>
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
        <ScrollView contentContainerStyle={styles.contentContainer}>
          <Text style={[styles.sessionTitle2, { color: theme.colors.text }]}>{session.routineNameSnapshot ?? 'Sesión sin rutina'}</Text>
          <Text style={[styles.metaText, { color: theme.colors.textMuted }]}>Estado: {session.status === 'active' ? 'Activa' : 'Completada'}</Text>
          <Text style={[styles.metaText, { color: theme.colors.textMuted }]}>Inicio: {formatDateTime(session.startedAt)}</Text>
          <Text style={[styles.metaText, { color: theme.colors.textMuted }]}>Fin: {session.completedAt != null ? formatDateTime(session.completedAt) : 'En curso'}</Text>

          {actionStatus === 'error' && actionMessage != null ? (
            <Text style={[styles.errorText, { color: theme.colors.danger }]}>{actionMessage}</Text>
          ) : null}

          {actionStatus === 'success' ? (
            <Text style={[styles.successText, { color: theme.colors.success }]}>Cambios guardados correctamente.</Text>
          ) : null}

          <View style={styles.exerciseContainer}>
            {session.exercises.map((exercise, exerciseIndex) => (
              <View key={exercise.id}>
                <Text style={[styles.exerciseTitle2, { color: theme.colors.text }]}>{exerciseIndex + 1}. {exercise.exerciseNameSnapshot}</Text>
                {exercise.sets.length === 0 ? (
                  <Text style={[styles.infoText, { color: theme.colors.textMuted }]}>Todavía no agregaste series para este ejercicio.</Text>
                ) : (
                  <View style={styles.setsContainer}>
                    {exercise.sets.map((setRecord) => {
                      const setDraft = draftsBySetId[setRecord.id] ?? {
                        weight: setRecord.weight?.toString() ?? '',
                        reps: setRecord.reps?.toString() ?? '',
                        rir: setRecord.rir?.toString() ?? ''
                      };

                      return (
                        <View
                          key={setRecord.id}
                          style={styles.setCard}
                        >
                          <Text style={[styles.setTitle, { color: theme.colors.text }]}>Serie {setRecord.setIndex}</Text>
                          <Text style={[styles.setPreview, { color: theme.colors.textMuted }]}>
                            {formatMetric(setRecord.weight, 'kg')} · {formatMetric(setRecord.reps, 'reps')} · {formatMetric(setRecord.rir, 'RIR')}
                          </Text>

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
                            <Pressable
                              accessibilityRole="button"
                              disabled={session.status !== 'active' || actionStatus === 'saving'}
                              onPress={() => {
                                void handleSaveSet(setRecord.id);
                              }}
                              style={({ pressed }) => [
                                  styles.inlineButton,
                                  {
                                    backgroundColor: theme.colors.primary,
                                    opacity: session.status !== 'active' || actionStatus === 'saving' ? 0.45 : pressed ? 0.85 : 1
                                  }
                                ]}
                              >
                                <Text style={[styles.inlineButtonText, { color: theme.colors.onPrimary }]}>Guardar</Text>
                            </Pressable>

                            <Pressable
                              accessibilityRole="button"
                              disabled={session.status !== 'active' || actionStatus === 'saving'}
                              onPress={() => {
                                void handleDeleteSet(setRecord.id);
                              }}
                              style={({ pressed }) => [
                                  styles.inlineButtonDanger,
                                  {
                                    backgroundColor: theme.colors.danger,
                                    opacity: session.status !== 'active' || actionStatus === 'saving' ? 0.45 : pressed ? 0.85 : 1
                                  }
                                ]}
                              >
                                <Text style={[styles.inlineButtonDangerText, { color: theme.colors.onPrimary }]}>Eliminar</Text>
                            </Pressable>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}

                <PrimaryButton
                  label="Añadir serie"
                  disabled={session.status !== 'active' || actionStatus === 'saving'}
                  onPress={() => {
                    void handleAddSet(exercise.id);
                  }}
                />
              </View>
            ))}
          </View>

          <PrimaryButton
            label={actionStatus === 'saving' ? 'Finalizando sesión...' : 'Finalizar entrenamiento'}
            disabled={session.status !== 'active' || actionStatus === 'saving'}
            onPress={() => {
              void handleFinishSession();
            }}
          />
        </ScrollView>
      ) : null}
    </Screen>
  );
}

type MetricInputProps = {
  label: string;
  value: string;
  placeholder: string;
  onChangeText: (value: string) => void;
};

const MetricInput = ({ label, value, placeholder, onChangeText }: MetricInputProps): React.JSX.Element => {
  const { theme } = useTheme();

  return (
    <View style={styles.metricInputContainer}>
      <Text style={[styles.metricLabel, { color: theme.colors.textMuted }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        keyboardType="default"
        value={value}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.textMuted}
        onChangeText={onChangeText}
        style={[
          styles.metricInput,
          {
            color: theme.colors.text,
            borderBottomColor: theme.colors.border
          }
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  contentContainer: {
    paddingBottom: 24,
    gap: 10
  },
  sessionTitle2: {
    fontSize: 18,
    fontWeight: '800'
  },
  exerciseTitle2: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4
  },
  infoText: {
    fontSize: 14,
    lineHeight: 20
  },
  metaText: {
    fontSize: 13,
    fontWeight: '600'
  },
  errorText: {
    fontSize: 14,
    fontWeight: '700'
  },
  successText: {
    fontSize: 14,
    fontWeight: '700'
  },
  exerciseContainer: {
    gap: 10
  },
  setsContainer: {
    gap: 8
  },
  setCard: {
    padding: 10,
    gap: 8
  },
  setTitle: {
    fontSize: 15,
    fontWeight: '700'
  },
  setPreview: {
    fontSize: 13,
    fontWeight: '600'
  },
  rowInputs: {
    flexDirection: 'row',
    gap: 8
  },
  metricInputContainer: {
    flex: 1,
    gap: 4
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '600'
  },
  metricInput: {
    minHeight: 42,
    borderBottomWidth: 1,
    paddingBottom: 4,
    fontSize: 15
  },
  inlineActions: {
    flexDirection: 'row',
    gap: 8
  },
  inlineButton: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },
  inlineButtonText: {
    fontSize: 14,
    fontWeight: '700'
  },
  inlineButtonDanger: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },
  inlineButtonDangerText: {
    fontSize: 14,
    fontWeight: '700'
  }
});
