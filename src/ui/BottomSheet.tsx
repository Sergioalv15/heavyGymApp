import { useEffect, useState, type PropsWithChildren } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent
} from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { useTheme } from '@/src/theme';
import { sheetSpring, timing, useReducedMotion } from './motion';
import { Text } from './Text';

export type BottomSheetProps = PropsWithChildren<{
  visible: boolean;
  /** Called on scrim tap, drag-down, back button. The parent sets visible=false. */
  onClose: () => void;
  title?: string | undefined;
  /** Spoken label for the scrim close target. */
  closeLabel?: string | undefined;
  testID?: string | undefined;
}>;

const OFFSCREEN = 2000;
const DISMISS_VELOCITY = 800;

/** Modal bottom sheet: scrim fade + spring slide, drag-to-dismiss, safe-area and keyboard aware, reduced-motion fade. */
export const BottomSheet = ({
  visible,
  onClose,
  title,
  closeLabel = 'Cerrar',
  testID,
  children
}: BottomSheetProps): React.JSX.Element | null => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const [mounted, setMounted] = useState(visible);
  const [height, setHeight] = useState(0);
  const progress = useSharedValue(0);
  const translateY = useSharedValue(OFFSCREEN);

  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    if (!mounted) return;
    const distance = height > 0 ? height : OFFSCREEN;
    if (visible) {
      if (height === 0) return; // wait for layout to know where to start
      if (reducedMotion) {
        translateY.set(0);
        progress.set(withTiming(1, timing('press')));
      } else {
        progress.set(withTiming(1, timing('enter')));
        translateY.set(withSpring(0, sheetSpring));
      }
      return;
    }
    const unmount = (finished?: boolean) => {
      'worklet';
      if (finished) scheduleOnRN(setMounted, false);
    };
    if (reducedMotion) {
      progress.set(withTiming(0, timing('press', 'exit'), unmount));
    } else {
      translateY.set(withTiming(distance, timing('state', 'exit')));
      progress.set(withTiming(0, timing('state', 'exit'), unmount));
    }
  }, [visible, mounted, height, reducedMotion, progress, translateY]);

  const pan = Gesture.Pan()
    .enabled(!reducedMotion)
    .activeOffsetY(8)
    .onUpdate((event) => {
      translateY.set(Math.max(0, event.translationY));
    })
    .onEnd((event) => {
      if (event.translationY > height * 0.25 || event.velocityY > DISMISS_VELOCITY) {
        scheduleOnRN(onClose);
      } else {
        translateY.set(withSpring(0, sheetSpring));
      }
    });

  const scrimStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));
  const sheetStyle = useAnimatedStyle(() => ({
    opacity: reducedMotion ? progress.get() : 1,
    transform: [{ translateY: translateY.get() }]
  }));

  if (!mounted) return null;

  return (
    <Modal
      transparent
      visible
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <GestureHandlerRootView style={styles.fill}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.scrim }, scrimStyle]}>
          <Pressable style={styles.fill} onPress={onClose} accessibilityRole="button" accessibilityLabel={closeLabel} />
        </Animated.View>
        <KeyboardAvoidingView
          style={styles.anchor}
          behavior={Platform.OS === 'web' ? undefined : 'padding'}
          pointerEvents="box-none"
        >
          <Animated.View
            testID={testID}
            accessibilityViewIsModal
            onLayout={(event: LayoutChangeEvent) => setHeight(event.nativeEvent.layout.height)}
            style={[
              styles.sheet,
              theme.elevation.sheet,
              {
                backgroundColor: theme.colors.surface,
                borderTopLeftRadius: theme.radius.sheet,
                borderTopRightRadius: theme.radius.sheet,
                paddingBottom: Math.max(insets.bottom, theme.space.md),
                paddingLeft: insets.left,
                paddingRight: insets.right
              },
              sheetStyle
            ]}
          >
            <GestureDetector gesture={pan}>
              <View style={[styles.grabArea, { paddingHorizontal: theme.space.gutter }]}>
                <View
                  style={[styles.handle, { backgroundColor: theme.colors.textTertiary }]}
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                />
                {title != null ? (
                  <Text
                    variant="headline"
                    align="center"
                    accessibilityRole="header"
                    style={{ marginTop: theme.space.xs }}
                  >
                    {title}
                  </Text>
                ) : null}
              </View>
            </GestureDetector>
            <View style={{ paddingHorizontal: theme.space.gutter, paddingTop: theme.space.xs }}>{children}</View>
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  fill: { flex: 1 },
  anchor: { flex: 1, justifyContent: 'flex-end' },
  sheet: { maxHeight: '90%' },
  grabArea: { paddingTop: 8, paddingBottom: 4, minHeight: 28 },
  handle: { alignSelf: 'center', width: 36, height: 5, borderRadius: 3, opacity: 0.6 }
});
