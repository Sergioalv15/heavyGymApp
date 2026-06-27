import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useCallback, useMemo, useState } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/src/theme';

const THEME = {
  light: {
    icon: 'sunny' as const,
    color: '#F59E0B',
    bg: 'rgba(245, 158, 11, 0.12)',
    border: 'rgba(245, 158, 11, 0.25)',
  },
  dark: {
    icon: 'moon' as const,
    color: '#818CF8',
    bg: 'rgba(129, 140, 248, 0.15)',
    border: 'rgba(129, 140, 248, 0.3)',
  },
} as const;

const SIZE = 44;
const BORDER_WIDTH = 1.5;

export const ThemeToggle = (): React.JSX.Element => {
  const { mode, toggleMode } = useTheme();
  const [isToggling, setIsToggling] = useState(false);

  const spin = useMemo(() => new Animated.Value(0), []);
  const scale = useMemo(() => new Animated.Value(1), []);

  const tokens = THEME[mode];

  const containerStyle = useMemo(
    () => ({
      backgroundColor: tokens.bg,
      borderColor: tokens.border,
    }),
    [tokens.bg, tokens.border]
  );

  const spinInterpolation = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const triggerAnimation = useCallback(() => {
    Animated.parallel([
      Animated.spring(spin, {
        toValue: 1,
        useNativeDriver: true,
        damping: 10,
        stiffness: 120,
      }),
      Animated.sequence([
        Animated.spring(scale, {
          toValue: 0.85,
          useNativeDriver: true,
          damping: 8,
          stiffness: 200,
        }),
        Animated.spring(scale, {
          toValue: 1,
          useNativeDriver: true,
          damping: 10,
          stiffness: 150,
        }),
      ]),
    ]).start(() => {
      spin.setValue(0);
    });
  }, [spin, scale]);

  const handlePress = useCallback(async () => {
    if (isToggling) return;

    setIsToggling(true);
    triggerAnimation();

    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      await toggleMode();
    } finally {
      setIsToggling(false);
    }
  }, [isToggling, triggerAnimation, toggleMode]);

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel="Cambiar entre tema claro y oscuro"
      accessibilityState={{ checked: mode === 'dark' }}
      disabled={isToggling}
      onPress={handlePress}
      style={[styles.touchable, containerStyle]}
    >
      <Animated.View style={{ transform: [{ rotate: spinInterpolation }, { scale }] }}>
        <Ionicons name={tokens.icon} size={22} color={tokens.color} />
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  touchable: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: BORDER_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
