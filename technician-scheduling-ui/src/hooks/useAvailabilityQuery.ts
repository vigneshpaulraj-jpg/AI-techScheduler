/**
 * useAvailabilityQuery — React Query hook for technician availability.
 *
 * Named useAvailabilityQuery to avoid collision with the existing
 * useAvailability.ts hook (which contains pure availability computation logic
 * used by the AssignmentModal against local store data).
 *
 * This hook fetches server-side availability from /bff/frontend/availability.
 * It is intended for future use when the AssignmentModal migrates to
 * server-driven availability checks.
 *
 * Usage:
 *   const { data, isLoading } = useAvailabilityQuery('2026-06-01');
 *   // data.technicians — array of UIAvailabilityEntry
 */

import { useQuery } from '@tanstack/react-query';
import { getAvailability } from '../api/bff';
import { queryKeys } from '../lib/queryKeys';
import type { UIAvailabilitySummary } from '../api/types';
import type { ApiError } from '../api/errors';

export function useAvailabilityQuery(date: string, enabled = true) {
  return useQuery<UIAvailabilitySummary, ApiError>({
    queryKey: queryKeys.availability.byDate(date),
    queryFn: () => getAvailability(date),
    enabled: enabled && date.length > 0,
  });
}
