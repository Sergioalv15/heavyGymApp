import type { PropsWithChildren } from 'react';
import { View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

import { useTheme } from '@/src/theme';

export type SurfaceProps = PropsWithChildren<
  Omit<ViewProps, 'style'> & {
    /** 'group' = radius 12 (default), 'large' = radius 16. */
    shape?: 'group' | 'large' | undefined;
    padded?: boolean | undefined;
    style?: StyleProp<ViewStyle> | undefined;
  }
>;

/** Flat surface (no border, no shadow). Never nest one inside another. */
export const Surface = ({
  shape = 'group',
  padded = true,
  style,
  children,
  ...rest
}: SurfaceProps): React.JSX.Element => {
  const { theme } = useTheme();
  return (
    <View
      {...rest}
      style={[
        {
          backgroundColor: theme.colors.surface,
          borderRadius: shape === 'large' ? theme.radius.surface : theme.radius.group,
          padding: padded ? theme.space.md : 0
        },
        style
      ]}
    >
      {children}
    </View>
  );
};
