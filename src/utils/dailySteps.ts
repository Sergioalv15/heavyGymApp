import { Platform } from 'react-native';

export async function getDailySteps(): Promise<number | null> {
  try {
    if (Platform.OS === 'ios') {
      const { Pedometer } = require('expo-sensors');
      const available = await Pedometer.isAvailableAsync();
      if (!available) return null;

      const now = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const result = await Pedometer.getStepCountAsync(start, now);
      return result?.steps ?? null;
    }

    if (Platform.OS === 'android') {
      const hc = require('react-native-health-connect');
      const status = await hc.getSdkStatus();
      if (status !== hc.SdkAvailabilityStatus.SDK_AVAILABLE) return null;

      await hc.initialize();

      const granted = await hc.requestPermission([
        { accessType: 'read', recordType: 'Steps' },
      ]);
      if (!granted?.length) return null;

      const now = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const result = await hc.readRecords('Steps', {
        timeRangeFilter: {
          operator: 'between',
          startTime: start.toISOString(),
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
