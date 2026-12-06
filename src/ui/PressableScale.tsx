import { useCallback } from 'react';
import {
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { triggerHaptic } from './haptics';
import { timing, useReducedMotion } from './motion';
import { motion, type HapticKind } from './tokens';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type PressableScaleProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle> | undefined;
  /** Haptic fired on press. */
  haptic?: HapticKind | undefined;
  /** Scale on press (default 0.97); reduced motion keeps only the opacity change. */
  pressedScale?: number | undefined;
};

/** Pressable with UI-thread press feedback (scale 0.97 + opacity 0.9, 120 ms) and an optional haptic. */
export const PressableScale = ({
  style,
  haptic,
  pressedScale = motion.press.scale,
  onPressIn,
  onPressOut,
  onPress,
  disabled,
  ...rest
}: PressableScaleProps): React.JSX.Element => {
  const reducedMotion = useReducedMotion();
  const pressed = useSharedValue(0);
  const scaleTarget = reducedMotion ? 1 : pressedScale;

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: 1 - pressed.get() * (1 - motion.press.opacity),
    transform: [{ scale: 1 - pressed.get() * (1 - scaleTarget) }]
  }));

  const handlePressIn = useCallback(
    (event: GestureResponderEvent) => {
      pressed.set(withTiming(1, timing('press')));
      onPressIn?.(event);
    },
    [onPressIn, pressed]
  );
  const handlePressOut = useCallback(
    (event: GestureResponderEvent) => {
      pressed.set(withTiming(0, timing('press')));
      onPressOut?.(event);
    },
    [onPressOut, pressed]
  );
  const handlePress = useCallback(
    (event: GestureResponderEvent) => {
      if (haptic != null) triggerHaptic(haptic);
      onPress?.(event);
    },
    [haptic, onPress]
  );

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={onPress != null ? handlePress : undefined}
      style={[style, animatedStyle]}
    />
  );
};
