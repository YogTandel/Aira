import { useOutletContext } from 'react-router-dom';

import type { DashboardOutletContext } from '@/components/dashboard/DashboardShell';

export function useDashboardOutletContext() {
  return useOutletContext<DashboardOutletContext | undefined>();
}
