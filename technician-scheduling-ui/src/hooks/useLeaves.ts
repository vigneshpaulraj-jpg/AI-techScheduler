/**
 * useLeaves — React Query hooks for leave data and mutations.
 *
 * Provides:
 * - useLeaves()       — query: fetch all leave records
 * - useCreateLeave()  — mutation: create a new leave record
 *
 * Usage:
 *   const { data: leaves, isLoading } = useLeaves();
 *
 *   const { mutate: createLeave, isPending, error } = useCreateLeave();
 *   createLeave({ technicianId, type, startDate, endDate, notes });
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getLeaves, createLeave } from '../api/bff';
import { queryKeys } from '../lib/queryKeys';
import type { UILeave, CreateLeaveRequest } from '../api/types';
import type { ApiError } from '../api/errors';

// ---------------------------------------------------------------------------
// Query
// ---------------------------------------------------------------------------

export function useLeaves() {
  return useQuery<UILeave[], ApiError>({
    queryKey: queryKeys.leaves.all(),
    queryFn: getLeaves,
  });
}

// ---------------------------------------------------------------------------
// Create mutation
// ---------------------------------------------------------------------------

export function useCreateLeave() {
  const queryClient = useQueryClient();

  return useMutation<UILeave, ApiError, CreateLeaveRequest>({
    mutationFn: createLeave,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.leaves.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.availability.all() });
    },
  });
}
