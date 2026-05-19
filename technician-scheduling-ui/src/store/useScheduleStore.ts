import { create } from 'zustand';
import type {
  Technician,
  Job,
  Assignment,
  Leave,
  AuditEntry,
  TechnicianStatus,
} from '../types';
import { isDateInRange } from '../utils/dateUtils';

/**
 * MIGRATION NOTE:
 * The store no longer initializes from mock data.
 * Data is hydrated from the API via useServerDataSync (DataSyncProvider).
 * Mock data files in src/data/ are preserved as reference/fallback.
 *
 * Zustand now owns ONLY:
 * - UI state (filters, modals, selections, view mode)
 * - Transient write state (optimistic adds from mutations)
 * - Audit log
 *
 * Server state (technicians, jobs, assignments, leaves) is owned by
 * React Query and synced into the store by useServerDataSync.
 */

interface ScheduleStore {
  // Data state
  technicians: Technician[];
  jobs: Job[];
  assignments: Assignment[];
  leaves: Leave[];
  auditLog: AuditEntry[];

  // UI state
  viewMode: 'day' | 'week';
  selectedJobId: string | null;
  selectedTechnicianId: string | null;
  filterSkills: string[];
  filterRegion: string | null;
  isJobPanelOpen: boolean;
  isActivityLogOpen: boolean;
  isAddJobModalOpen: boolean;
  assignmentModalJob: Job | null;
  leaveModalTechnicianId: string | null;

  // Actions (to be implemented in Task 5.2)
  setViewMode: (mode: 'day' | 'week') => void;
  addAssignment: (assignment: Assignment) => void;
  addLeave: (leave: Leave) => void;
  removeAssignment: (id: string) => void;
  moveAssignment: (
    id: string,
    newTechnicianId: string,
    newStart: string,
    newEnd: string
  ) => void;
  setFilterSkills: (skills: string[]) => void;
  setFilterRegion: (region: string | null) => void;
  addJob: (job: Job) => void;
  openAssignmentModal: (job: Job) => void;
  closeAssignmentModal: () => void;
  openLeaveModal: (technicianId: string) => void;
  closeLeaveModal: () => void;
  logAction: (message: string) => void;
  updateTechnician: (id: string, updates: Partial<Omit<Technician, 'id' | 'name'>>) => void;

  // Computed selectors (Task 5.3)
  getTechnicianStatus: (technicianId: string) => TechnicianStatus;
}

export const useScheduleStore = create<ScheduleStore>((set) => ({
  // Initialize data state as empty — hydrated by DataSyncProvider via useServerDataSync
  technicians: [],
  jobs: [],
  assignments: [],
  leaves: [],
  auditLog: [],

  // Initialize UI state with defaults
  viewMode: 'week',
  selectedJobId: null,
  selectedTechnicianId: null,
  filterSkills: [],
  filterRegion: null,
  isJobPanelOpen: true,
  isActivityLogOpen: false,
  isAddJobModalOpen: false,
  assignmentModalJob: null,
  leaveModalTechnicianId: null,

  // Actions (implemented in Task 5.2)
  setViewMode: (mode) => set({ viewMode: mode }),

  addAssignment: (assignment) =>
    set((state) => {
      // Add the new assignment
      const newAssignments = [...state.assignments, assignment];

      // Update the job status to "Assigned"
      const updatedJobs = state.jobs.map((job) =>
        job.id === assignment.jobId ? { ...job, status: 'Assigned' as const } : job
      );

      return {
        assignments: newAssignments,
        jobs: updatedJobs,
      };
    }),

  addLeave: (leave) => set((state) => ({ leaves: [...state.leaves, leave] })),

  removeAssignment: (id) =>
    set((state) => {
      // Find the assignment being removed
      const removedAssignment = state.assignments.find((a) => a.id === id);
      if (!removedAssignment) return state;

      // Remove the assignment
      const newAssignments = state.assignments.filter((a) => a.id !== id);

      // Check if there are any other assignments for the same job
      const hasOtherAssignments = newAssignments.some(
        (a) => a.jobId === removedAssignment.jobId
      );

      // Update job status to "Unassigned" if no other assignments exist
      const updatedJobs = state.jobs.map((job) =>
        job.id === removedAssignment.jobId && !hasOtherAssignments
          ? { ...job, status: 'Unassigned' as const }
          : job
      );

      return {
        assignments: newAssignments,
        jobs: updatedJobs,
      };
    }),

  moveAssignment: (id, newTechnicianId, newStart, newEnd) =>
    set((state) => ({
      assignments: state.assignments.map((a) =>
        a.id === id
          ? { ...a, technicianId: newTechnicianId, startDate: newStart, endDate: newEnd }
          : a
      ),
    })),

  setFilterSkills: (skills) => set({ filterSkills: skills }),

  setFilterRegion: (region) => set({ filterRegion: region }),

  addJob: (job) => set((state) => ({ jobs: [...state.jobs, job] })),

  openAssignmentModal: (job) => set({ assignmentModalJob: job }),

  closeAssignmentModal: () => set({ assignmentModalJob: null }),

  openLeaveModal: (technicianId) => set({ leaveModalTechnicianId: technicianId }),

  closeLeaveModal: () => set({ leaveModalTechnicianId: null }),

  logAction: (message) =>
    set((state) => {
      // Determine audit entry type based on message content
      let type: 'assign' | 'leave' | 'remove' = 'assign';
      const lowerMessage = message.toLowerCase();

      if (lowerMessage.includes('leave') || lowerMessage.includes('training') || lowerMessage.includes('blocked')) {
        type = 'leave';
      } else if (lowerMessage.includes('remove') || lowerMessage.includes('unassign') || lowerMessage.includes('deleted')) {
        type = 'remove';
      }

      return {
        auditLog: [
          {
            id: `audit-${Date.now()}`,
            message,
            timestamp: new Date(),
            type,
          },
          ...state.auditLog,
        ],
      };
    }),

  updateTechnician: (id, updates) =>
    set((state) => ({
      technicians: state.technicians.map((tech) =>
        tech.id === id ? { ...tech, ...updates } : tech
      ),
    })),

  // Computed selector (Task 5.3)
  getTechnicianStatus: (technicianId: string): TechnicianStatus => {
    const state = useScheduleStore.getState();
    const today = new Date().toISOString().split('T')[0]; // Get today's date in ISO format (YYYY-MM-DD)

    // Priority 1: Check if technician has active leave today
    const hasActiveLeave = state.leaves.some(
      (leave) =>
        leave.technicianId === technicianId &&
        isDateInRange(today, leave.startDate, leave.endDate)
    );

    if (hasActiveLeave) {
      return 'On Leave';
    }

    // Priority 2: Check if technician has active assignment today
    const hasActiveAssignment = state.assignments.some(
      (assignment) =>
        assignment.technicianId === technicianId &&
        isDateInRange(today, assignment.startDate, assignment.endDate)
    );

    if (hasActiveAssignment) {
      return 'Assigned';
    }

    // Default: Available
    return 'Available';
  },
}));
