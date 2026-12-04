import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/src/theme';

const SIZE = 44;

export const ThemeToggle = (): React.JSX.Element => {
  const { mode, theme, toggleMode } = useTheme();
  const [isToggling, setIsToggling] = useState(false);

  const handlePress = useCallback(async () => {
    if (isToggling) return;

    setIsToggling(true);

    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      await toggleMode();
    } finally {
      setIsToggling(false);
    }
  }, [isToggling, toggleMode]);

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel="Cambiar entre tema claro y oscuro"
      accessibilityState={{ checked: mode === 'dark' }}
      disabled={isToggling}
      onPress={handlePress}
      style={({ pressed, focused }: { pressed: boolean; focused?: boolean }) => [
        styles.touchable,
        {
          borderRadius: theme.radius.sm,
          borderWidth: theme.rules.bar,
          borderColor: focused === true ? theme.colors.focus : theme.colors.text,
          backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent'
        }
      ]}
    >
      <Ionicons name={mode === 'dark' ? 'moon' : 'sunny'} size={22} color={theme.colors.text} />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  touchable: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center'
  }
});
