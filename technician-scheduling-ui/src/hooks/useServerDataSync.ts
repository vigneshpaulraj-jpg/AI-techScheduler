/**
 * useServerDataSync — Bridge hook that hydrates the Zustand store from the API.
 *
 * MIGRATION STRATEGY:
 * This hook is the ONLY integration point between React Query and Zustand.
 * It fetches the full dashboard from the BFF and writes each data domain
 * into the Zustand store, replacing mock data with live server data.
 *
 * ARCHITECTURAL RULES:
 * - Components remain completely untouched — they still read from Zustand.
 * - This hook is the ONLY place that writes server data into the store.
 * - Zustand retains ownership of UI state (filters, modals, selections).
 * - React Query owns the server cache; Zustand owns the UI state.
 *
 * MIGRATION ORDER (one domain at a time):
 *   Phase 1 ✅ Technicians  — hydrated from BFF
 *   Phase 2 ✅ Jobs         — hydrated from BFF
 *   Phase 3 ✅ Leaves       — hydrated from BFF
 *   Phase 4 ✅ Assignments  — hydrated from BFF
 *
 * COEXISTENCE STRATEGY:
 * During the transition, the store still initializes from mock data.
 * Once this hook runs and the API responds successfully, server data
 * replaces mock data in the store. If the API is unavailable, mock
 * data remains as a fallback (graceful degradation).
 *
 * WRITE MUTATIONS:
 * Write operations (create assignment, create leave, create job) still
 * go through the store actions for immediate optimistic UI updates.
 * After the mutation succeeds, React Query cache invalidation triggers
 * a re-fetch, which re-runs this hook and syncs the store again.
 */

import { useEffect, useRef } from 'react';
import { useDashboard } from './useDashboard';
import { useScheduleStore } from '../store/useScheduleStore';
import type { UITechnician, UIJob, UIAssignment, UILeave } from '../api/types';
import type { Technician, Job, Assignment, Leave } from '../types';

// ---------------------------------------------------------------------------
// Type adapters — UIModel → store domain type
//
// The store uses the types from src/types/index.ts (the original UI types).
// The API layer uses UIModel types from src/api/types.ts.
// These are structurally compatible but declared separately.
// These adapters make the assignment explicit and type-safe.
// ---------------------------------------------------------------------------

function adaptTechnician(ui: UITechnician): Technician {
  return {
    id: ui.id,
    name: ui.name,
    region: ui.region,
    employmentType: ui.employmentType,
    skills: ui.skills,
    status: ui.status,
    shiftStart: ui.shiftStart,
    shiftEnd: ui.shiftEnd,
    avatarInitials: ui.avatarInitials,
  };
}

function adaptJob(ui: UIJob): Job {
  return {
    id: ui.id,
    title: ui.title,
    // inferJobType is already applied in the mapper; cast is safe
    type: (ui.type as Job['type']) ?? 'Maintenance',
    site: ui.site,
    requiredSkills: ui.requiredSkills,
    startDate: ui.startDate,
    endDate: ui.endDate,
    effortDays: ui.effortDays,
    status: ui.status,
  };
}

function adaptAssignment(ui: UIAssignment): Assignment {
  return {
    id: ui.id,
    jobId: ui.jobId,
    technicianId: ui.technicianId,
    startDate: ui.startDate,
    endDate: ui.endDate,
  };
}

function adaptLeave(ui: UILeave): Leave {
  return {
    id: ui.id,
    technicianId: ui.technicianId,
    type: ui.type,
    startDate: ui.startDate,
    endDate: ui.endDate,
    notes: ui.notes,
  };
}

// ---------------------------------------------------------------------------
// Main hook
// ---------------------------------------------------------------------------

export interface ServerDataSyncState {
  isLoading: boolean;
  isError: boolean;
  isSynced: boolean;
  error: Error | null;
  refetch: () => void;
}

export function useServerDataSync(): ServerDataSyncState {
  const { data, isLoading, isError, error, refetch } = useDashboard();

  // Track whether we've completed at least one successful sync
  const isSyncedRef = useRef(false);

  useEffect(() => {
    if (!data) return;

    // ── Phase 1: Technicians ──────────────────────────────────────────────
    const technicians = data.technicians.map(adaptTechnician);

    // ── Phase 2: Jobs ─────────────────────────────────────────────────────
    const jobs = data.jobs.map(adaptJob);

    // ── Phase 3: Leaves ───────────────────────────────────────────────────
    const leaves = data.leaves.map(adaptLeave);

    // ── Phase 4: Assignments ──────────────────────────────────────────────
    const assignments = data.assignments.map(adaptAssignment);

    // Write all domains into the Zustand store atomically.
    // This replaces mock data with live server data.
    // UI state (filters, modals, selections) is NOT touched.
    useScheduleStore.setState({
      technicians,
      jobs,
      assignments,
      leaves,
    });

    isSyncedRef.current = true;
  }, [data]);

  return {
    isLoading,
    isError,
    isSynced: isSyncedRef.current,
    error: error as Error | null,
    refetch,
  };
}
