import { Alert, Platform } from 'react-native';

export type ConfirmOptions = {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
};

/**
 * Cross-platform confirmation dialog.
 * Native (Android/iOS) uses Alert.alert; web uses window.confirm (Alert.alert is a no-op there).
 * Resolves true only when the user explicitly confirms.
 */
export const confirmAsync = ({
  title,
  message,
  confirmLabel = 'Aceptar',
  cancelLabel = 'Cancelar',
  destructive = false
}: ConfirmOptions): Promise<boolean> => {
  if (Platform.OS === 'web') {
    const webWindow = (globalThis as { window?: { confirm?: (text: string) => boolean } }).window;
    if (typeof webWindow?.confirm !== 'function') {
      return Promise.resolve(false);
    }
    const text = title.length > 0 ? `${title}\n\n${message}` : message;
    return Promise.resolve(webWindow.confirm(text));
  }

  return new Promise<boolean>((resolve) => {
    let settled = false;
    const settle = (value: boolean): void => {
      if (!settled) {
        settled = true;
        resolve(value);
      }
    };

    Alert.alert(
      title,
      message,
      [
        { text: cancelLabel, style: 'cancel', onPress: () => settle(false) },
        { text: confirmLabel, style: destructive ? 'destructive' : 'default', onPress: () => settle(true) }
      ],
      { cancelable: true, onDismiss: () => settle(false) }
    );
  });
};
