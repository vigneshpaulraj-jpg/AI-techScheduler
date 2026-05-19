/**
 * useJobs — React Query hook for job data.
 *
 * Usage:
 *   const { data: jobs, isLoading, isError } = useJobs();
 */

import { useQuery } from '@tanstack/react-query';
import { getJobs } from '../api/bff';
import { queryKeys } from '../lib/queryKeys';
import type { UIJob } from '../api/types';
import type { ApiError } from '../api/errors';

export function useJobs() {
  return useQuery<UIJob[], ApiError>({
    queryKey: queryKeys.jobs.all(),
    queryFn: getJobs,
  });
}
