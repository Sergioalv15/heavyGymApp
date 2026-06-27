export type MuscleGroupValue =
  | 'pecho'
  | 'espalda'
  | 'hombros'
  | 'biceps'
  | 'triceps'
  | 'cuadriceps'
  | 'isquios'
  | 'gluteos'
  | 'gemelos'
  | 'core'
  | 'full_body';

export type MuscleGroupOption = {
  value: MuscleGroupValue;
  label: string;
};

export const MUSCLE_GROUPS: readonly MuscleGroupOption[] = [
  { value: 'pecho', label: 'Pecho' },
  { value: 'espalda', label: 'Espalda' },
  { value: 'hombros', label: 'Hombros' },
  { value: 'biceps', label: 'Bíceps' },
  { value: 'triceps', label: 'Tríceps' },
  { value: 'cuadriceps', label: 'Cuádriceps' },
  { value: 'isquios', label: 'Isquiosurales' },
  { value: 'gluteos', label: 'Glúteos' },
  { value: 'gemelos', label: 'Gemelos' },
  { value: 'core', label: 'Core' },
  { value: 'full_body', label: 'Cuerpo completo' }
] as const;

const muscleGroupLabelMap: Record<MuscleGroupValue, string> = MUSCLE_GROUPS.reduce(
  (accumulator, option) => ({
    ...accumulator,
    [option.value]: option.label
  }),
  {} as Record<MuscleGroupValue, string>
);

export const getMuscleGroupLabel = (value: string | null | undefined): string => {
  if (value == null || value.trim().length === 0) {
    return 'Sin grupo';
  }

  const normalizedValue = value.trim() as MuscleGroupValue;
  return muscleGroupLabelMap[normalizedValue] ?? value;
};
