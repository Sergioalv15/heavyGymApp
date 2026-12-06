import { Linking, Platform } from 'react-native';

import { getDailySteps, getStepsPermissionStatus, openStepsSettings, requestStepsPermission } from './dailySteps';

jest.mock('react-native-health-connect', () => ({
  SdkAvailabilityStatus: { SDK_AVAILABLE: 3, SDK_UNAVAILABLE: 1 },
  getSdkStatus: jest.fn(),
  initialize: jest.fn(),
  getGrantedPermissions: jest.fn(),
  requestPermission: jest.fn(),
  readRecords: jest.fn(),
  openHealthConnectSettings: jest.fn()
}));

jest.mock('expo-sensors', () => ({
  Pedometer: {
    isAvailableAsync: jest.fn(),
    getPermissionsAsync: jest.fn(),
    requestPermissionsAsync: jest.fn(),
    getStepCountAsync: jest.fn()
  }
}));

const rn = {
  Platform: {
    set OS(value: string) {
      jest.replaceProperty(Platform, 'OS', value as typeof Platform.OS);
    }
  }
};
type HealthConnectMock = Record<
  | 'getSdkStatus'
  | 'initialize'
  | 'getGrantedPermissions'
  | 'requestPermission'
  | 'readRecords'
  | 'openHealthConnectSettings',
  jest.Mock
>;
type PedometerMock = Record<
  'isAvailableAsync' | 'getPermissionsAsync' | 'requestPermissionsAsync' | 'getStepCountAsync',
  jest.Mock
>;

const hc = jest.requireMock('react-native-health-connect') as HealthConnectMock;
const { Pedometer } = jest.requireMock('expo-sensors') as { Pedometer: PedometerMock };

const STEPS_READ = { recordType: 'Steps', accessType: 'read' };

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('dailySteps en Android (Health Connect)', () => {
  beforeEach(() => {
    rn.Platform.OS = 'android';
    hc.getSdkStatus.mockResolvedValue(3);
    hc.initialize.mockResolvedValue(true);
  });

  it('getDailySteps no pide permiso y devuelve null si no está concedido', async () => {
    hc.getGrantedPermissions.mockResolvedValue([]);
    await expect(getDailySteps()).resolves.toBeNull();
    expect(hc.requestPermission).not.toHaveBeenCalled();
    expect(hc.readRecords).not.toHaveBeenCalled();
  });

  it('getDailySteps lee pasos sin pedir permiso cuando ya está concedido', async () => {
    hc.getGrantedPermissions.mockResolvedValue([STEPS_READ]);
    hc.readRecords.mockResolvedValue({ records: [{ count: 1200 }, { count: 300 }] });
    await expect(getDailySteps()).resolves.toBe(1500);
    expect(hc.requestPermission).not.toHaveBeenCalled();
  });

  it('getDailySteps devuelve null si Health Connect no está disponible', async () => {
    hc.getSdkStatus.mockResolvedValue(1);
    await expect(getDailySteps()).resolves.toBeNull();
    expect(hc.requestPermission).not.toHaveBeenCalled();
  });

  it('requestStepsPermission sí pide el permiso', async () => {
    hc.requestPermission.mockResolvedValue([STEPS_READ]);
    await expect(requestStepsPermission()).resolves.toBe(true);
    expect(hc.requestPermission).toHaveBeenCalledWith([STEPS_READ]);
  });

  it('requestStepsPermission devuelve false (sin lanzar) si el diálogo nativo falla', async () => {
    hc.requestPermission.mockRejectedValue(new Error('lateinit property requestPermission has not been initialized'));
    await expect(requestStepsPermission()).resolves.toBe(false);
  });

  it('openStepsSettings abre los permisos de Health Connect', async () => {
    await openStepsSettings();
    expect(hc.openHealthConnectSettings).toHaveBeenCalledTimes(1);
  });

  it('getStepsPermissionStatus refleja permisos concedidos sin pedirlos', async () => {
    hc.getGrantedPermissions.mockResolvedValue([STEPS_READ]);
    await expect(getStepsPermissionStatus()).resolves.toEqual({
      isAvailable: true,
      isGranted: true,
      isLoading: false
    });
    expect(hc.requestPermission).not.toHaveBeenCalled();
  });
});

describe('dailySteps en iOS (Pedometer)', () => {
  beforeEach(() => {
    rn.Platform.OS = 'ios';
    Pedometer.isAvailableAsync.mockResolvedValue(true);
  });

  it('getDailySteps devuelve null sin permiso y no lo solicita', async () => {
    Pedometer.getPermissionsAsync.mockResolvedValue({ granted: false });
    await expect(getDailySteps()).resolves.toBeNull();
    expect(Pedometer.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(Pedometer.getStepCountAsync).not.toHaveBeenCalled();
  });

  it('getDailySteps lee pasos con permiso concedido', async () => {
    Pedometer.getPermissionsAsync.mockResolvedValue({ granted: true });
    Pedometer.getStepCountAsync.mockResolvedValue({ steps: 4321 });
    await expect(getDailySteps()).resolves.toBe(4321);
  });

  it('getStepsPermissionStatus refleja el permiso real', async () => {
    Pedometer.getPermissionsAsync.mockResolvedValue({ granted: false });
    await expect(getStepsPermissionStatus()).resolves.toEqual({
      isAvailable: true,
      isGranted: false,
      isLoading: false
    });
    expect(Pedometer.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('openStepsSettings abre los ajustes de la app en iOS', async () => {
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
    await openStepsSettings();
    expect(openSettings).toHaveBeenCalledTimes(1);
  });

  it('requestStepsPermission solicita el permiso y devuelve si fue concedido', async () => {
    Pedometer.requestPermissionsAsync.mockResolvedValue({ granted: false });
    await expect(requestStepsPermission()).resolves.toBe(false);
    expect(Pedometer.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  });
});
