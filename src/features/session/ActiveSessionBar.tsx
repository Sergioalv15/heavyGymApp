import { Ionicons } from '@expo/vector-icons';
import { useIsFocused, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';

import { useTheme } from '@/src/theme';
import { easing, PressableScale, Text, useReducedMotion } from '@/src/ui';
import { formatElapsed } from '@/src/utils/date';

import { useActiveSession, type ActiveSessionSummary } from './useActiveSession';
import { useElapsedSeconds } from './useElapsedSeconds';

const DURATION = 200;

export type ActiveSessionBarProps = {
  /** Changing value forces a refresh (the tab layout passes the focused tab index). */
  refreshKey?: unknown;
};

/**
 * Persistent mini-bar above the tab bar while a workout is running: routine name, elapsed time and a chevron.
 * Tap opens the session. Enters/exits in 200 ms (instant under reduced motion).
 */
export const ActiveSessionBar = ({ refreshKey }: ActiveSessionBarProps): React.JSX.Element | null => {
  const { session } = useActiveSession(refreshKey);
  const reducedMotion = useReducedMotion();

  if (session == null) return null;

  return (
    <Animated.View
      {...(reducedMotion
        ? {}
        : {
            entering: FadeInDown.duration(DURATION).easing(easing.standard),
            exiting: FadeOutDown.duration(DURATION).easing(easing.exit)
          })}
    >
      <SessionBarContent session={session} />
    </Animated.View>
  );
};

const SessionBarContent = ({ session }: { session: ActiveSessionSummary }): React.JSX.Element => {
  const { theme } = useTheme();
  const c = theme.colors;
  const router = useRouter();
  const focused = useIsFocused();
  const elapsed = formatElapsed(useElapsedSeconds(session.startedAt, focused));
  const name = session.routineName ?? 'Sesión en curso';

  return (
    <PressableScale
      testID="active-session-bar"
      accessibilityRole="button"
      accessibilityLabel={`Sesión activa: ${name}, ${elapsed}`}
      accessibilityHint="Abre la sesión en curso"
      haptic="selection"
      pressedScale={0.99}
      onPress={() => router.push(`/train/session/${session.id}`)}
      style={[
        styles.bar,
        {
          minHeight: theme.size.rowMin,
          paddingHorizontal: theme.space.md,
          gap: theme.space.sm,
          backgroundColor: c.surfaceRaised,
          borderTopColor: c.separator
        }
      ]}
    >
      <View style={[styles.dot, { backgroundColor: c.accent }]} />
      <View style={styles.body}>
        <Text variant="subhead" numberOfLines={1}>
          {name}
        </Text>
        <Text variant="footnote" tone="secondary">
          Sesión en curso
        </Text>
      </View>
      <Text variant="headline" tone="accent" tabular>
        {elapsed}
      </Text>
      <Ionicons name="chevron-forward" size={theme.size.icon.sm} color={c.textTertiary} />
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth },
  dot: { width: 8, height: 8, borderRadius: 4 },
  body: { flex: 1, gap: 2 }
});
