/**
 * Centralized React Query key factory.
 *
 * Using a factory pattern ensures:
 * - No magic strings scattered across hooks
 * - Hierarchical invalidation (e.g., invalidate all 'assignments' at once)
 * - Type-safe key construction
 *
 * Usage:
 *   queryClient.invalidateQueries({ queryKey: queryKeys.assignments.all() })
 *   queryClient.invalidateQueries({ queryKey: queryKeys.availability.byDate('2026-06-01') })
 */

export const queryKeys = {
  dashboard: {
    all: () => ['dashboard'] as const,
  },

  technicians: {
    all: () => ['technicians'] as const,
  },

  jobs: {
    all: () => ['jobs'] as const,
  },

  assignments: {
    all: () => ['assignments'] as const,
  },

  leaves: {
    all: () => ['leaves'] as const,
  },

  availability: {
    all: () => ['availability'] as const,
    byDate: (date: string) => ['availability', date] as const,
  },
} as const;
