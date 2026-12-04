import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useTheme } from '@/src/theme';
import { triggerHaptic } from './haptics';
import { timing, useReducedMotion } from './motion';
import { Text } from './Text';

export type SegmentOption<T extends string> = { value: T; label: string; accessibilityLabel?: string | undefined };

export type SegmentedControlProps<T extends string> = {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel?: string | undefined;
  testID?: string | undefined;
  style?: StyleProp<ViewStyle> | undefined;
};

const PAD = 2;

/** Segmented control with a thumb that slides on the UI thread (instant under reduced motion). */
export const SegmentedControl = <T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
  testID,
  style
}: SegmentedControlProps<T>): React.JSX.Element => {
  const { theme, mode } = useTheme();
  const reducedMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value)
  );
  const segmentWidth = options.length > 0 ? (width - PAD * 2) / options.length : 0;
  const x = useSharedValue(0);

  useEffect(() => {
    const target = index * segmentWidth;
    x.set(reducedMotion ? target : withTiming(target, timing('state')));
  }, [index, segmentWidth, reducedMotion, x]);

  const thumbStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
      style={[
        styles.track,
        {
          height: theme.size.control,
          padding: PAD,
          borderRadius: theme.radius.control,
          backgroundColor: theme.colors.fill
        },
        style
      ]}
    >
      {width > 0 ? (
        <Animated.View
          style={[
            styles.thumb,
            {
              top: PAD,
              left: PAD,
              bottom: PAD,
              width: segmentWidth,
              borderRadius: theme.radius.control - PAD,
              backgroundColor: mode === 'dark' ? theme.colors.surfaceRaised : theme.colors.surface
            },
            thumbStyle
          ]}
        />
      ) : null}
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityLabel={option.accessibilityLabel ?? option.label}
            accessibilityState={{ selected }}
            hitSlop={{ top: 4, bottom: 4 }}
            onPress={() => {
              if (selected) return;
              triggerHaptic('selection');
              onChange(option.value);
            }}
            style={styles.segment}
          >
            <Text variant="subhead" tone={selected ? 'primary' : 'secondary'} numberOfLines={1}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  track: { flexDirection: 'row' },
  thumb: { position: 'absolute' },
  segment: { flex: 1, alignItems: 'center', justifyContent: 'center' }
});
