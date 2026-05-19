/**
 * BFF API Service Layer.
 *
 * RESPONSIBILITY:
 * This module is the ONLY place that knows about BFF endpoint URLs.
 * It fetches raw BFF DTOs and passes them to mappers before returning.
 *
 * RULES:
 * - All functions return UI models (never raw BFF DTOs).
 * - All HTTP calls go through apiGet/apiPost/apiDelete from client.ts.
 * - No business logic here — fetch, map, return.
 * - Components and hooks MUST NOT call these functions directly;
 *   they go through React Query hooks in src/hooks/.
 */

import { apiGet, apiPost, apiDelete } from './client';
import {
  mapBFFDashboardToUI,
  mapBFFJobToUI,
  mapBFFAssignmentToUI,
  mapBFFAvailabilitySummaryToUI,
  mapBFFTechnicianToUI,
  mapBFFLeaveToUI,
} from './mappers';
import type {
  BFFDashboardDTO,
  BFFJobDTO,
  BFFAssignmentDTO,
  BFFAvailabilitySummaryDTO,
  BFFTechnicianDTO,
  BFFLeaveDTO,
  CreateAssignmentRequest,
  CreateLeaveRequest,
  CreateJobRequest,
  UIDashboard,
  UIJob,
  UIAssignment,
  UIAvailabilitySummary,
  UITechnician,
  UILeave,
} from './types';

// ---------------------------------------------------------------------------
// Read endpoints
// ---------------------------------------------------------------------------

/**
 * Fetch the full frontend dashboard from /bff/frontend/dashboard.
 * Returns all scheduling data pre-translated into UI models.
 */
export async function getDashboard(): Promise<UIDashboard> {
  const dto = await apiGet<BFFDashboardDTO>('/bff/frontend/dashboard');
  return mapBFFDashboardToUI(dto);
}

/**
 * Fetch all technicians from /bff/frontend/dashboard (via dashboard endpoint).
 * Extracts and returns only the technicians array.
 */
export async function getTechnicians(): Promise<UITechnician[]> {
  const dto = await apiGet<BFFDashboardDTO>('/bff/frontend/dashboard');
  return dto.technicians.map(mapBFFTechnicianToUI);
}

/**
 * Fetch all jobs from /bff/frontend/jobs.
 */
export async function getJobs(): Promise<UIJob[]> {
  const dtos = await apiGet<BFFJobDTO[]>('/bff/frontend/jobs');
  return dtos.map(mapBFFJobToUI);
}

/**
 * Fetch all assignments from /bff/frontend/assignments.
 */
export async function getAssignments(): Promise<UIAssignment[]> {
  const dtos = await apiGet<BFFAssignmentDTO[]>('/bff/frontend/assignments');
  return dtos.map(mapBFFAssignmentToUI);
}

/**
 * Fetch all leaves from /bff/frontend/dashboard (via dashboard endpoint).
 * Extracts and returns only the leaves array.
 */
export async function getLeaves(): Promise<UILeave[]> {
  const dto = await apiGet<BFFDashboardDTO>('/bff/frontend/dashboard');
  return dto.leaves.map(mapBFFLeaveToUI);
}

/**
 * Fetch technician availability for a specific date.
 * @param date - ISO date string (YYYY-MM-DD)
 */
export async function getAvailability(date: string): Promise<UIAvailabilitySummary> {
  const dto = await apiGet<BFFAvailabilitySummaryDTO>('/bff/frontend/availability', { date });
  return mapBFFAvailabilitySummaryToUI(dto);
}

// ---------------------------------------------------------------------------
// Write endpoints
// ---------------------------------------------------------------------------

/**
 * Create a new assignment.
 * Returns the created assignment as a UI model.
 */
export async function createAssignment(request: CreateAssignmentRequest): Promise<UIAssignment> {
  const dto = await apiPost<CreateAssignmentRequest, BFFAssignmentDTO>(
    '/assignments',
    request
  );
  return mapBFFAssignmentToUI(dto);
}

/**
 * Delete an assignment by ID.
 */
export async function deleteAssignment(assignmentId: string): Promise<void> {
  await apiDelete(`/assignments/${assignmentId}`);
}

/**
 * Create a new leave record.
 * Returns the created leave as a UI model.
 */
export async function createLeave(request: CreateLeaveRequest): Promise<UILeave> {
  const dto = await apiPost<CreateLeaveRequest, BFFLeaveDTO>('/leaves', request);
  return mapBFFLeaveToUI(dto);
}

/**
 * Create a new job.
 * Returns the created job as a UI model.
 */
export async function createJob(request: CreateJobRequest): Promise<UIJob> {
  const dto = await apiPost<CreateJobRequest, BFFJobDTO>('/jobs', request);
  return mapBFFJobToUI(dto);
}
