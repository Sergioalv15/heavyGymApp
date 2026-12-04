import { useContext, type PropsWithChildren, type ReactElement } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type RefreshControlProps,
  type StyleProp,
  type ViewStyle
} from 'react-native';
import { HeaderShownContext } from 'expo-router/build/react-navigation/elements';
import { useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';

import { useTheme } from '@/src/theme';

export type ScreenProps = PropsWithChildren<{
  /** Wrap content in a ScrollView (default true). */
  scroll?: boolean | undefined;
  /** Safe-area edges to pad. Default: left/right always, top only when no navigator header is shown. */
  edges?: readonly Edge[] | undefined;
  /** Apply the 16pt gutter and vertical rhythm (default true). */
  padded?: boolean | undefined;
  background?: 'background' | 'surface' | undefined;
  testID?: string | undefined;
  style?: StyleProp<ViewStyle> | undefined;
  contentContainerStyle?: StyleProp<ViewStyle> | undefined;
  refreshControl?: ReactElement<RefreshControlProps> | undefined;
  /** Extra offset for keyboard avoidance (e.g. a custom header height). */
  keyboardVerticalOffset?: number | undefined;
}>;

/** Screen container: themed background, safe areas, keyboard avoidance and optional scroll. */
export const Screen = ({
  children,
  scroll = true,
  edges,
  padded = true,
  background = 'background',
  testID,
  style,
  contentContainerStyle,
  refreshControl,
  keyboardVerticalOffset = 0
}: ScreenProps): React.JSX.Element => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerShown = useContext(HeaderShownContext);
  const activeEdges: readonly Edge[] = edges ?? (headerShown ? ['left', 'right'] : ['top', 'left', 'right']);
  const has = (edge: Edge) => activeEdges.includes(edge);

  const safePadding: ViewStyle = {
    paddingTop: has('top') ? insets.top : 0,
    paddingBottom: has('bottom') ? insets.bottom : 0,
    paddingLeft: has('left') ? insets.left : 0,
    paddingRight: has('right') ? insets.right : 0
  };
  const contentPadding: ViewStyle | null = padded
    ? {
        paddingHorizontal: theme.space.gutter,
        paddingTop: theme.space.md,
        paddingBottom: theme.space.xxl,
        gap: theme.space.md
      }
    : null;
  const bg = { backgroundColor: theme.colors[background] };

  return (
    <KeyboardAvoidingView
      style={[styles.fill, bg, safePadding, style]}
      // Edge-to-edge Android does not resize the window for the IME, so pad on both platforms.
      behavior={Platform.OS === 'web' ? undefined : 'padding'}
      keyboardVerticalOffset={keyboardVerticalOffset}
    >
      {scroll ? (
        <ScrollView
          testID={testID}
          style={styles.fill}
          contentContainerStyle={[contentPadding, contentContainerStyle]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          contentInsetAdjustmentBehavior="never"
          refreshControl={refreshControl}
        >
          {children}
        </ScrollView>
      ) : (
        <View testID={testID} style={[styles.fill, contentPadding, contentContainerStyle]}>
          {children}
        </View>
      )}
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  fill: { flex: 1 }
});
