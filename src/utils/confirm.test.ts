import { Alert, Platform } from 'react-native';

import { confirmAsync } from './confirm';

type AlertButton = { text: string; style?: string; onPress?: () => void };

const alertMock = jest.fn();
const rn = {
  Platform: {
    set OS(value: string) {
      jest.replaceProperty(Platform, 'OS', value as typeof Platform.OS);
    }
  },
  Alert: { alert: alertMock }
};

const lastAlertButtons = (): AlertButton[] => {
  const call = rn.Alert.alert.mock.calls[rn.Alert.alert.mock.calls.length - 1];
  return call[2] as AlertButton[];
};

describe('confirmAsync', () => {
  const originalWindow = (globalThis as { window?: unknown }).window;

  beforeEach(() => {
    alertMock.mockReset();
    jest.spyOn(Alert, 'alert').mockImplementation(alertMock);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    (globalThis as { window?: unknown }).window = originalWindow;
  });

  describe.each(['android', 'ios'])('en %s', (os) => {
    beforeEach(() => {
      rn.Platform.OS = os;
    });

    it('muestra Alert.alert con título, mensaje y botones en español', () => {
      void confirmAsync({
        title: 'Eliminar serie',
        message: '¿Seguro?',
        confirmLabel: 'Eliminar',
        cancelLabel: 'Cancelar',
        destructive: true
      });

      expect(rn.Alert.alert).toHaveBeenCalledTimes(1);
      const [title, message, buttons, options] = rn.Alert.alert.mock.calls[0];
      expect(title).toBe('Eliminar serie');
      expect(message).toBe('¿Seguro?');
      expect((buttons as AlertButton[]).map((b) => [b.text, b.style])).toEqual([
        ['Cancelar', 'cancel'],
        ['Eliminar', 'destructive']
      ]);
      expect(options).toEqual(expect.objectContaining({ cancelable: true }));
    });

    it('resuelve true al confirmar', async () => {
      const pending = confirmAsync({ title: 'T', message: 'M', confirmLabel: 'Sí' });
      lastAlertButtons()[1]?.onPress?.();
      await expect(pending).resolves.toBe(true);
    });

    it('resuelve false al cancelar', async () => {
      const pending = confirmAsync({ title: 'T', message: 'M' });
      lastAlertButtons()[0]?.onPress?.();
      await expect(pending).resolves.toBe(false);
    });

    it('resuelve false al descartar el diálogo', async () => {
      const pending = confirmAsync({ title: 'T', message: 'M' });
      const options = rn.Alert.alert.mock.calls[0][3] as { onDismiss?: () => void };
      options.onDismiss?.();
      await expect(pending).resolves.toBe(false);
    });

    it('usa estilo default y etiquetas por defecto cuando no es destructivo', () => {
      void confirmAsync({ title: 'T', message: 'M' });
      expect(lastAlertButtons().map((b) => [b.text, b.style])).toEqual([
        ['Cancelar', 'cancel'],
        ['Aceptar', 'default']
      ]);
    });
  });

  describe('en web', () => {
    beforeEach(() => {
      rn.Platform.OS = 'web';
    });

    it('usa window.confirm y devuelve su resultado', async () => {
      const confirmMock = jest.fn().mockReturnValueOnce(true).mockReturnValueOnce(false);
      (globalThis as { window?: unknown }).window = { confirm: confirmMock };

      await expect(confirmAsync({ title: 'Eliminar rutina', message: '¿Seguro?' })).resolves.toBe(true);
      await expect(confirmAsync({ title: 'Eliminar rutina', message: '¿Seguro?' })).resolves.toBe(false);

      expect(confirmMock).toHaveBeenCalledWith('Eliminar rutina\n\n¿Seguro?');
      expect(rn.Alert.alert).not.toHaveBeenCalled();
    });

    it('devuelve false si window.confirm no está disponible', async () => {
      (globalThis as { window?: unknown }).window = undefined;
      await expect(confirmAsync({ title: 'T', message: 'M' })).resolves.toBe(false);
    });
  });
});
