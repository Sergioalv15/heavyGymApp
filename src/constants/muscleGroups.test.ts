import { MUSCLE_GROUPS, getMuscleGroupLabel } from './muscleGroups';

describe('muscleGroups', () => {
  describe('MUSCLE_GROUPS catálogo', () => {
    it('contiene 11 grupos como base estable', () => {
      expect(MUSCLE_GROUPS).toHaveLength(11);
    });

    it('todos los items tienen value y label no vacíos', () => {
      for (const option of MUSCLE_GROUPS) {
        expect(option.value).toBeTruthy();
        expect(option.label).toBeTruthy();
      }
    });

    it('no tiene values duplicados', () => {
      const values = MUSCLE_GROUPS.map((option) => option.value);
      const unique = new Set(values);
      expect(unique.size).toBe(values.length);
    });
  });

  describe('getMuscleGroupLabel', () => {
    it('devuelve "Sin grupo" para valores nulos / vacíos', () => {
      expect(getMuscleGroupLabel(null)).toBe('Sin grupo');
      expect(getMuscleGroupLabel(undefined)).toBe('Sin grupo');
      expect(getMuscleGroupLabel('')).toBe('Sin grupo');
      expect(getMuscleGroupLabel('   ')).toBe('Sin grupo');
    });

    it('devuelve la etiqueta correcta para values conocidos', () => {
      expect(getMuscleGroupLabel('pecho')).toBe('Pecho');
      expect(getMuscleGroupLabel('biceps')).toBe('Bíceps');
      expect(getMuscleGroupLabel('full_body')).toBe('Cuerpo completo');
    });

    it('devuelve el value original cuando no matchea ningún grupo', () => {
      expect(getMuscleGroupLabel('unknown')).toBe('unknown');
    });
  });
});
