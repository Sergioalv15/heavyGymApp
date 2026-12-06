/** WCAG 2.x contrast helpers for #RRGGBB and rgba() tokens (rgba is composited over the background first). */

type Rgb = { r: number; g: number; b: number; a: number };

const parseColor = (value: string): Rgb => {
  const hex = /^#([0-9a-f]{6})$/i.exec(value.trim());
  if (hex?.[1] != null) {
    const n = parseInt(hex[1], 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: 1 };
  }
  const rgba = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(value.trim());
  if (rgba != null) {
    return {
      r: Number(rgba[1]),
      g: Number(rgba[2]),
      b: Number(rgba[3]),
      a: rgba[4] == null ? 1 : Number(rgba[4])
    };
  }
  throw new Error(`Unsupported colour: ${value}`);
};

const composite = (fg: Rgb, bg: Rgb): Rgb => ({
  r: fg.r * fg.a + bg.r * (1 - fg.a),
  g: fg.g * fg.a + bg.g * (1 - fg.a),
  b: fg.b * fg.a + bg.b * (1 - fg.a),
  a: 1
});

const channel = (c: number): number => {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

/** Relative luminance of an opaque colour. */
export const relativeLuminance = (color: string): number => {
  const { r, g, b } = parseColor(color);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};

/** WCAG contrast ratio (1–21) of `foreground` over an opaque `background`. */
export const contrastRatio = (foreground: string, background: string): number => {
  const bg = parseColor(background);
  const fg = composite(parseColor(foreground), bg);
  const toHex = (c: Rgb) => `#${[c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
  const l1 = relativeLuminance(toHex(fg));
  const l2 = relativeLuminance(toHex(bg));
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
};
