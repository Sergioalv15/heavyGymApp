import { Linking, Platform } from 'react-native';

type HealthPermission = { recordType?: string; accessType?: string };

const STEPS_READ_PERMISSION = { accessType: 'read', recordType: 'Steps' } as const;

const includesStepsRead = (permissions: unknown): boolean =>
  Array.isArray(permissions) &&
  permissions.some(
    (permission: HealthPermission) => permission?.recordType === 'Steps' && permission?.accessType === 'read'
  );

const startOfToday = (now: Date): Date => new Date(now.getFullYear(), now.getMonth(), now.getDate());

/**
 * Reads today's steps. Never prompts for permission: when the permission is not granted (or the
 * platform/provider is unavailable) it returns null. Use requestStepsPermission to prompt.
 */
export async function getDailySteps(): Promise<number | null> {
  try {
    if (Platform.OS === 'ios') {
      const { Pedometer } = require('expo-sensors');
      const available = await Pedometer.isAvailableAsync();
      if (!available) return null;

      const permission = await Pedometer.getPermissionsAsync();
      if (permission?.granted !== true) return null;

      const now = new Date();
      const result = await Pedometer.getStepCountAsync(startOfToday(now), now);
      return result?.steps ?? null;
    }

    if (Platform.OS === 'android') {
      const hc = require('react-native-health-connect');
      const status = await hc.getSdkStatus();
      if (status !== hc.SdkAvailabilityStatus.SDK_AVAILABLE) return null;

      await hc.initialize();

      const granted = await hc.getGrantedPermissions();
      if (!includesStepsRead(granted)) return null;

      const now = new Date();
      const result = await hc.readRecords('Steps', {
        timeRangeFilter: {
          operator: 'between',
          startTime: startOfToday(now).toISOString(),
          endTime: now.toISOString(),
        },
      });

      return result?.records?.reduce((sum: number, r: any) => sum + (r.count ?? 0), 0) ?? null;
    }

    return null;
  } catch {
    return null;
  }
}

export type StepsPermissionStatus = {
  isAvailable: boolean;
  isGranted: boolean;
  isLoading: boolean;
  error?: string | null;
};

export async function getStepsPermissionStatus(): Promise<StepsPermissionStatus> {
  try {
    if (Platform.OS === 'ios') {
      const { Pedometer } = require('expo-sensors');
      const available = await Pedometer.isAvailableAsync();
      if (!available) {
        return { isAvailable: false, isGranted: false, isLoading: false };
      }
      const permission = await Pedometer.getPermissionsAsync();
      return { isAvailable: true, isGranted: permission?.granted === true, isLoading: false };
    }

    if (Platform.OS === 'android') {
      const hc = require('react-native-health-connect');
      const status = await hc.getSdkStatus();
      if (status !== hc.SdkAvailabilityStatus.SDK_AVAILABLE) {
        return { isAvailable: false, isGranted: false, isLoading: false };
      }

      await hc.initialize();
      const granted = await hc.getGrantedPermissions();

      return { isAvailable: true, isGranted: includesStepsRead(granted), isLoading: false };
    }

    return { isAvailable: false, isGranted: false, isLoading: false };
  } catch (error) {
    return { isAvailable: false, isGranted: false, isLoading: false, error: String(error) };
  }
}

export async function requestStepsPermission(): Promise<boolean> {
  try {
    if (Platform.OS === 'ios') {
      const { Pedometer } = require('expo-sensors');
      const available = await Pedometer.isAvailableAsync();
      if (!available) return false;
      const permission = await Pedometer.requestPermissionsAsync();
      return permission?.granted === true;
    }

    if (Platform.OS === 'android') {
      const hc = require('react-native-health-connect');
      const status = await hc.getSdkStatus();
      if (status !== hc.SdkAvailabilityStatus.SDK_AVAILABLE) return false;

      await hc.initialize();
      const granted = await hc.requestPermission([STEPS_READ_PERMISSION]);

      return includesStepsRead(granted);
    }

    return false;
  } catch {
    return false;
  }
}

/**
 * Opens where the user can grant the permission by hand: Health Connect's app permissions on Android,
 * the app's system settings on iOS. Used when the dialog did not grant it (denied twice, or not shown).
 */
export async function openStepsSettings(): Promise<void> {
  if (Platform.OS === 'android') {
    const hc = require('react-native-health-connect');
    hc.openHealthConnectSettings();
    return;
  }
  await Linking.openSettings();
}
