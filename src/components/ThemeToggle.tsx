import { Ionicons } from '@expo/vector-icons';
import { useCallback, useState } from 'react';
import { StyleSheet } from 'react-native';

import { useTheme } from '@/src/theme';
import { PressableScale, triggerHaptic } from '@/src/ui';

/** 44pt switch that toggles light/dark mode and persists it. */
export const ThemeToggle = (): React.JSX.Element => {
  const { mode, theme, toggleMode } = useTheme();
  const [isToggling, setIsToggling] = useState(false);

  const handlePress = useCallback(async () => {
    if (isToggling) return;

    setIsToggling(true);

    try {
      triggerHaptic('selection');
      await toggleMode();
    } finally {
      setIsToggling(false);
    }
  }, [isToggling, toggleMode]);

  return (
    <PressableScale
      accessibilityRole="switch"
      accessibilityLabel="Cambiar entre tema claro y oscuro"
      accessibilityState={{ checked: mode === 'dark', disabled: isToggling }}
      disabled={isToggling}
      onPress={handlePress}
      style={[
        styles.touchable,
        {
          width: theme.size.hit,
          height: theme.size.hit,
          borderRadius: theme.radius.control,
          backgroundColor: theme.colors.fill
        }
      ]}
    >
      <Ionicons name={mode === 'dark' ? 'moon' : 'sunny'} size={theme.size.icon.sm} color={theme.colors.text} />
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  touchable: {
    alignItems: 'center',
    justifyContent: 'center'
  }
});
