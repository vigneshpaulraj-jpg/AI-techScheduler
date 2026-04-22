import type { Technician, Job, Assignment, Leave } from '../types';

/**
 * Represents a technician's availability status for a specific job
 */
export interface TechnicianAvailability {
  technician: Technician;
  isAvailable: boolean;
  workloadPercent: number;
  conflicts: string[];
  matchingSkills: string[];
}

/**
 * Check if two date ranges overlap using the formula: startA <= endB && endA >= startB
 */
export function hasDateOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  return startA <= endB && endA >= startB;
}

/**
 * Strict skill match — technician must have EVERY required skill.
 * Partial matches are not accepted.
 *
 * @returns true only when technician.skills contains all of job.requiredSkills
 */
export function hasAllRequiredSkills(job: Job, technician: Technician): boolean {
  return job.requiredSkills.every((skill) => technician.skills.includes(skill));
}

/**
 * Returns the list of required skills the technician is missing.
 * Empty array means the technician qualifies.
 */
export function getMissingSkills(job: Job, technician: Technician): string[] {
  return job.requiredSkills.filter((skill) => !technician.skills.includes(skill));
}

/**
 * Get available technicians for a job with compatibility information
 * 
 * Returns technicians who:
 * 1. Have at least one required skill
 * 2. Have no overlapping assignments in the date range
 * 3. Have no leave covering the date range
 * 
 * Also includes incompatible technicians with reasons for incompatibility.
 * 
 * @param job - The job to check availability for
 * @param technicians - List of all technicians
 * @param assignments - List of all assignments
 * @param leaves - List of all leave periods
 * @returns Array of technician availability information
 */
export function getAvailableTechnicians(
  job: Job,
  technicians: Technician[],
  assignments: Assignment[],
  leaves: Leave[]
): TechnicianAvailability[] {
  return technicians.map((technician) => {
    const conflicts: string[] = [];
    
    // Check skill matching — ALL required skills must be present (strict match)
    const matchingSkills = technician.skills.filter((skill) =>
      job.requiredSkills.includes(skill)
    );
    const missingSkills = getMissingSkills(job, technician);

    if (missingSkills.length > 0) {
      conflicts.push(
        `Missing skill${missingSkills.length > 1 ? 's' : ''}: ${missingSkills.join(', ')}`
      );
    }
    
    // Check for overlapping assignments
    const technicianAssignments = assignments.filter(
      (assignment) => assignment.technicianId === technician.id
    );
    
    for (const assignment of technicianAssignments) {
      if (
        hasDateOverlap(
          job.startDate,
          job.endDate,
          assignment.startDate,
          assignment.endDate
        )
      ) {
        conflicts.push(`Overlap with assignment ${assignment.jobId}`);
      }
    }
    
    // Check for overlapping leave periods
    const technicianLeaves = leaves.filter(
      (leave) => leave.technicianId === technician.id
    );
    
    for (const leave of technicianLeaves) {
      if (
        hasDateOverlap(
          job.startDate,
          job.endDate,
          leave.startDate,
          leave.endDate
        )
      ) {
        conflicts.push(`Overlap with ${leave.type.toLowerCase()}`);
      }
    }
    
    // Calculate workload percentage
    // Count days in the job's date range that the technician is already assigned
    const jobStartDate = new Date(job.startDate);
    const jobEndDate = new Date(job.endDate);
    const totalDaysInRange = Math.ceil(
      (jobEndDate.getTime() - jobStartDate.getTime()) / (1000 * 60 * 60 * 24)
    ) + 1;
    
    let assignedDays = 0;
    for (const assignment of technicianAssignments) {
      const assignmentStart = new Date(assignment.startDate);
      const assignmentEnd = new Date(assignment.endDate);
      
      // Calculate overlap days
      const overlapStart = new Date(
        Math.max(jobStartDate.getTime(), assignmentStart.getTime())
      );
      const overlapEnd = new Date(
        Math.min(jobEndDate.getTime(), assignmentEnd.getTime())
      );
      
      if (overlapStart <= overlapEnd) {
        const overlapDays = Math.ceil(
          (overlapEnd.getTime() - overlapStart.getTime()) / (1000 * 60 * 60 * 24)
        ) + 1;
        assignedDays += overlapDays;
      }
    }
    
    const workloadPercent = Math.min(
      100,
      Math.round((assignedDays / totalDaysInRange) * 100)
    );
    
    return {
      technician,
      isAvailable: conflicts.length === 0,
      workloadPercent,
      conflicts,
      matchingSkills,
    };
  });
}
