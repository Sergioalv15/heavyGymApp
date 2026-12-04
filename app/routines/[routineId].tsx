import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import { Card, EmptyState, PrimaryButton, Screen } from '@/src/components/AppUi';
import { createGymRepository, type ExerciseRecord, type RoutineRecord } from '@/src/db/gymRepository';
import { useTheme } from '@/src/theme';

type SelectedRoutineBlock = {
  key: string;
  exerciseId: number;
  exerciseName: string;
};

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

  const goBackToList = useCallback(() => {
    router.replace('/(tabs)/routines');
  }, [router]);

  const hydrateFromRoutine = useCallback((routine: RoutineRecord): void => {
    setName(routine.name);
    setNotes(routine.notes ?? '');
    setSelectedBlocks(
      routine.exercises.map((exercise) => buildBlock(exercise.exerciseId, exercise.exerciseName))
    );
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
    if (!confirm('¿Estás seguro de que deseas eliminar este ejercicio de la rutina? Esta acción no se puede deshacer.')) {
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

  return (
    <Screen testID="routine-form-screen">
      {status === 'loading' ? (
        <Card>
          <Text style={[styles.helperText, { color: theme.colors.textMuted }]}>Cargando formulario de rutina...</Text>
        </Card>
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
        <ScrollView contentContainerStyle={styles.contentContainer}>
          <Text style={[styles.label, { color: theme.colors.text }]}>{isCreateMode ? 'Crear rutina' : 'Editar rutina'}</Text>
          <View style={styles.formSection}>
            <Text style={[styles.label, { color: theme.colors.text }]}>Nombre de rutina *</Text>
            <TextInput
              accessibilityLabel="Nombre de la rutina"
              placeholder="Ej: Push A"
              placeholderTextColor={theme.colors.textMuted}
              value={name}
              onChangeText={setName}
              style={[
                styles.input,
                {
                  color: theme.colors.text,
                  borderBottomColor: nameError != null ? theme.colors.danger : theme.colors.border,
                  borderBottomWidth: 1
                }
              ]}
            />
            {nameError != null ? <Text style={[styles.errorText, { color: theme.colors.danger }]}>{nameError}</Text> : null}

            <Text style={[styles.label, { color: theme.colors.text }]}>Notas (opcional)</Text>
            <TextInput
              accessibilityLabel="Notas de la rutina"
              placeholder="Ej: Mantener 1 RIR en todos los compuestos"
              placeholderTextColor={theme.colors.textMuted}
              multiline
              value={notes}
              onChangeText={setNotes}
              style={[
                styles.input,
                styles.notesInput,
                {
                  color: theme.colors.text,
                  borderBottomColor: theme.colors.border,
                  borderBottomWidth: 1
                }
              ]}
            />
          </View>

          <Text style={[styles.label, { color: theme.colors.text }]}>Ejercicios disponibles</Text>
          {availableExercises.length === 0 ? (
            <Text style={[styles.helperText, { color: theme.colors.textMuted }]}>
              No hay ejercicios en la biblioteca. Creá ejercicios desde la pestaña Ejercicios para poder componer una rutina.
            </Text>
          ) : (
            <View style={styles.listContainer}>
              {availableExercises.map((exercise) => (
                <Pressable
                  key={exercise.id}
                  accessibilityRole="button"
                  onPress={() => {
                    handleAddExercise(exercise);
                  }}
                  style={({ pressed }) => [
                    styles.listRow,
                    { opacity: pressed ? 0.85 : 1 }
                  ]}
                >
                  <Text style={[styles.rowTitle, { color: theme.colors.text }]}>{exercise.name}</Text>
                  <Text style={[styles.rowAction, { color: theme.colors.primary }]}>Añadir bloque</Text>
                </Pressable>
              ))}
            </View>
          )}

          <Text style={[styles.label, { color: theme.colors.text }]}>Bloques de la rutina</Text>
          {selectedBlocks.length === 0 ? (
            <Text style={[styles.helperText, { color: theme.colors.textMuted }]}>
              Agregá ejercicios desde la lista superior. Podés repetir el mismo ejercicio en bloques independientes.
            </Text>
          ) : (
            <View style={styles.listContainer}>
              {selectedBlocks.map((block, index) => (
                <View
                  key={block.key}
                  style={styles.blockCard}
                >
                  <Text style={[styles.blockOrder, { color: theme.colors.textMuted }]}>Bloque {index + 1}</Text>
                  <Text style={[styles.blockName, { color: theme.colors.text }]}>{block.exerciseName}</Text>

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
              <View style={[styles.blockActionsRow, { justifyContent: 'center', marginTop: 8 }]}>\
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

          {exercisesError != null ? <Text style={[styles.errorText, { color: theme.colors.danger }]}>{exercisesError}</Text> : null}

          {saveStatus === 'success' ? (
            <Text style={[styles.successText, { color: theme.colors.success }]}>Rutina guardada correctamente.</Text>
          ) : null}

          {saveStatus === 'error' && saveError != null ? (
            <Text style={[styles.errorText, { color: theme.colors.danger }]}>{saveError}</Text>
          ) : null}

          {/* Botón de eliminar rutina solo en modo edición */}
          {isCreateMode ? null : (
            <View style={[styles.blockActionsRow, { justifyContent: 'center', marginTop: 12 }]}>\
              <InlineActionButton
                label="Eliminar rutina"
                danger
                onPress={() => {
                  handleDeleteRoutine();
                }}
              />
            </View>
          )}

          <Text style={[styles.helperText, { color: theme.colors.textMuted }]}>El orden guardado se copiará igual cuando inicies una sesión desde esta rutina.</Text>

          {saveStatus === 'error' && saveError != null ? (
            <Text style={[styles.errorText, { color: theme.colors.danger }]}>{saveError}</Text>
          ) : null}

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
              style={({ pressed }) => [
                styles.cancelButton,
                {
                  backgroundColor: theme.colors.primary,
                  opacity: pressed ? 0.85 : 1
                }
              ]}
          >
            <Text style={[styles.cancelText, { color: theme.colors.onPrimary }]}>Cancelar</Text>
          </Pressable>
        </ScrollView>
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

const InlineActionButton = ({ label, onPress, disabled = false, danger = false }: InlineActionButtonProps): React.JSX.Element => {
  const { theme } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.inlineButton,
        {
          backgroundColor: danger ? theme.colors.danger : theme.colors.primary,
          opacity: disabled ? 0.45 : pressed ? 0.85 : 1
        }
      ]}
    >
      <Text style={[styles.inlineButtonText, { color: theme.colors.onPrimary }]}>{label}</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  contentContainer: {
    paddingBottom: 24,
    gap: 10
  },
  formSection: {
    gap: 8
  },
  helperText: {
    fontSize: 14,
    lineHeight: 21
  },
  label: {
    fontSize: 15,
    fontWeight: '700'
  },
  input: {
    minHeight: 46,
    paddingHorizontal: 4,
    paddingVertical: 10,
    fontSize: 16
  },
  notesInput: {
    minHeight: 96,
    textAlignVertical: 'top'
  },
  listContainer: {
    gap: 8
  },
  listRow: {
    minHeight: 48,
    paddingHorizontal: 4,
    paddingVertical: 10,
    justifyContent: 'center',
    gap: 4
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '700'
  },
  rowAction: {
    fontSize: 13,
    fontWeight: '700'
  },
  blockCard: {
    paddingVertical: 8,
    gap: 8
  },
  blockOrder: {
    fontSize: 13,
    fontWeight: '600'
  },
  blockName: {
    fontSize: 16,
    fontWeight: '700'
  },
  blockActionsRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap'
  },
  inlineButton: {
    minHeight: 38,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  inlineButtonText: {
    fontSize: 14,
    fontWeight: '700'
  },
  errorText: {
    fontSize: 14,
    fontWeight: '700'
  },
  successText: {
    fontSize: 14,
    fontWeight: '700'
  },
  cancelButton: {
    minHeight: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '700'
  }
});
