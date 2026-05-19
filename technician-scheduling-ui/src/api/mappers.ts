/**
 * Mapper / Adapter layer.
 *
 * RESPONSIBILITY:
 * This is the ONLY place where BFF DTOs are translated into UI models.
 * Components and hooks MUST consume UI models, never BFF DTOs directly.
 *
 * RULES:
 * - No business logic here — pure field mapping only.
 * - Preserve all fields the UI currently expects.
 * - Add compatibility shims where BFF shape differs from existing UI shape.
 * - Shield UI from future BFF/backend contract changes.
 *
 * COMPATIBILITY NOTES:
 * - The existing UI Job type has a `type` field (Maintenance/Inspection/Repair).
 *   The BFF does not return this field — we default to 'Maintenance' until
 *   the backend adds a jobType field. This is documented below.
 * - Assignment.startDate/endDate in the UI are single-day (assignmentDate).
 *   The BFF already maps these correctly; we pass them through.
 */

import type {
  BFFTechnicianDTO,
  BFFJobDTO,
  BFFAssignmentDTO,
  BFFLeaveDTO,
  BFFDashboardDTO,
  BFFAvailabilityEntryDTO,
  BFFAvailabilitySummaryDTO,
  UITechnician,
  UIJob,
  UIAssignment,
  UILeave,
  UIDashboard,
  UIAvailabilityEntry,
  UIAvailabilitySummary,
} from './types';

// ---------------------------------------------------------------------------
// Technician mapper
// ---------------------------------------------------------------------------

export function mapBFFTechnicianToUI(dto: BFFTechnicianDTO): UITechnician {
  return {
    id: dto.id,
    name: dto.name,
    region: dto.region,
    // BFF already translates: Full-Time → Permanent, Part-Time/Contract → Contractor
    employmentType: dto.displayEmploymentType as 'Permanent' | 'Contractor',
    skills: dto.skills,
    // BFF computes displayStatus from today's assignments + leaves
    status: dto.displayStatus,
    shiftStart: dto.shiftStart,
    shiftEnd: dto.shiftEnd,
    // BFF computes avatarInitials from name
    avatarInitials: dto.avatarInitials,
  };
}

// ---------------------------------------------------------------------------
// Job mapper
// ---------------------------------------------------------------------------

/**
 * Derive a UI-compatible job type from the job title.
 *
 * COMPATIBILITY NOTE:
 * The backend Job domain model does not have a `type` field — it uses
 * `title` and `description` instead. The UI currently expects a `type`
 * field ('Maintenance' | 'Inspection' | 'Repair').
 *
 * This function infers the type from the title as a temporary shim.
 * TODO: Add a `jobType` field to the backend Job domain model.
 */
function inferJobType(title: string): string {
  const lower = title.toLowerCase();
  if (lower.includes('inspection') || lower.includes('inspect')) return 'Inspection';
  if (lower.includes('repair') || lower.includes('fix') || lower.includes('replace')) return 'Repair';
  return 'Maintenance'; // safe default
}

export function mapBFFJobToUI(dto: BFFJobDTO): UIJob {
  return {
    id: dto.id,
    title: dto.title,
    // Infer type from title until backend adds a jobType field
    type: inferJobType(dto.title),
    // BFF maps region → site as a temporary compatibility alias
    site: dto.site,
    requiredSkills: dto.requiredSkills,
    // BFF derives startDate/endDate from scheduledDate + estimatedDuration
    startDate: dto.startDate,
    endDate: dto.endDate,
    effortDays: dto.effortDays,
    // BFF simplifies to 'Assigned' | 'Unassigned'
    status: dto.displayStatus,
    // Preserve extra fields for future UI features
    description: dto.description,
    priority: dto.priority,
    region: dto.region,
  };
}

// ---------------------------------------------------------------------------
// Assignment mapper
// ---------------------------------------------------------------------------

export function mapBFFAssignmentToUI(dto: BFFAssignmentDTO): UIAssignment {
  return {
    id: dto.id,
    jobId: dto.jobId,
    technicianId: dto.technicianId,
    // BFF maps assignmentDate → startDate/endDate (single-day allocation)
    startDate: dto.startDate,
    endDate: dto.endDate,
    // Preserve scheduling precision fields for future intra-day views
    assignmentDate: dto.assignmentDate,
    startTime: dto.startTime,
    endTime: dto.endTime,
  };
}

// ---------------------------------------------------------------------------
// Leave mapper
// ---------------------------------------------------------------------------

export function mapBFFLeaveToUI(dto: BFFLeaveDTO): UILeave {
  return {
    id: dto.id,
    technicianId: dto.technicianId,
    type: dto.type,
    startDate: dto.startDate,
    endDate: dto.endDate,
    notes: dto.notes,
  };
}

// ---------------------------------------------------------------------------
// Dashboard mapper
// ---------------------------------------------------------------------------

export function mapBFFDashboardToUI(dto: BFFDashboardDTO): UIDashboard {
  return {
    technicians: dto.technicians.map(mapBFFTechnicianToUI),
    jobs: dto.jobs.map(mapBFFJobToUI),
    assignments: dto.assignments.map(mapBFFAssignmentToUI),
    leaves: dto.leaves.map(mapBFFLeaveToUI),
    skills: dto.skills,
    stats: {
      totalTechnicians: dto.stats.totalTechnicians,
      availableTechnicians: dto.stats.availableTechnicians,
      assignedTechnicians: dto.stats.assignedTechnicians,
      techniciansOnLeave: dto.stats.techniciansOnLeave,
      totalJobs: dto.stats.totalJobs,
      assignedJobs: dto.stats.assignedJobs,
      unassignedJobs: dto.stats.unassignedJobs,
      totalAssignments: dto.stats.totalAssignments,
      activeAssignments: dto.stats.activeAssignments,
    },
  };
}

// ---------------------------------------------------------------------------
// Availability mapper
// ---------------------------------------------------------------------------

export function mapBFFAvailabilityEntryToUI(dto: BFFAvailabilityEntryDTO): UIAvailabilityEntry {
  return {
    technician: mapBFFTechnicianToUI(dto.technician),
    available: dto.available,
    onLeave: dto.onLeave,
    assignedOnDate: dto.assignedOnDate,
  };
}

export function mapBFFAvailabilitySummaryToUI(dto: BFFAvailabilitySummaryDTO): UIAvailabilitySummary {
  return {
    queryDate: dto.queryDate,
    totalTechnicians: dto.totalTechnicians,
    availableCount: dto.availableCount,
    unavailableCount: dto.unavailableCount,
    technicians: dto.technicians.map(mapBFFAvailabilityEntryToUI),
  };
}
