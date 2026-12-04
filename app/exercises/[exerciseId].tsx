import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import { EmptyState, PrimaryButton, Screen } from '@/src/components/AppUi';
import { MUSCLE_GROUPS, type MuscleGroupValue } from '@/src/constants/muscleGroups';
import { createGymRepository } from '@/src/db/gymRepository';
import { useTheme } from '@/src/theme';
import { confirmAsync } from '@/src/utils/confirm';

type ReturnTo = 'tab' | 'browser';

type PressState = { pressed: boolean; focused?: boolean };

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
  const [deleteStatus, setDeleteStatus] = useState<'idle' | 'deleting' | 'error'>('idle');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [focusedField, setFocusedField] = useState<'name' | 'notes' | null>(null);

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
    const confirmed = await confirmAsync({
      title: 'Eliminar ejercicio',
      message: '¿Estás seguro de que deseas eliminar este ejercicio? Esta acción no se puede deshacer.',
      confirmLabel: 'Eliminar',
      cancelLabel: 'Cancelar',
      destructive: true
    });
    if (!confirmed) {
      return;
    }
    try {
      setDeleteStatus('deleting');
      setDeleteError(null);
      await repository.deleteExercise(id);
      setDeleteStatus('idle');
      setTimeout(() => {
        router.replace(resolveBackPath(returnTo));
      }, 350);
    } catch (error) {
      setDeleteStatus('error');
      setDeleteError(error instanceof Error ? error.message : 'Error al eliminar ejercicio');
    }
  };

  const inputBorder = (field: 'name' | 'notes', hasError: boolean): string => {
    if (focusedField === field) {
      return theme.colors.focus;
    }
    return hasError ? theme.colors.danger : theme.colors.border;
  };

  return (
    <Screen testID="exercise-form-screen">
      {status === 'loading' ? (
        <Text style={[theme.type.body, { color: theme.colors.textMuted }]}>Cargando datos del ejercicio...</Text>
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
        <View style={styles.contentContainer}>
          <Text accessibilityRole="header" style={[theme.type.display, styles.heading, { color: theme.colors.text }]}>
            {isCreateMode ? 'Crear ejercicio' : 'Editar ejercicio'}
          </Text>

          {/* The form as a ruled sheet: bar rule opens it, hairlines part the fields. */}
          <View style={[styles.form, { borderTopColor: theme.colors.ruleStrong, borderTopWidth: theme.rules.bar }]}>
            <View style={styles.field}>
              <Text style={[theme.type.label, { color: theme.colors.text }]}>Nombre *</Text>
              <TextInput
                accessibilityLabel="Nombre del ejercicio"
                placeholder="Ej: Press banca"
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

            <View style={[styles.field, { borderTopColor: theme.colors.rule, borderTopWidth: theme.rules.hair }]}>
              <Text style={[theme.type.label, { color: theme.colors.text }]}>Grupo muscular principal *</Text>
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
                      style={({ pressed, focused }: PressState) => [
                        styles.muscleChip,
                        {
                          borderRadius: theme.radius.sm,
                          borderWidth: theme.rules.hair,
                          borderColor:
                            focused === true
                              ? theme.colors.focus
                              : selected
                                ? theme.colors.onPrimary
                                : theme.colors.border,
                          backgroundColor: selected
                            ? theme.colors.primary
                            : pressed
                              ? theme.colors.surfaceMuted
                              : 'transparent'
                        }
                      ]}
                    >
                      <Text
                        style={[theme.type.label, { color: selected ? theme.colors.onPrimary : theme.colors.text }]}
                      >
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {muscleGroupError != null ? (
                <Text style={[theme.type.label, { color: theme.colors.danger }]}>{muscleGroupError}</Text>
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
                accessibilityLabel="Notas del ejercicio"
                placeholder="Ej: Mantener escápulas retraídas"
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

          {saveStatus === 'success' ? (
            <Text style={[theme.type.bodyStrong, { color: theme.colors.success }]}>
              Ejercicio guardado correctamente.
            </Text>
          ) : null}

          {saveStatus === 'error' && saveError != null ? (
            <Text style={[theme.type.bodyStrong, { color: theme.colors.danger }]}>{saveError}</Text>
          ) : null}

          {deleteStatus === 'error' && deleteError != null ? (
            <Text style={[theme.type.bodyStrong, { color: theme.colors.danger }]}>{deleteError}</Text>
          ) : null}

          <View style={styles.actions}>
            <PrimaryButton
              label={saveStatus === 'saving' ? 'Guardando...' : 'Guardar ejercicio'}
              disabled={saveStatus === 'saving'}
              onPress={() => {
                void handleSave();
              }}
            />

            <OutlineButton
              label="Cancelar"
              onPress={() => {
                router.replace(resolveBackPath(returnTo));
              }}
            />

            {isCreateMode ? null : (
              <OutlineButton
                label={deleteStatus === 'deleting' ? 'Eliminando...' : 'Eliminar Ejercicio'}
                destructive
                onPress={() => {
                  if (deleteStatus === 'deleting') {
                    return;
                  }
                  void handleDel(exerciseId);
                }}
              />
            )}
          </View>
        </View>
      ) : null}
    </Screen>
  );
}

type OutlineButtonProps = {
  label: string;
  onPress: () => void;
  destructive?: boolean;
};

/** Bordered 2px control: ink for the secondary action, danger for the destructive one. Never filled. */
const OutlineButton = ({ label, onPress, destructive = false }: OutlineButtonProps): React.JSX.Element => {
  const { theme } = useTheme();
  const tone = destructive ? theme.colors.danger : theme.colors.text;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed, focused }: PressState) => [
        styles.outlineButton,
        {
          borderRadius: theme.radius.sm,
          borderWidth: theme.rules.bar,
          borderColor: focused === true ? theme.colors.focus : tone,
          backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent'
        }
      ]}
    >
      <Text style={[theme.type.button, { color: tone }]}>{label}</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  contentContainer: {
    gap: 16,
    paddingBottom: 24
  },
  heading: {
    paddingTop: 8
  },
  form: {
    gap: 0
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
    minHeight: 110,
    textAlignVertical: 'top'
  },
  muscleGroupGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6
  },
  muscleChip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12
  },
  actions: {
    gap: 10
  },
  outlineButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16
  }
});
