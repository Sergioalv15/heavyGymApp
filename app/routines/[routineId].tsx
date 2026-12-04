import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import { EmptyState, PrimaryButton, Screen } from '@/src/components/AppUi';
import { createGymRepository, type ExerciseRecord, type RoutineRecord } from '@/src/db/gymRepository';
import { useTheme } from '@/src/theme';

type SelectedRoutineBlock = {
  key: string;
  exerciseId: number;
  exerciseName: string;
};

type PressState = { pressed: boolean; focused?: boolean };

const buildBlock = (exerciseId: number, exerciseName: string): SelectedRoutineBlock => ({
  key: `${exerciseId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  exerciseId,
  exerciseName
});

const moveBlock = (items: SelectedRoutineBlock[], fromIndex: number, toIndex: number): SelectedRoutineBlock[] => {
  const copy = [...items];
  const [item] = copy.splice(fromIndex, 1);
  if (item == null) {
    return items;
  }
  copy.splice(toIndex, 0, item);
  return copy;
};

export default function RoutineFormScreen(): React.JSX.Element {
  const db = useSQLiteContext();
  const repository = useMemo(() => createGymRepository(db), [db]);
  const router = useRouter();
  const { theme } = useTheme();
  const params = useLocalSearchParams<{ routineId?: string }>();

  const rawRoutineId = params.routineId ?? 'new';
  const isCreateMode = rawRoutineId === 'new';
  const routineId = isCreateMode ? null : Number(rawRoutineId);

  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedBlocks, setSelectedBlocks] = useState<SelectedRoutineBlock[]>([]);
  const [availableExercises, setAvailableExercises] = useState<ExerciseRecord[]>([]);

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [exercisesError, setExercisesError] = useState<string | null>(null);
  const [focusedField, setFocusedField] = useState<'name' | 'notes' | null>(null);

  const goBackToList = useCallback(() => {
    router.replace('/(tabs)/routines');
  }, [router]);

  const hydrateFromRoutine = useCallback((routine: RoutineRecord): void => {
    setName(routine.name);
    setNotes(routine.notes ?? '');
    setSelectedBlocks(routine.exercises.map((exercise) => buildBlock(exercise.exerciseId, exercise.exerciseName)));
  }, []);

  const loadData = useCallback(async () => {
    try {
      setStatus('loading');
      const exercisesPromise = repository.listExercises();

      if (!isCreateMode) {
        if (routineId == null || Number.isNaN(routineId)) {
          setStatus('error');
          return;
        }

        const [routine, exercises] = await Promise.all([repository.getRoutineById(routineId), exercisesPromise]);

        if (routine == null) {
          setStatus('error');
          return;
        }

        hydrateFromRoutine(routine);
        setAvailableExercises(exercises);
        setStatus('ready');
        return;
      }

      const exercises = await exercisesPromise;
      setAvailableExercises(exercises);
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, [hydrateFromRoutine, isCreateMode, repository, routineId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const validate = (): boolean => {
    let valid = true;

    if (name.trim().length === 0) {
      setNameError('El nombre de la rutina es obligatorio.');
      valid = false;
    } else {
      setNameError(null);
    }

    if (selectedBlocks.length === 0) {
      setExercisesError('Agregá al menos un ejercicio para poder guardar la rutina.');
      valid = false;
    } else {
      setExercisesError(null);
    }

    return valid;
  };

  const handleAddExercise = (exercise: ExerciseRecord): void => {
    setSelectedBlocks((previous) => [...previous, buildBlock(exercise.id, exercise.name)]);
    setExercisesError(null);
    setSaveStatus('idle');
  };

  const handleMoveUp = (index: number): void => {
    if (index === 0) {
      return;
    }
    setSelectedBlocks((previous) => moveBlock(previous, index, index - 1));
  };

  const handleMoveDown = (index: number): void => {
    setSelectedBlocks((previous) => {
      if (index >= previous.length - 1) {
        return previous;
      }
      return moveBlock(previous, index, index + 1);
    });
  };

  const handleRemoveExerciseFromRoutine = (index: number): void => {
    setSelectedBlocks((previous) => previous.filter((_, currentIndex) => currentIndex !== index));
  };

  const handleSave = async (): Promise<void> => {
    if (!validate()) {
      return;
    }

    try {
      setSaveStatus('saving');
      setSaveError(null);

      await repository.saveRoutine({
        ...(routineId != null ? { routineId } : {}),
        name,
        notes,
        exerciseIdsInOrder: selectedBlocks.map((block) => block.exerciseId)
      });

      setSaveStatus('success');
      setTimeout(() => {
        goBackToList();
      }, 350);
    } catch {
      setSaveStatus('error');
      setSaveError('No pudimos guardar la rutina. Reintentá en unos segundos.');
    }
  };

  const handleDeleteRoutine = async (): Promise<void> => {
    if (!confirm('¿Estás seguro de que deseas eliminar toda esta rutina? Esta acción no se puede deshacer.')) {
      return;
    }
    if (!routineId) {
      return;
    }
    try {
      setSaveStatus('error');
      setTimeout(() => {
        setSaveStatus('idle');
      }, 500);
      await repository.deleteRoutine(routineId);
      setTimeout(() => {
        goBackToList();
      }, 350);
    } catch (error) {
      setSaveStatus('error');
      setSaveError(error instanceof Error ? error.message : 'Error al eliminar rutina');
      setTimeout(() => {
        setSaveStatus('idle');
      }, 500);
    }
  };

  const handleDeleteExercise = async (exerciseId: number): Promise<void> => {
    if (
      !confirm('¿Estás seguro de que deseas eliminar este ejercicio de la rutina? Esta acción no se puede deshacer.')
    ) {
      return;
    }
    try {
      setSaveStatus('error');
      setTimeout(() => {
        setSaveStatus('idle');
      }, 500);
      await repository.deleteExercise(exerciseId);
      setSelectedBlocks((previous) => previous.filter((block) => block.exerciseId !== exerciseId));
      setSaveStatus('success');
      setSaveError(null);
      setTimeout(() => {
        setSaveStatus('idle');
      }, 500);
    } catch (error) {
      setSaveStatus('error');
      setSaveError(error instanceof Error ? error.message : 'Error al eliminar ejercicio de la rutina');
      setTimeout(() => {
        setSaveStatus('idle');
      }, 500);
    }
  };

  const inputBorder = (field: 'name' | 'notes', hasError: boolean): string => {
    if (focusedField === field) {
      return theme.colors.focus;
    }
    return hasError ? theme.colors.danger : theme.colors.border;
  };

  return (
    <Screen testID="routine-form-screen">
      {status === 'loading' ? (
        <Text style={[theme.type.body, { color: theme.colors.textMuted }]}>Cargando formulario de rutina...</Text>
      ) : null}

      {status === 'error' ? (
        <EmptyState
          title="No pudimos abrir esta rutina"
          description="Verificá que exista y volvé a intentarlo desde la lista de rutinas."
          actionLabel="Volver a rutinas"
          onActionPress={goBackToList}
        />
      ) : null}

      {status === 'ready' ? (
        <View style={styles.contentContainer}>
          <Text accessibilityRole="header" style={[theme.type.display, styles.heading, { color: theme.colors.text }]}>
            {isCreateMode ? 'Crear rutina' : 'Editar rutina'}
          </Text>

          {/* The form as a ruled sheet: bar rule opens it, hairlines part the fields. */}
          <View style={{ borderTopColor: theme.colors.ruleStrong, borderTopWidth: theme.rules.bar }}>
            <View style={styles.field}>
              <Text style={[theme.type.label, { color: theme.colors.text }]}>Nombre de rutina *</Text>
              <TextInput
                accessibilityLabel="Nombre de la rutina"
                placeholder="Ej: Push A"
                placeholderTextColor={theme.colors.textMuted}
                value={name}
                onChangeText={setName}
                onFocus={() => {
                  setFocusedField('name');
                }}
                onBlur={() => {
                  setFocusedField(null);
                }}
                style={[
                  styles.input,
                  theme.type.body,
                  {
                    color: theme.colors.text,
                    borderColor: inputBorder('name', nameError != null),
                    borderWidth: theme.rules.hair,
                    borderRadius: theme.radius.sm,
                    backgroundColor: theme.colors.surface
                  }
                ]}
              />
              {nameError != null ? (
                <Text style={[theme.type.label, { color: theme.colors.danger }]}>{nameError}</Text>
              ) : null}
            </View>

            <View
              style={[
                styles.field,
                {
                  borderTopColor: theme.colors.rule,
                  borderTopWidth: theme.rules.hair,
                  borderBottomColor: theme.colors.rule,
                  borderBottomWidth: theme.rules.hair
                }
              ]}
            >
              <Text style={[theme.type.label, { color: theme.colors.text }]}>Notas (opcional)</Text>
              <TextInput
                accessibilityLabel="Notas de la rutina"
                placeholder="Ej: Mantener 1 RIR en todos los compuestos"
                placeholderTextColor={theme.colors.textMuted}
                multiline
                value={notes}
                onChangeText={setNotes}
                onFocus={() => {
                  setFocusedField('notes');
                }}
                onBlur={() => {
                  setFocusedField(null);
                }}
                style={[
                  styles.input,
                  styles.notesInput,
                  theme.type.body,
                  {
                    color: theme.colors.text,
                    borderColor: inputBorder('notes', false),
                    borderWidth: theme.rules.hair,
                    borderRadius: theme.radius.sm,
                    backgroundColor: theme.colors.surface
                  }
                ]}
              />
            </View>
          </View>

          <View style={[styles.section, { borderTopColor: theme.colors.ruleStrong, borderTopWidth: theme.rules.bar }]}>
            <Text
              accessibilityRole="header"
              style={[theme.type.title, styles.sectionTitle, { color: theme.colors.text }]}
            >
              Ejercicios disponibles
            </Text>
            {availableExercises.length === 0 ? (
              <Text style={[theme.type.body, styles.sectionNote, { color: theme.colors.textMuted }]}>
                No hay ejercicios en la biblioteca. Creá ejercicios desde la pestaña Ejercicios para poder componer una
                rutina.
              </Text>
            ) : (
              <View style={styles.listContainer}>
                {availableExercises.map((exercise) => (
                  <View
                    key={exercise.id}
                    style={{ borderTopColor: theme.colors.rule, borderTopWidth: theme.rules.hair }}
                  >
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        handleAddExercise(exercise);
                      }}
                      style={({ pressed, focused }: PressState) => [
                        styles.listRow,
                        {
                          borderRadius: theme.radius.sm,
                          borderWidth: theme.rules.bar,
                          borderColor: focused === true ? theme.colors.focus : 'transparent',
                          backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent'
                        }
                      ]}
                    >
                      <Text style={[theme.type.bodyStrong, styles.rowTitle, { color: theme.colors.text }]}>
                        {exercise.name}
                      </Text>
                      <View style={styles.rowAction}>
                        <Ionicons name="add" size={18} color={theme.colors.text} />
                        <Text style={[theme.type.label, { color: theme.colors.text }]}>Añadir bloque</Text>
                      </View>
                    </Pressable>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* The training sheet: numbered blocks on one bar rule. */}
          <View style={[styles.section, { borderTopColor: theme.colors.ruleStrong, borderTopWidth: theme.rules.bar }]}>
            <Text
              accessibilityRole="header"
              style={[theme.type.title, styles.sectionTitle, { color: theme.colors.text }]}
            >
              Bloques de la rutina
            </Text>
            {selectedBlocks.length === 0 ? (
              <Text style={[theme.type.body, styles.sectionNote, { color: theme.colors.textMuted }]}>
                Agregá ejercicios desde la lista superior. Podés repetir el mismo ejercicio en bloques independientes.
              </Text>
            ) : (
              <View style={styles.listContainer}>
                {selectedBlocks.map((block, index) => (
                  <View
                    key={block.key}
                    style={[styles.blockCard, { borderTopColor: theme.colors.rule, borderTopWidth: theme.rules.hair }]}
                  >
                    <View style={styles.blockHeader}>
                      <Text style={[theme.type.figure, styles.blockIndex, { color: theme.colors.text }]}>
                        {String(index + 1).padStart(2, '0')}
                      </Text>
                      <View style={styles.blockMain}>
                        <View style={styles.blockOrderRow}>
                          <Text style={[theme.type.label, { color: theme.colors.textMuted }]}>Bloque</Text>
                          <Text style={[theme.type.mono, { color: theme.colors.textMuted }]}>{index + 1}</Text>
                        </View>
                        <Text style={[theme.type.bodyStrong, { color: theme.colors.text }]}>{block.exerciseName}</Text>
                      </View>
                    </View>

                    <View style={styles.blockActionsRow}>
                      <InlineActionButton
                        label="Subir"
                        onPress={() => {
                          handleMoveUp(index);
                        }}
                        disabled={index === 0}
                      />
                      <InlineActionButton
                        label="Bajar"
                        onPress={() => {
                          handleMoveDown(index);
                        }}
                        disabled={index === selectedBlocks.length - 1}
                      />
                      <InlineActionButton
                        label="Quitar"
                        danger
                        onPress={() => {
                          handleRemoveExerciseFromRoutine(index);
                        }}
                      />
                    </View>
                  </View>
                ))}

                {isCreateMode ? null : (
                  <View style={[styles.blockActionsRow, { justifyContent: 'center', marginTop: 8 }]}>
                    \
                    <InlineActionButton
                      label="Eliminar Ejercicio de la rutina"
                      danger
                      onPress={() => {
                        handleDeleteExercise(exerciseId);
                      }}
                    />
                  </View>
                )}
              </View>
            )}

            {exercisesError != null ? (
              <Text style={[theme.type.label, styles.sectionNote, { color: theme.colors.danger }]}>
                {exercisesError}
              </Text>
            ) : null}
          </View>

          {saveStatus === 'success' ? (
            <Text style={[theme.type.bodyStrong, { color: theme.colors.success }]}>Rutina guardada correctamente.</Text>
          ) : null}

          {saveStatus === 'error' && saveError != null ? (
            <Text style={[theme.type.bodyStrong, { color: theme.colors.danger }]}>{saveError}</Text>
          ) : null}

          {/* Botón de eliminar rutina solo en modo edición */}
          {isCreateMode ? null : (
            <View style={[styles.blockActionsRow, { justifyContent: 'center', marginTop: 12 }]}>
              \
              <InlineActionButton
                label="Eliminar rutina"
                danger
                onPress={() => {
                  handleDeleteRoutine();
                }}
              />
            </View>
          )}

          <Text style={[theme.type.label, { color: theme.colors.textMuted }]}>
            El orden guardado se copiará igual cuando inicies una sesión desde esta rutina.
          </Text>

          {saveStatus === 'error' && saveError != null ? (
            <Text style={[theme.type.bodyStrong, { color: theme.colors.danger }]}>{saveError}</Text>
          ) : null}

          <View style={styles.actions}>
            <PrimaryButton
              label={saveStatus === 'saving' ? 'Guardando rutina...' : 'Guardar rutina'}
              disabled={saveStatus === 'saving'}
              onPress={() => {
                void handleSave();
              }}
            />

            <Pressable
              accessibilityRole="button"
              onPress={goBackToList}
              style={({ pressed, focused }: PressState) => [
                styles.cancelButton,
                {
                  borderRadius: theme.radius.sm,
                  borderWidth: theme.rules.bar,
                  borderColor: focused === true ? theme.colors.focus : theme.colors.text,
                  backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent'
                }
              ]}
            >
              <Text style={[theme.type.button, { color: theme.colors.text }]}>Cancelar</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </Screen>
  );
}

type InlineActionButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  danger?: boolean;
};

/** Compact bordered control: ink for ordering, danger for removal. Never filled. */
const InlineActionButton = ({
  label,
  onPress,
  disabled = false,
  danger = false
}: InlineActionButtonProps): React.JSX.Element => {
  const { theme } = useTheme();
  const tone = disabled ? theme.colors.textMuted : danger ? theme.colors.danger : theme.colors.text;

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed, focused }: PressState) => [
        styles.inlineButton,
        {
          borderRadius: theme.radius.sm,
          borderWidth: theme.rules.hair,
          borderColor: focused === true ? theme.colors.focus : disabled ? theme.colors.rule : tone,
          backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent'
        }
      ]}
    >
      <Text style={[theme.type.label, { color: tone }]}>{label}</Text>
    </Pressable>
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
  field: {
    gap: 8,
    paddingVertical: 14
  },
  input: {
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  notesInput: {
    minHeight: 96,
    textAlignVertical: 'top'
  },
  section: {
    paddingTop: 8
  },
  sectionTitle: {
    paddingBottom: 12
  },
  sectionNote: {
    paddingBottom: 12
  },
  listContainer: {
    gap: 0
  },
  listRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 6,
    paddingVertical: 8
  },
  rowTitle: {
    flex: 1
  },
  rowAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  blockCard: {
    paddingVertical: 12,
    gap: 10
  },
  blockHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14
  },
  blockIndex: {
    minWidth: 44
  },
  blockMain: {
    flex: 1,
    gap: 2
  },
  blockOrderRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6
  },
  blockActionsRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap'
  },
  inlineButton: {
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 14
  },
  actions: {
    gap: 10
  },
  cancelButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16
  }
});
