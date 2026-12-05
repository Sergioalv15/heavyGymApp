import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { getDailySteps } from '@/src/utils/dailySteps';

export function useDailySteps() {
  const [steps, setSteps] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAvailable, setIsAvailable] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await getDailySteps();
      setSteps(result);
      setIsAvailable(result !== null);
    } catch {
      setSteps(null);
      setIsAvailable(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Re-read on every focus: the permission is usually granted in Ajustes and the user comes back here.
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  return { steps, isLoading, isAvailable, reload: load };
}
