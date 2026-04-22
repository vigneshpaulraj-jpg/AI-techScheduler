// Union types
export type EmploymentType = 'Permanent' | 'Contractor';
export type TechnicianStatus = 'Available' | 'Assigned' | 'On Leave';
export type JobType = 'Maintenance' | 'Inspection' | 'Repair';
export type AssignmentStatus = 'Unassigned' | 'Assigned';
export type LeaveType = 'Leave' | 'Training' | 'Blocked';
export type AuditEntryType = 'assign' | 'leave' | 'remove';

export interface Technician {
  id: string;
  name: string;
  region: string;
  employmentType: EmploymentType;
  skills: string[];
  status: TechnicianStatus;
  shiftStart: string; // "08:00"
  shiftEnd: string;   // "17:00"
  avatarInitials: string;
}

export interface Job {
  id: string;
  title: string;
  type: JobType;
  site: string;
  requiredSkills: string[];
  startDate: string; // ISO date "2025-05-01"
  endDate: string;
  effortDays: number;
  status: AssignmentStatus;
}

export interface Assignment {
  id: string;
  jobId: string;
  technicianId: string;
  startDate: string;
  endDate: string;
}

export interface Leave {
  id: string;
  technicianId: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  notes?: string;
}

export interface AuditEntry {
  id: string;
  message: string;
  timestamp: Date;
  type: AuditEntryType;
}

export const SKILLS: string[] = [
  'Solar O&M',
  'Inverter Maintenance',
  'Electrical L2',
  'Wind Turbine',
  'HV Switching',
  'SCADA',
  'Civil Works',
];

export const REGIONS: string[] = ['North', 'South', 'West'];
