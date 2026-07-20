import { useEffect, useState } from 'react';
import type { WeeklySnapshot } from '../../shared/snapshot';
import { demoSnapshots } from '../data/demoSnapshots';
import { fetchSnapshots, hasFirebaseConfig } from '../services/snapshots';

export interface DashboardDataState {
  snapshots: WeeklySnapshot[];
  loading: boolean;
  error: string | null;
  isDemo: boolean;
}

export function useDashboardData(): DashboardDataState {
  const isDemo = !hasFirebaseConfig();
  const [state, setState] = useState<DashboardDataState>({
    snapshots: isDemo ? demoSnapshots : [],
    loading: !isDemo,
    error: null,
    isDemo,
  });

  useEffect(() => {
    if (isDemo) return;
    let active = true;
    fetchSnapshots()
      .then((snapshots) => {
        if (active) setState({ snapshots, loading: false, error: null, isDemo: false });
      })
      .catch((error: unknown) => {
        if (active) {
          setState({
            snapshots: [],
            loading: false,
            error: error instanceof Error ? error.message : 'Não foi possível carregar os dados.',
            isDemo: false,
          });
        }
      });
    return () => {
      active = false;
    };
  }, [isDemo]);

  return state;
}
