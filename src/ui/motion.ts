/** Reanimated motion helpers built from tokens.motion: Easing.bezier curves, timing/spring configs and reduced-motion hook. */
import {
  Easing,
  ReduceMotion,
  useReducedMotion,
  type WithSpringConfig,
  type WithTimingConfig
} from 'react-native-reanimated';

import { motion } from './tokens';

export { useReducedMotion };

export const easing = {
  /** bezier(0.2, 0, 0, 1) — enter / state changes. */
  standard: Easing.bezier(...motion.bezier.standard),
  /** bezier(0.4, 0, 1, 1) — exits. */
  exit: Easing.bezier(...motion.bezier.exit)
} as const;

type DurationKey = keyof typeof motion.duration;

/** Timing config for a token duration; `exit` picks the exit curve. Callers gate on useReducedMotion themselves. */
export const timing = (duration: DurationKey, curve: keyof typeof easing = 'standard'): WithTimingConfig => ({
  duration: motion.duration[duration],
  easing: easing[curve],
  reduceMotion: ReduceMotion.Never
});

/** Spring for sheets and drag release. */
export const sheetSpring: WithSpringConfig = { ...motion.spring, reduceMotion: ReduceMotion.Never };
