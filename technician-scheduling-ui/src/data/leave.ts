import type { Leave } from '../types';

/**
 * Mock data: Pre-seeded leave, training, and blocked time entries
 * 
 * Leave Strategy:
 * - Includes all three types: Leave, Training, Blocked
 * - Covers various technicians across all regions (North, South, West)
 * - Spans date range from March-July 2026
 * - Carefully avoids conflicts with existing assignments
 * - Includes optional notes for some entries
 * - Uses realistic leave IDs (LV-XXXX format)
 * 
 * Distribution:
 * - Leave: Personal time off, vacation days
 * - Training: Skill development, certification courses
 * - Blocked: Administrative tasks, meetings, other unavailability
 */
export const leaves: Leave[] = [
  // March 2026 Leave Entries
  {
    id: 'LV-3001',
    technicianId: 'tech-003', // Rajesh Kumar - North (no assignments in March)
    type: 'Leave',
    startDate: '2026-03-01',
    endDate: '2026-03-07',
    notes: 'Annual leave - family vacation',
  },
  {
    id: 'LV-3002',
    technicianId: 'tech-008', // Lakshmi Nair - South (no assignments in March)
    type: 'Training',
    startDate: '2026-03-10',
    endDate: '2026-03-14',
    notes: 'Wind turbine advanced maintenance certification',
  },
  {
    id: 'LV-3003',
    technicianId: 'tech-002', // Priya Sharma - North (assignment starts Apr 20)
    type: 'Blocked',
    startDate: '2026-03-18',
    endDate: '2026-03-19',
    notes: 'Regional safety audit participation',
  },
  {
    id: 'LV-3004',
    technicianId: 'tech-014', // Pooja Desai - West (no assignments in March)
    type: 'Leave',
    startDate: '2026-03-25',
    endDate: '2026-03-28',
  },

  // April 2026 Leave Entries
  {
    id: 'LV-3005',
    technicianId: 'tech-001', // Arjun Mehta - North (assignment ended Mar 8)
    type: 'Training',
    startDate: '2026-04-01',
    endDate: '2026-04-05',
    notes: 'SCADA system advanced diagnostics course',
  },
  {
    id: 'LV-3006',
    technicianId: 'tech-006', // Anjali Reddy - North (assignment ended Mar 25)
    type: 'Leave',
    startDate: '2026-04-02',
    endDate: '2026-04-04',
    notes: 'Personal leave',
  },
  {
    id: 'LV-3007',
    technicianId: 'tech-004', // Neha Gupta - North (assignment ended Mar 14)
    type: 'Blocked',
    startDate: '2026-04-16',
    endDate: '2026-04-16',
    notes: 'Equipment inventory audit',
  },
  {
    id: 'LV-3008',
    technicianId: 'tech-011', // Ravi Krishnan - South (no assignments in April)
    type: 'Leave',
    startDate: '2026-04-18',
    endDate: '2026-04-22',
  },
  {
    id: 'LV-3009',
    technicianId: 'tech-017', // Rahul Thakkar - West (no assignments in April)
    type: 'Training',
    startDate: '2026-04-25',
    endDate: '2026-04-28',
    notes: 'HV switching safety recertification',
  },

  // May 2026 Leave Entries
  {
    id: 'LV-3010',
    technicianId: 'tech-007', // Karthik Iyer - South (assignment ended Apr 13)
    type: 'Leave',
    startDate: '2026-05-01',
    endDate: '2026-05-05',
    notes: 'Wedding leave',
  },
  {
    id: 'LV-3011',
    technicianId: 'tech-015', // Sanjay Shah - West (assignment ended Apr 15)
    type: 'Blocked',
    startDate: '2026-05-06',
    endDate: '2026-05-07',
    notes: 'Regional team meeting',
  },
  {
    id: 'LV-3012',
    technicianId: 'tech-003', // Rajesh Kumar - North (no assignments in May)
    type: 'Training',
    startDate: '2026-05-10',
    endDate: '2026-05-14',
    notes: 'Wind turbine electrical systems workshop',
  },
  {
    id: 'LV-3013',
    technicianId: 'tech-002', // Priya Sharma - North (assignment ended Apr 23)
    type: 'Leave',
    startDate: '2026-05-26',
    endDate: '2026-05-30',
  },
  {
    id: 'LV-3014',
    technicianId: 'tech-018', // Sneha Rao - West (no assignments in May)
    type: 'Blocked',
    startDate: '2026-05-22',
    endDate: '2026-05-23',
    notes: 'Annual health and safety training',
  },

  // June 2026 Leave Entries
  {
    id: 'LV-3015',
    technicianId: 'tech-009', // Suresh Babu - South (assignment ended Apr 3)
    type: 'Leave',
    startDate: '2026-06-01',
    endDate: '2026-06-07',
    notes: 'Summer vacation',
  },
  {
    id: 'LV-3016',
    technicianId: 'tech-010', // Divya Menon - South (assignment ended May 12)
    type: 'Training',
    startDate: '2026-06-08',
    endDate: '2026-06-12',
    notes: 'SCADA cybersecurity certification',
  },
  {
    id: 'LV-3017',
    technicianId: 'tech-005', // Vikram Singh - North (assignment ended May 20)
    type: 'Blocked',
    startDate: '2026-06-15',
    endDate: '2026-06-16',
    notes: 'Equipment procurement review',
  },
  {
    id: 'LV-3018',
    technicianId: 'tech-014', // Pooja Desai - West (assignment ended May 2)
    type: 'Leave',
    startDate: '2026-06-20',
    endDate: '2026-06-25',
  },
  {
    id: 'LV-3019',
    technicianId: 'tech-008', // Lakshmi Nair - South (no assignments in June)
    type: 'Training',
    startDate: '2026-06-22',
    endDate: '2026-06-27',
    notes: 'Electrical L2 certification course',
  },

  // July 2026 Leave Entries
  {
    id: 'LV-3020',
    technicianId: 'tech-011', // Ravi Krishnan - South (assignment ended May 14)
    type: 'Leave',
    startDate: '2026-07-01',
    endDate: '2026-07-05',
    notes: 'Personal leave',
  },
  {
    id: 'LV-3021',
    technicianId: 'tech-016', // Kavita Joshi - West (assignment ended Jun 5)
    type: 'Blocked',
    startDate: '2026-07-08',
    endDate: '2026-07-09',
    notes: 'Mid-year performance review',
  },
  {
    id: 'LV-3022',
    technicianId: 'tech-013', // Amit Patel - West (assignment ended Jun 20)
    type: 'Training',
    startDate: '2026-07-12',
    endDate: '2026-07-16',
    notes: 'Solar O&M best practices workshop',
  },
  {
    id: 'LV-3023',
    technicianId: 'tech-004', // Neha Gupta - North (no assignments in July)
    type: 'Leave',
    startDate: '2026-07-20',
    endDate: '2026-07-26',
  },
  {
    id: 'LV-3024',
    technicianId: 'tech-017', // Rahul Thakkar - West (no assignments in July)
    type: 'Blocked',
    startDate: '2026-07-28',
    endDate: '2026-07-29',
    notes: 'Quarterly safety compliance audit',
  },
];
