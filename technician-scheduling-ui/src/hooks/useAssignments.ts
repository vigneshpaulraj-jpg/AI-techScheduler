/**
 * useAssignments — React Query hooks for assignment data and mutations.
 *
 * Provides:
 * - useAssignments()       — query: fetch all assignments
 * - useCreateAssignment()  — mutation: create a new assignment
 * - useDeleteAssignment()  — mutation: delete an assignment
 *
 * Cache invalidation:
 * - After create/delete, invalidates assignments + dashboard + jobs
 *   so all dependent UI reflects the updated state.
 *
 * Usage:
 *   const { data: assignments, isLoading } = useAssignments();
 *
 *   const { mutate: createAssignment, isPending } = useCreateAssignment();
 *   createAssignment({ technicianId, jobId, assignmentDate, startTime, endTime });
 *
 *   const { mutate: deleteAssignment } = useDeleteAssignment();
 *   deleteAssignment('assignment-id');
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getAssignments, createAssignment, deleteAssignment } from '../api/bff';
import { queryKeys } from '../lib/queryKeys';
import type { UIAssignment, CreateAssignmentRequest } from '../api/types';
import type { ApiError } from '../api/errors';

// ---------------------------------------------------------------------------
// Query
// ---------------------------------------------------------------------------

export function useAssignments() {
  return useQuery<UIAssignment[], ApiError>({
    queryKey: queryKeys.assignments.all(),
    queryFn: getAssignments,
  });
}

// ---------------------------------------------------------------------------
// Create mutation
// ---------------------------------------------------------------------------

export function useCreateAssignment() {
  const queryClient = useQueryClient();

  return useMutation<UIAssignment, ApiError, CreateAssignmentRequest>({
    mutationFn: createAssignment,
    onSuccess: () => {
      // Invalidate all related caches so UI reflects the new assignment
      queryClient.invalidateQueries({ queryKey: queryKeys.assignments.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.jobs.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.availability.all() });
    },
  });
}

// ---------------------------------------------------------------------------
// Delete mutation
// ---------------------------------------------------------------------------

export function useDeleteAssignment() {
  const queryClient = useQueryClient();

  return useMutation<void, ApiError, string>({
    mutationFn: deleteAssignment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.assignments.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.jobs.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.availability.all() });
    },
  });
}
