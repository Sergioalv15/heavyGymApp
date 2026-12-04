import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import { Card, EmptyState, PrimaryButton, Screen } from '@/src/components/AppUi';
import { MUSCLE_GROUPS, type MuscleGroupValue } from '@/src/constants/muscleGroups';
import { createGymRepository } from '@/src/db/gymRepository';
import { useTheme } from '@/src/theme';

type ReturnTo = 'tab' | 'browser';

const resolveReturnTo = (value: string | string[] | undefined): ReturnTo => {
  if (value === 'browser') {
    return 'browser';
  }
  return 'tab';
};

const resolveBackPath = (returnTo: ReturnTo): '/(tabs)/exercises' | '/exercises/browser?returnTo=tab' => {
  if (returnTo === 'browser') {
    return '/exercises/browser?returnTo=tab';
  }
  return '/(tabs)/exercises';
};

export default function ExerciseFormScreen(): React.JSX.Element {
  const db = useSQLiteContext();
  const repository = useMemo(() => createGymRepository(db), [db]);
  const router = useRouter();
  const { theme } = useTheme();
  const params = useLocalSearchParams<{ exerciseId?: string; returnTo?: string | string[] }>();

  const rawExerciseId = params.exerciseId ?? 'new';
  const isCreateMode = rawExerciseId === 'new';
  const exerciseId = isCreateMode ? null : Number(rawExerciseId);

  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroupValue | null>(null);

  const [nameError, setNameError] = useState<string | null>(null);
  const [muscleGroupError, setMuscleGroupError] = useState<string | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);

  const returnTo = resolveReturnTo(params.returnTo);

  const loadExercise = useCallback(async () => {
    if (isCreateMode) {
      setStatus('ready');
      return;
    }

    if (exerciseId == null || Number.isNaN(exerciseId)) {
      setStatus('error');
      return;
    }

    try {
      setStatus('loading');
      const exercise = await repository.getExerciseById(exerciseId);
      if (exercise == null) {
        setStatus('error');
        return;
      }

      setName(exercise.name);
      setNotes(exercise.notes ?? '');
      setMuscleGroup((exercise.muscleGroup as MuscleGroupValue | null) ?? null);
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, [exerciseId, isCreateMode, repository]);

  useEffect(() => {
    void loadExercise();
  }, [loadExercise]);

  const validate = (): boolean => {
    let valid = true;

    if (name.trim().length === 0) {
      setNameError('El nombre es obligatorio.');
      valid = false;
    } else {
      setNameError(null);
    }

    if (muscleGroup == null) {
      setMuscleGroupError('El grupo muscular principal es obligatorio.');
      valid = false;
    } else {
      setMuscleGroupError(null);
    }

    return valid;
  };

  const handleSave = async (): Promise<void> => {
    if (!validate()) {
      return;
    }

    try {
      setSaveStatus('saving');
      setSaveError(null);

      const payload = {
        name,
        notes,
        muscleGroup,
        ...(exerciseId != null ? { exerciseId } : {})
      };

      await repository.saveExercise(payload);

      setSaveStatus('success');
      setTimeout(() => {
        router.replace(resolveBackPath(returnTo));
      }, 350);
    } catch {
      setSaveStatus('error');
      setSaveError('No pudimos guardar el ejercicio. Reintentá en unos segundos.');
    }
  };

  const handleDel = async (id: number | null): Promise<void> => {
    if (id == null) {
      return;
    }
    if (!confirm('¿Estás seguro de que deseas eliminar este ejercicio? Esta acción no se puede deshacer.')) {
      return;
    }
    try {
      setStatus('error');
      setTimeout(() => {
        setStatus('ready');
      }, 500);
      await repository.deleteExercise(id);
      setTimeout(() => {
        router.replace(resolveBackPath(returnTo));
      }, 350);
    } catch (error) {
      setStatus('error');
      setSaveError(error instanceof Error ? error.message : 'Error al eliminar ejercicio');
      setTimeout(() => {
        setStatus('ready');
      }, 500);
    }
  };

  return (
    <Screen testID="exercise-form-screen">
      {status === 'loading' ? (
        <Card>
          <Text style={[styles.helperText, { color: theme.colors.textMuted }]}>Cargando datos del ejercicio...</Text>
        </Card>
      ) : null}

      {status === 'error' ? (
        <EmptyState
          title="No pudimos abrir este ejercicio"
          description="Verificá que el ejercicio exista y volvé a intentarlo desde la biblioteca."
          actionLabel="Volver"
          onActionPress={() => {
            router.replace(resolveBackPath(returnTo));
          }}
        />
      ) : null}

      {status === 'ready' ? (
        <ScrollView contentContainerStyle={styles.contentContainer}>
          <Card title={isCreateMode ? 'Crear ejercicio' : 'Editar ejercicio'}>
            <Text style={[styles.label, { color: theme.colors.text }]}>Nombre *</Text>
            <TextInput
              accessibilityLabel="Nombre del ejercicio"
              placeholder="Ej: Press banca"
              placeholderTextColor={theme.colors.textMuted}
              value={name}
              onChangeText={setName}
              style={[
                styles.input,
                {
                  color: theme.colors.text,
                  borderColor: nameError != null ? theme.colors.danger : theme.colors.border,
                  backgroundColor: theme.colors.background
                }
              ]}
            />
            {nameError != null ? (
              <Text style={[styles.errorText, { color: theme.colors.danger }]}>{nameError}</Text>
            ) : null}

            <Text style={[styles.label, { color: theme.colors.text }]}>Grupo muscular principal *</Text>
            <View style={styles.muscleGroupGrid}>
              {MUSCLE_GROUPS.map((option) => {
                const selected = muscleGroup === option.value;
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="button"
                    onPress={() => {
                      setMuscleGroup(option.value);
                    }}
                    style={({ pressed }) => [
                      styles.muscleChip,
                      {
                        backgroundColor: selected ? theme.colors.surfaceMuted : theme.colors.background,
                        borderColor: selected ? theme.colors.primary : theme.colors.border,
                        opacity: pressed ? 0.85 : 1
                      }
                    ]}
                  >
                    <Text
                      style={[styles.muscleChipText, { color: selected ? theme.colors.primary : theme.colors.text }]}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {muscleGroupError != null ? (
              <Text style={[styles.errorText, { color: theme.colors.danger }]}>{muscleGroupError}</Text>
            ) : null}

            <Text style={[styles.label, { color: theme.colors.text }]}>Notas (opcional)</Text>
            <TextInput
              accessibilityLabel="Notas del ejercicio"
              placeholder="Ej: Mantener escápulas retraídas"
              placeholderTextColor={theme.colors.textMuted}
              multiline
              value={notes}
              onChangeText={setNotes}
              style={[
                styles.input,
                styles.notesInput,
                {
                  color: theme.colors.text,
                  borderColor: theme.colors.border,
                  backgroundColor: theme.colors.background
                }
              ]}
            />

            {saveStatus === 'success' ? (
              <Text style={[styles.successText, { color: theme.colors.success }]}>
                Ejercicio guardado correctamente.
              </Text>
            ) : null}

            {saveStatus === 'error' && saveError != null ? (
              <Text style={[styles.errorText, { color: theme.colors.danger }]}>{saveError}</Text>
            ) : null}

            <PrimaryButton
              label={saveStatus === 'saving' ? 'Guardando...' : 'Guardar ejercicio'}
              disabled={saveStatus === 'saving'}
              onPress={() => {
                void handleSave();
              }}
            />

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                router.replace(resolveBackPath(returnTo));
              }}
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

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                void handleDel(exerciseId);
              }}
              style={({ pressed }) => [
                styles.cancelButton,
                {
                  backgroundColor: theme.colors.primary,
                  opacity: pressed ? 0.85 : 1
                }
              ]}
            >
              <Text style={[styles.cancelText, { color: theme.colors.onPrimary }]}>Eliminar Ejercicio</Text>
            </Pressable>
          </Card>
        </ScrollView>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  contentContainer: {
    paddingBottom: 24
  },
  helperText: {
    fontSize: 14,
    lineHeight: 20
  },
  label: {
    fontSize: 15,
    fontWeight: '700'
  },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16
  },
  notesInput: {
    minHeight: 110,
    textAlignVertical: 'top'
  },
  muscleGroupGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6
  },
  muscleChip: {
    minHeight: 36,
    borderWidth: 1,
    borderRadius: 10,
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  muscleChipText: {
    fontSize: 13,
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
