import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { triggerHaptic } from './haptics';

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(() => Promise.resolve()),
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning' }
}));

const setOS = (os: string): void => {
  jest.replaceProperty(Platform, 'OS', os as typeof Platform.OS);
};

describe('triggerHaptic', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  it('no hace nada en web', () => {
    setOS('web');
    triggerHaptic('selection');
    triggerHaptic('confirm');
    triggerHaptic('success');
    triggerHaptic('warning');
    expect(Haptics.selectionAsync).not.toHaveBeenCalled();
    expect(Haptics.impactAsync).not.toHaveBeenCalled();
    expect(Haptics.notificationAsync).not.toHaveBeenCalled();
  });

  it('mapea cada tipo a la llamada de expo-haptics del brief', () => {
    setOS('ios');
    triggerHaptic('selection');
    triggerHaptic('confirm');
    triggerHaptic('success');
    triggerHaptic('warning');
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
    expect(Haptics.impactAsync).toHaveBeenCalledWith('light');
    expect(Haptics.notificationAsync).toHaveBeenNthCalledWith(1, 'success');
    expect(Haptics.notificationAsync).toHaveBeenNthCalledWith(2, 'warning');
  });

  it('no propaga fallos del motor háptico', async () => {
    setOS('android');
    (Haptics.selectionAsync as jest.Mock).mockReturnValueOnce(Promise.reject(new Error('no vibrator')));
    expect(() => triggerHaptic('selection')).not.toThrow();
    await Promise.resolve();
  });
});
