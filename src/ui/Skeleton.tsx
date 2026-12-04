import { useEffect } from 'react';
import { type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming
} from 'react-native-reanimated';

import { useTheme } from '@/src/theme';
import { easing, useReducedMotion } from './motion';

export type SkeletonProps = {
  width?: DimensionValue | undefined;
  height?: number | undefined;
  radius?: number | undefined;
  style?: StyleProp<ViewStyle> | undefined;
};

const PULSE_MS = 900;

/** Placeholder block for loading content; pulses only when motion is allowed. Hidden from screen readers. */
export const Skeleton = ({ width = '100%', height = 16, radius, style }: SkeletonProps): React.JSX.Element => {
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (reducedMotion) {
      opacity.set(1);
      return;
    }
    opacity.set(
      withRepeat(
        withTiming(0.5, { duration: PULSE_MS, easing: easing.standard, reduceMotion: ReduceMotion.Never }),
        -1,
        true
      )
    );
    return () => cancelAnimation(opacity);
  }, [reducedMotion, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        { width, height, borderRadius: radius ?? theme.radius.control, backgroundColor: theme.colors.fill },
        animatedStyle,
        style
      ]}
    />
  );
};
