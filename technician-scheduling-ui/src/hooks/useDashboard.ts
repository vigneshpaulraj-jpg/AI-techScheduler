/**
 * useDashboard — React Query hook for the full frontend dashboard.
 *
 * Fetches all scheduling data in a single request from /bff/frontend/dashboard.
 * This is the primary data-loading hook for the application.
 *
 * Returns UI models — components never see BFF DTOs.
 *
 * Usage:
 *   const { data, isLoading, isError, error, refetch } = useDashboard();
 *   if (data) {
 *     // data.technicians, data.jobs, data.assignments, data.leaves, data.skills
 *   }
 */

import { useQuery } from '@tanstack/react-query';
import { getDashboard } from '../api/bff';
import { queryKeys } from '../lib/queryKeys';
import type { UIDashboard } from '../api/types';
import type { ApiError } from '../api/errors';

export function useDashboard() {
  return useQuery<UIDashboard, ApiError>({
    queryKey: queryKeys.dashboard.all(),
    queryFn: getDashboard,
  });
}
