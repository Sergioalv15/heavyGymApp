# Heavy — design system

Synced from `src/ui/tokens.ts` (single source of truth). Platform system font (SF Pro / Roboto), dark palette by default. Numbers always use tabular figures. No uppercase, no letter-spacing.

## Colors — dark (default)

| Token           | Value                    | Usage                                                    | Source             |
| --------------- | ------------------------ | -------------------------------------------------------- | ------------------ |
| `background`    | `#0B0B0C`                | Screen background                                        | `src/ui/tokens.ts` |
| `surface`       | `#161618`                | Grouped lists, cards                                     | `src/ui/tokens.ts` |
| `surfaceRaised` | `#1F1F22`                | Sheets, raised surfaces                                  | `src/ui/tokens.ts` |
| `fill`          | `#26262A`                | Inputs and controls                                      | `src/ui/tokens.ts` |
| `separator`     | `rgba(255,255,255,0.08)` | Hairlines                                                | `src/ui/tokens.ts` |
| `text`          | `#F5F5F7`                | Primary text                                             | `src/ui/tokens.ts` |
| `textSecondary` | `#A1A1A6`                | Secondary text                                           | `src/ui/tokens.ts` |
| `textTertiary`  | `#6E6E73`                | Placeholders, disabled, meta (not body copy)             | `src/ui/tokens.ts` |
| `accent`        | `#FF6A1F`                | Primary action, selection, progress, completed sets only | `src/ui/tokens.ts` |
| `onAccent`      | `#0B0B0C`                | Text on accent                                           | `src/ui/tokens.ts` |
| `accentSubtle`  | `rgba(255,106,31,0.14)`  | Accent tint backgrounds                                  | `src/ui/tokens.ts` |
| `success`       | `#30D158`                | Success                                                  | `src/ui/tokens.ts` |
| `danger`        | `#FF453A`                | Destructive, errors                                      | `src/ui/tokens.ts` |
| `warning`       | `#FFD60A`                | Warnings                                                 | `src/ui/tokens.ts` |
| `scrim`         | `rgba(0,0,0,0.5)`        | Sheet/dialog scrim                                       | `src/ui/tokens.ts` |

## Colors — light

| Token           | Value     | Source             |
| --------------- | --------- | ------------------ |
| `background`    | `#F2F2F7` | `src/ui/tokens.ts` |
| `surface`       | `#FFFFFF` | `src/ui/tokens.ts` |
| `fill`          | `#E9E9EE` | `src/ui/tokens.ts` |
| `text`          | `#111113` | `src/ui/tokens.ts` |
| `textSecondary` | `#6B6B70` | `src/ui/tokens.ts` |
| `textTertiary`  | `#9A9AA0` | `src/ui/tokens.ts` |
| `accent`        | `#C2410C` | `src/ui/tokens.ts` |
| `danger`        | `#D70015` | `src/ui/tokens.ts` |

## Typography

| Token        | Value       | Source             |
| ------------ | ----------- | ------------------ |
| `largeTitle` | `32/38 700` | `src/ui/tokens.ts` |
| `title1`     | `24/30 700` | `src/ui/tokens.ts` |
| `title2`     | `20/26 600` | `src/ui/tokens.ts` |
| `headline`   | `17/22 600` | `src/ui/tokens.ts` |
| `body`       | `17/22 400` | `src/ui/tokens.ts` |
| `callout`    | `15/20 400` | `src/ui/tokens.ts` |
| `subhead`    | `15/20 500` | `src/ui/tokens.ts` |
| `footnote`   | `13/18 400` | `src/ui/tokens.ts` |
| `caption`    | `12/16 500` | `src/ui/tokens.ts` |

## Spacing (4pt)

| Token    | Value | Source             |
| -------- | ----- | ------------------ |
| `xxs`    | `4`   | `src/ui/tokens.ts` |
| `xs`     | `8`   | `src/ui/tokens.ts` |
| `sm`     | `12`  | `src/ui/tokens.ts` |
| `md`     | `16`  | `src/ui/tokens.ts` |
| `lg`     | `20`  | `src/ui/tokens.ts` |
| `xl`     | `24`  | `src/ui/tokens.ts` |
| `xxl`    | `32`  | `src/ui/tokens.ts` |
| `xxxl`   | `40`  | `src/ui/tokens.ts` |
| `gutter` | `16`  | `src/ui/tokens.ts` |

## Radius

| Token     | Value | Source             |
| --------- | ----- | ------------------ |
| `control` | `8`   | `src/ui/tokens.ts` |
| `group`   | `12`  | `src/ui/tokens.ts` |
| `input`   | `12`  | `src/ui/tokens.ts` |
| `surface` | `16`  | `src/ui/tokens.ts` |
| `sheet`   | `24`  | `src/ui/tokens.ts` |
| `pill`    | `999` | `src/ui/tokens.ts` |

## Sizes and shadow

| Token             | Value                            | Source             |
| ----------------- | -------------------------------- | ------------------ |
| `hit`             | `44`                             | `src/ui/tokens.ts` |
| `rowMin`          | `52`                             | `src/ui/tokens.ts` |
| `button.md`       | `50`                             | `src/ui/tokens.ts` |
| `elevation.sheet` | `0px -4px 24px rgba(0,0,0,0.28)` | `src/ui/tokens.ts` |

## Component rules

- Set table (`src/features/session/SessionSetRow.tsx`): columns Serie (36) | kg | Reps | RIR | ✓ (44), gap 8, row height 50. Values in `body` tabular; empty values show `textTertiary` placeholders ("kg", "reps", "RIR"). A completed set paints its index and ✓ in `accent`.
- Buttons: primary (accent fill, onAccent label), secondary (fill), tertiary (text only), destructive (danger).
- Grouped inset lists on `surface`, radius 12, no nested surfaces, no shadows except the bottom sheet.
- Motion 120/200/280 ms; reduced motion respected.
