/**
 * useTechnicians — React Query hook for technician data.
 *
 * Derives technician data from the dashboard cache when available,
 * avoiding a redundant network request.
 *
 * Usage:
 *   const { data: technicians, isLoading, isError } = useTechnicians();
 */

import { useQuery } from '@tanstack/react-query';
import { getTechnicians } from '../api/bff';
import { queryKeys } from '../lib/queryKeys';
import type { UITechnician } from '../api/types';
import type { ApiError } from '../api/errors';

export function useTechnicians() {
  return useQuery<UITechnician[], ApiError>({
    queryKey: queryKeys.technicians.all(),
    queryFn: getTechnicians,
  });
}
