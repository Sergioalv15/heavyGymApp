import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren
} from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/src/theme';
import { easing } from './motion';
import { Text } from './Text';
import { motion, palettes } from './tokens';

export type ToastOptions = {
  message: string;
  /** Trailing action, e.g. "Deshacer". */
  actionLabel?: string | undefined;
  onAction?: (() => void) | undefined;
  /** Auto-dismiss delay in ms (default 4000, 6000 with an action). */
  duration?: number | undefined;
  tone?: 'default' | 'success' | 'danger' | undefined;
  /** Distance above the bottom safe area (default 72, clears the tab bar). */
  bottomOffset?: number | undefined;
};

type ToastState = ToastOptions & { id: number };

type ToastContextValue = {
  show: (options: ToastOptions) => number;
  hide: (id?: number) => void;
};

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

/** Hosts a single toast above the app; a new toast replaces the current one. */
export const ToastProvider = ({ children }: PropsWithChildren): React.JSX.Element => {
  const [toast, setToast] = useState<ToastState | null>(null);
  const nextId = useRef(1);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (timer.current != null) clearTimeout(timer.current);
    timer.current = null;
  };

  const hide = useCallback((id?: number) => {
    setToast((current) => (current == null || (id != null && current.id !== id) ? current : null));
  }, []);

  const show = useCallback((options: ToastOptions) => {
    const id = nextId.current++;
    setToast({ ...options, id });
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(options.message);
    return id;
  }, []);

  useEffect(() => {
    clearTimer();
    if (toast == null) return;
    const delay = toast.duration ?? (toast.actionLabel != null ? 6000 : 4000);
    timer.current = setTimeout(() => hide(toast.id), delay);
    return clearTimer;
  }, [toast, hide]);

  const value = useMemo(() => ({ show, hide }), [show, hide]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast != null ? <ToastView key={toast.id} toast={toast} onDismiss={() => hide(toast.id)} /> : null}
    </ToastContext.Provider>
  );
};

const ToastView = ({ toast, onDismiss }: { toast: ToastState; onDismiss: () => void }): React.JSX.Element => {
  const { theme, mode } = useTheme();
  const insets = useSafeAreaInsets();
  const c = theme.colors;
  // The toast is always dark (inverted over the light palette), like native snackbars.
  const inverse = mode === 'dark' ? c : palettes.dark;
  const bg = inverse.surfaceRaised;
  const fg = inverse.text;
  const actionColor = inverse.accent;
  const tint = toast.tone === 'success' ? c.success : toast.tone === 'danger' ? c.danger : null;

  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, styles.host]}>
      <Animated.View
        entering={FadeInDown.duration(motion.duration.state).easing(easing.standard)}
        exiting={FadeOut.duration(motion.duration.press)}
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
        style={[
          styles.toast,
          {
            marginBottom: insets.bottom + (toast.bottomOffset ?? 72),
            marginHorizontal: theme.space.gutter,
            borderRadius: theme.radius.group,
            backgroundColor: bg,
            paddingLeft: theme.space.md,
            borderLeftWidth: tint != null ? 3 : 0,
            borderLeftColor: tint ?? 'transparent'
          }
        ]}
      >
        <Pressable style={styles.message} onPress={onDismiss} accessibilityHint="Toca para cerrar">
          <Text variant="callout" color={fg} numberOfLines={3}>
            {toast.message}
          </Text>
        </Pressable>
        {toast.actionLabel != null && toast.onAction != null ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={toast.actionLabel}
            onPress={() => {
              toast.onAction?.();
              onDismiss();
            }}
            style={({ pressed }) => [styles.action, { opacity: pressed ? 0.7 : 1, paddingHorizontal: theme.space.md }]}
          >
            <Text variant="headline" color={actionColor}>
              {toast.actionLabel}
            </Text>
          </Pressable>
        ) : (
          <View style={{ width: theme.space.md }} />
        )}
      </Animated.View>
    </View>
  );
};

/** Access the toast host: show({ message, actionLabel: 'Deshacer', onAction }) / hide(id). */
export const useToast = (): ToastContextValue => {
  const context = useContext(ToastContext);
  if (context == null) throw new Error('useToast must be used within ToastProvider');
  return context;
};

const styles = StyleSheet.create({
  host: { justifyContent: 'flex-end' },
  toast: { flexDirection: 'row', alignItems: 'center', minHeight: 52 },
  message: { flex: 1, paddingVertical: 14 },
  action: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' }
});
