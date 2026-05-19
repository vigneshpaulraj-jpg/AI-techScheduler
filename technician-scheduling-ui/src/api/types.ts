/**
 * BFF Frontend DTO types — shapes returned by /bff/frontend/* endpoints.
 *
 * IMPORTANT: These types mirror the backend BFF response shapes exactly.
 * They MUST NOT be used directly inside UI components or Zustand state.
 * All translation from BFF DTOs → UI models happens in mappers.ts.
 *
 * Naming convention: BFF* prefix for backend DTO types, UI* prefix for UI models.
 */

// ---------------------------------------------------------------------------
// BFF Frontend DTOs (backend contract)
// ---------------------------------------------------------------------------

export interface BFFTechnicianDTO {
  // Core identity
  id: string;
  name: string;
  skills: string[];
  shiftStart: string;
  shiftEnd: string;

  // Frontend visualization fields (computed by BFF)
  avatarInitials: string;
  displayStatus: 'Available' | 'Assigned' | 'On Leave';
  displayEmploymentType: 'Permanent' | 'Contractor';

  // Preserved domain fields
  region: string;
  status: string;           // backend value: 'Active' | 'Inactive'
  employmentType: string;   // backend value: 'Full-Time' | 'Part-Time' | 'Contract'
}

export interface BFFJobDTO {
  // Core identity
  id: string;
  title: string;
  requiredSkills: string[];

  // Frontend visualization fields (derived by BFF)
  site: string;             // temporary alias for region
  startDate: string;        // YYYY-MM-DD
  endDate: string;          // YYYY-MM-DD
  effortDays: number;
  displayStatus: 'Assigned' | 'Unassigned';

  // Preserved domain fields
  scheduledDate: string;
  estimatedDuration: number;
  region: string;
  status: string;           // full backend status
  description: string;
  priority: string;
}

export interface BFFAssignmentDTO {
  // Core identity
  id: string;
  jobId: string;
  technicianId: string;

  // Frontend visualization fields (mapped by BFF)
  startDate: string;        // == assignmentDate (single-day allocation)
  endDate: string;          // == assignmentDate (single-day allocation)

  // Preserved domain fields
  assignmentDate: string;
  startTime: string;        // HH:MM
  endTime: string;          // HH:MM
  status: string;           // 'Active' | 'Completed' | 'Cancelled'
}

export interface BFFLeaveDTO {
  id: string;
  technicianId: string;
  type: 'Leave' | 'Training' | 'Blocked';
  startDate: string;
  endDate: string;
  notes?: string;
}

export interface BFFDashboardStatsDTO {
  totalTechnicians: number;
  availableTechnicians: number;
  assignedTechnicians: number;
  techniciansOnLeave: number;
  totalJobs: number;
  assignedJobs: number;
  unassignedJobs: number;
  totalAssignments: number;
  activeAssignments: number;
}

export interface BFFDashboardDTO {
  stats: BFFDashboardStatsDTO;
  technicians: BFFTechnicianDTO[];
  jobs: BFFJobDTO[];
  assignments: BFFAssignmentDTO[];
  leaves: BFFLeaveDTO[];
  skills: string[];
}

export interface BFFAvailabilityEntryDTO {
  technician: BFFTechnicianDTO;
  available: boolean;
  onLeave: boolean;
  assignedOnDate: boolean;
  assignmentsOnDate: BFFAssignmentDTO[];
  leavesOnDate: BFFLeaveDTO[];
}

export interface BFFAvailabilitySummaryDTO {
  queryDate: string;
  totalTechnicians: number;
  availableCount: number;
  unavailableCount: number;
  technicians: BFFAvailabilityEntryDTO[];
}

// ---------------------------------------------------------------------------
// Write request DTOs (sent to backend)
// ---------------------------------------------------------------------------

export interface CreateAssignmentRequest {
  technicianId: string;
  jobId: string;
  assignmentDate: string;   // YYYY-MM-DD
  startTime: string;        // HH:MM
  endTime: string;          // HH:MM
}

export interface CreateLeaveRequest {
  technicianId: string;
  type: 'Leave' | 'Training' | 'Blocked';
  startDate: string;
  endDate: string;
  notes?: string;
}

export interface CreateJobRequest {
  title: string;
  description: string;
  region: string;
  requiredSkills: string[];
  scheduledDate: string;
  estimatedDuration: number;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
}

// ---------------------------------------------------------------------------
// UI Model types — used inside components and Zustand store
//
// These are intentionally separate from BFF DTOs.
// Components MUST only consume these types, never BFF* types directly.
// ---------------------------------------------------------------------------

export interface UITechnician {
  id: string;
  name: string;
  region: string;
  employmentType: 'Permanent' | 'Contractor';
  skills: string[];
  status: 'Available' | 'Assigned' | 'On Leave';
  shiftStart: string;
  shiftEnd: string;
  avatarInitials: string;
}

export interface UIJob {
  id: string;
  title: string;
  type: string;             // 'Maintenance' | 'Inspection' | 'Repair' etc.
  site: string;
  requiredSkills: string[];
  startDate: string;
  endDate: string;
  effortDays: number;
  status: 'Assigned' | 'Unassigned';
  // Extra fields preserved for future UI features
  description?: string;
  priority?: string;
  region?: string;
}

export interface UIAssignment {
  id: string;
  jobId: string;
  technicianId: string;
  startDate: string;
  endDate: string;
  // Preserved scheduling precision fields
  assignmentDate?: string;
  startTime?: string;
  endTime?: string;
}

export interface UILeave {
  id: string;
  technicianId: string;
  type: 'Leave' | 'Training' | 'Blocked';
  startDate: string;
  endDate: string;
  notes?: string;
}

export interface UIDashboard {
  technicians: UITechnician[];
  jobs: UIJob[];
  assignments: UIAssignment[];
  leaves: UILeave[];
  skills: string[];
  stats: {
    totalTechnicians: number;
    availableTechnicians: number;
    assignedTechnicians: number;
    techniciansOnLeave: number;
    totalJobs: number;
    assignedJobs: number;
    unassignedJobs: number;
    totalAssignments: number;
    activeAssignments: number;
  };
}

export interface UIAvailabilityEntry {
  technician: UITechnician;
  available: boolean;
  onLeave: boolean;
  assignedOnDate: boolean;
}

export interface UIAvailabilitySummary {
  queryDate: string;
  totalTechnicians: number;
  availableCount: number;
  unavailableCount: number;
  technicians: UIAvailabilityEntry[];
}
