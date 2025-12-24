import { useEffect, useState } from 'react';
import { db } from '../services/database';
import { syncRulesToNative } from './useRules';

export function useDatabase() {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      try {
        await db.initialize();
        if (mounted) {
          setIsReady(true);
          // Sync rules to native on app start
          await syncRulesToNative();
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err : new Error('Failed to initialize database'));
        }
      }
    };

    init();

    return () => {
      mounted = false;
    };
  }, []);

  return { isReady, error };
}
