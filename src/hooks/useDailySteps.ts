import { useCallback, useEffect, useState } from 'react';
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

  useEffect(() => {
    void load();
  }, [load]);

  return { steps, isLoading, isAvailable, reload: load };
}
