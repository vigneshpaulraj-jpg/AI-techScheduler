import type { Assignment } from '../types';

/**
 * Mock data: Pre-seeded assignments linking jobs to technicians
 * 
 * Assignment Strategy:
 * - Links all 14 "Assigned" jobs to appropriate technicians
 * - Matches technician skills with job required skills
 * - Avoids overlapping assignments for the same technician
 * - Uses realistic assignment IDs (ASG-XXXX format)
 * - Covers date ranges from March-July 2026
 * 
 * Skill Matching Logic:
 * - Technician must have at least one required skill from the job
 * - Preference given to technicians with multiple matching skills
 * - Regional distribution considered for realistic scheduling
 */
export const assignments: Assignment[] = [
  // March 2026 Assignments
  {
    id: 'ASG-2001',
    jobId: 'WO-1001', // Quarterly Panel Inspection (Solar O&M, SCADA)
    technicianId: 'tech-001', // Arjun Mehta - North (Solar O&M, SCADA, Electrical L2)
    startDate: '2026-03-05',
    endDate: '2026-03-08',
  },
  {
    id: 'ASG-2002',
    jobId: 'WO-1002', // Inverter Replacement (Inverter Maintenance, Electrical L2)
    technicianId: 'tech-004', // Neha Gupta - North (SCADA, Inverter Maintenance, Electrical L2)
    startDate: '2026-03-10',
    endDate: '2026-03-14',
  },
  {
    id: 'ASG-2003',
    jobId: 'WO-1004', // SCADA System Upgrade (SCADA, Electrical L2)
    technicianId: 'tech-006', // Anjali Reddy - North (HV Switching, SCADA, Electrical L2)
    startDate: '2026-03-22',
    endDate: '2026-03-25',
  },

  // April 2026 Assignments
  {
    id: 'ASG-2004',
    jobId: 'WO-1005', // Annual Safety Inspection (Solar O&M, HV Switching)
    technicianId: 'tech-009', // Suresh Babu - South (Solar O&M, HV Switching, Civil Works)
    startDate: '2026-04-01',
    endDate: '2026-04-03',
  },
  {
    id: 'ASG-2005',
    jobId: 'WO-1007', // Turbine Blade Maintenance (Wind Turbine, Civil Works)
    technicianId: 'tech-015', // Sanjay Shah - West (Wind Turbine, Civil Works, Electrical L2)
    startDate: '2026-04-08',
    endDate: '2026-04-15',
  },
  {
    id: 'ASG-2006',
    jobId: 'WO-1008', // Inverter Performance Check (Inverter Maintenance, SCADA)
    technicianId: 'tech-007', // Karthik Iyer - South (Solar O&M, Inverter Maintenance, SCADA)
    startDate: '2026-04-12',
    endDate: '2026-04-13',
  },
  {
    id: 'ASG-2007',
    jobId: 'WO-1010', // Routine Panel Cleaning (Solar O&M)
    technicianId: 'tech-002', // Priya Sharma - North (Solar O&M, Inverter Maintenance)
    startDate: '2026-04-20',
    endDate: '2026-04-23',
  },

  // May 2026 Assignments
  {
    id: 'ASG-2008',
    jobId: 'WO-1011', // HV Switchgear Inspection (HV Switching, Electrical L2)
    technicianId: 'tech-014', // Pooja Desai - West (Electrical L2, HV Switching)
    startDate: '2026-05-01',
    endDate: '2026-05-02',
  },
  {
    id: 'ASG-2009',
    jobId: 'WO-1013', // Quarterly Turbine Service (Wind Turbine, HV Switching)
    technicianId: 'tech-011', // Ravi Krishnan - South (Wind Turbine, HV Switching)
    startDate: '2026-05-08',
    endDate: '2026-05-14',
  },
  {
    id: 'ASG-2010',
    jobId: 'WO-1014', // SCADA Communication Check (SCADA)
    technicianId: 'tech-010', // Divya Menon - South (Inverter Maintenance, SCADA, Electrical L2)
    startDate: '2026-05-12',
    endDate: '2026-05-12',
  },
  {
    id: 'ASG-2011',
    jobId: 'WO-1015', // Panel Array Realignment (Solar O&M, Civil Works)
    technicianId: 'tech-005', // Vikram Singh - North (Solar O&M, Civil Works)
    startDate: '2026-05-15',
    endDate: '2026-05-20',
  },

  // June 2026 Assignments
  {
    id: 'ASG-2012',
    jobId: 'WO-1017', // Inverter Firmware Update (Inverter Maintenance, SCADA)
    technicianId: 'tech-016', // Kavita Joshi - West (Solar O&M, Inverter Maintenance, SCADA)
    startDate: '2026-06-02',
    endDate: '2026-06-05',
  },
  {
    id: 'ASG-2013',
    jobId: 'WO-1019', // Mid-Year Performance Review (Solar O&M, SCADA, Inverter Maintenance)
    technicianId: 'tech-013', // Amit Patel - West (Solar O&M, SCADA, Inverter Maintenance)
    startDate: '2026-06-15',
    endDate: '2026-06-20',
  },

  // July 2026 Assignments
  {
    id: 'ASG-2014',
    jobId: 'WO-1021', // Summer Maintenance Program (Solar O&M, Inverter Maintenance)
    technicianId: 'tech-012', // Meera Pillai - South (Solar O&M, Inverter Maintenance, Civil Works)
    startDate: '2026-07-01',
    endDate: '2026-07-10',
  },
];
