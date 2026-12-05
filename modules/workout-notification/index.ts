import { requireOptionalNativeModule } from 'expo';

import type { WorkoutNotificationNative } from '@/src/features/session/workoutNotification';

/** Android only; null on iOS, web, Expo Go and in tests, where the notification simply does not exist. */
export const WorkoutNotification = requireOptionalNativeModule<WorkoutNotificationNative>('WorkoutNotification');
