import { act, render, screen, waitFor } from '@testing-library/react-native';
import { useEffect } from 'react';
import { Text } from 'react-native';

import { ThemeProvider, useTheme } from './theme';

const mockGetAppThemeMode = jest.fn();
const mockSetAppThemeMode = jest.fn();

jest.mock('expo-sqlite', () => ({ useSQLiteContext: () => ({}) }));
jest.mock('./db/gymRepository', () => ({
  createGymRepository: () => ({
    getAppThemeMode: mockGetAppThemeMode,
    setAppThemeMode: mockSetAppThemeMode
  })
}));

let api: ReturnType<typeof useTheme> | undefined;

const Probe = (): React.JSX.Element => {
  const value = useTheme();
  useEffect(() => {
    api = value;
  });
  return (
    <Text testID="probe">
      {value.mode}|{String(value.isReady)}|{value.theme.colors.background}
    </Text>
  );
};

const renderProvider = async (): Promise<void> => {
  // Render inside act so the async theme read settles without act() warnings.
  await act(async () => {
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>
    );
  });
};

describe('ThemeProvider', () => {
  beforeEach(() => {
    mockGetAppThemeMode.mockReset();
    mockSetAppThemeMode.mockReset();
    api = undefined;
  });

  it('usa oscuro por defecto cuando no hay modo guardado', async () => {
    mockGetAppThemeMode.mockResolvedValue(null);
    await renderProvider();
    await waitFor(() => expect(screen.getByTestId('probe')).toHaveTextContent('dark|true|#0B0B0C'));
  });

  it('usa oscuro si la lectura del modo falla', async () => {
    mockGetAppThemeMode.mockRejectedValue(new Error('db'));
    await renderProvider();
    await waitFor(() => expect(screen.getByTestId('probe')).toHaveTextContent('dark|true|#0B0B0C'));
  });

  it('respeta el modo claro guardado', async () => {
    mockGetAppThemeMode.mockResolvedValue('light');
    await renderProvider();
    await waitFor(() => expect(screen.getByTestId('probe')).toHaveTextContent('light|true|#F2F2F7'));
  });

  it('setMode revierte al modo anterior si la persistencia falla', async () => {
    mockGetAppThemeMode.mockResolvedValue('dark');
    mockSetAppThemeMode.mockRejectedValue(new Error('write'));
    await renderProvider();
    await waitFor(() => expect(api?.isReady).toBe(true));
    await act(async () => {
      await api?.setMode('light');
    });
    expect(mockSetAppThemeMode).toHaveBeenCalledWith('light');
    expect(screen.getByTestId('probe')).toHaveTextContent('dark|true|#0B0B0C');
  });

  it('expone tokens nuevos y las claves heredadas', async () => {
    mockGetAppThemeMode.mockResolvedValue(null);
    await renderProvider();
    await waitFor(() => expect(api?.isReady).toBe(true));
    const theme = api!.theme;
    expect(theme.colors.accent).toBe('#FF6A1F');
    expect(theme.colors.primary).toBe(theme.colors.accent);
    expect(theme.colors.textMuted).toBe(theme.colors.textSecondary);
    expect(theme.text.body).toMatchObject({ fontSize: 17, lineHeight: 22 });
    expect(theme.space.gutter).toBe(16);
    expect(theme.radius.group).toBe(12);
    expect(theme.motion.duration.press).toBe(120);
    expect(theme.type.mono.fontVariant).toEqual(['tabular-nums']);
    expect(theme.type.display.fontFamily).toBeUndefined();
    expect(typeof theme.fonts.display).toBe('string');
    expect(theme.spacing.md).toBe(16);
    expect(theme.rules.bar).toBeGreaterThan(0);
  });
});
