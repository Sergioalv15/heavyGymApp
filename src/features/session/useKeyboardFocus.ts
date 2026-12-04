import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, Platform, TextInput, type KeyboardEvent } from 'react-native';

/** Space kept between the focused input and the keyboard. */
const MARGIN = 24;

/**
 * Keyboard visibility plus `ensureFocusedVisible`: when the focused TextInput sits under the keyboard, calls
 * `scrollBy(overlap)` so the list scrolls it into view. Runs after the keyboard opens and whenever the caller
 * reports a focus change. Pass a stable `scrollBy` (useCallback). No-op on web.
 */
export const useKeyboardFocus = (
  scrollBy: (dy: number) => void
): { keyboardVisible: boolean; ensureFocusedVisible: () => void } => {
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const keyboardTop = useRef<number | null>(null);

  const ensureFocusedVisible = useCallback(() => {
    if (Platform.OS === 'web') return;
    // Wait a frame so the keyboard-avoiding padding has been applied.
    requestAnimationFrame(() => {
      const top = keyboardTop.current;
      const input = TextInput.State.currentlyFocusedInput();
      if (top == null || input == null) return;
      input.measureInWindow((_x, y, _width, height) => {
        const overlap = y + height + MARGIN - top;
        if (overlap > 0) scrollBy(overlap);
      });
    });
  }, [scrollBy]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const onShow = (event: KeyboardEvent) => {
      keyboardTop.current = event.endCoordinates.screenY;
      setKeyboardVisible(true);
      ensureFocusedVisible();
    };
    const onHide = () => {
      keyboardTop.current = null;
      setKeyboardVisible(false);
    };
    const show = Keyboard.addListener(showEvent, onShow);
    const hide = Keyboard.addListener(hideEvent, onHide);
    // iOS: re-measure once the keyboard animation finished.
    const didShow = Platform.OS === 'ios' ? Keyboard.addListener('keyboardDidShow', ensureFocusedVisible) : null;
    return () => {
      show.remove();
      hide.remove();
      didShow?.remove();
    };
  }, [ensureFocusedVisible]);

  return { keyboardVisible, ensureFocusedVisible };
};
