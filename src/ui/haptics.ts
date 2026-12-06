/** Single entry point for haptics: semantic kinds from tokens.hapticMap, no-op on web, never throws. */
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { hapticMap, type HapticKind } from './tokens';

export type { HapticKind };

const ignore = (): void => undefined;

export const triggerHaptic = (kind: HapticKind): void => {
  if (Platform.OS === 'web') return;
  let pending: Promise<void>;
  try {
    switch (hapticMap[kind]) {
      case 'selection':
        pending = Haptics.selectionAsync();
        break;
      case 'impactLight':
        pending = Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        break;
      case 'notificationSuccess':
        pending = Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        break;
      case 'notificationWarning':
        pending = Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        break;
    }
  } catch {
    return;
  }
  pending.catch(ignore);
};
