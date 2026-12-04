import { contrastRatio } from './contrast';
import { palettes, radius, space, motion, typeScale, size } from './tokens';

const AA = 4.5;

describe('contrastRatio', () => {
  it('da 21:1 para negro sobre blanco y 1:1 para colores iguales', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
    expect(contrastRatio('#FF6A1F', '#FF6A1F')).toBeCloseTo(1, 5);
  });

  it('compone colores rgba sobre el fondo antes de medir', () => {
    // 0.08 white over near-black stays near-black: low contrast, but defined.
    expect(contrastRatio('rgba(255,255,255,0.08)', '#0B0B0C')).toBeLessThan(1.5);
  });
});

describe.each(['dark', 'light'] as const)('paleta %s', (scheme) => {
  const c = palettes[scheme];

  it.each(['background', 'surface', 'surfaceRaised'] as const)('text y textSecondary sobre %s ≥ 4.5:1', (bg) => {
    expect(contrastRatio(c.text, c[bg])).toBeGreaterThanOrEqual(AA);
    expect(contrastRatio(c.textSecondary, c[bg])).toBeGreaterThanOrEqual(AA);
  });

  it('danger sobre surface ≥ 4.5:1 (filas y botones destructivos)', () => {
    expect(contrastRatio(c.danger, c.surface)).toBeGreaterThanOrEqual(AA);
    expect(contrastRatio(c.danger, c.surfaceRaised)).toBeGreaterThanOrEqual(AA);
  });
});

describe('acento', () => {
  it('onAccent sobre accent ≥ 4.5:1 en oscuro', () => {
    expect(contrastRatio(palettes.dark.onAccent, palettes.dark.accent)).toBeGreaterThanOrEqual(AA);
  });

  it('onAccent sobre accent ≥ 3:1 en claro (valor del brief; componente UI / texto grande)', () => {
    expect(contrastRatio(palettes.light.onAccent, palettes.light.accent)).toBeGreaterThanOrEqual(3);
  });
});

describe('escalas', () => {
  it('sigue el brief: 4pt, radios, movimiento y tipo de sistema', () => {
    expect([space.xxs, space.xs, space.sm, space.md, space.lg, space.xl, space.xxl, space.xxxl]).toEqual([
      4, 8, 12, 16, 20, 24, 32, 40
    ]);
    expect(space.gutter).toBe(16);
    expect(size.hit).toBeGreaterThanOrEqual(44);
    expect(size.rowMin).toBe(52);
    expect(radius).toMatchObject({ control: 8, group: 12, input: 12, surface: 16, sheet: 24 });
    expect(motion.duration).toEqual({ press: 120, state: 200, enter: 280 });
    expect(motion.spring).toMatchObject({ damping: 20, stiffness: 260 });
    expect(typeScale.largeTitle).toMatchObject({ fontSize: 32, lineHeight: 38, fontWeight: '700' });
    expect(typeScale.caption).toMatchObject({ fontSize: 12, lineHeight: 16, fontWeight: '500' });
    for (const style of Object.values(typeScale)) {
      expect(style.fontFamily).toBeUndefined();
      expect(style.textTransform).toBeUndefined();
      expect(style.letterSpacing).toBeUndefined();
    }
  });
});
