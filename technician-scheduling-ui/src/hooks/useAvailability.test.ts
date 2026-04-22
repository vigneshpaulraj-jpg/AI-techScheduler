import { describe, it, expect } from 'vitest';
import {
  hasDateOverlap,
  getAvailableTechnicians,
} from './useAvailability';
import type { Technician, Job, Assignment, Leave } from '../types';

describe('hasDateOverlap', () => {
  it('should detect overlap when ranges intersect', () => {
    // Range A: 2026-05-01 to 2026-05-10
    // Range B: 2026-05-05 to 2026-05-15
    expect(
      hasDateOverlap('2026-05-01', '2026-05-10', '2026-05-05', '2026-05-15')
    ).toBe(true);
  });

  it('should detect overlap when range B is contained in range A', () => {
    // Range A: 2026-05-01 to 2026-05-20
    // Range B: 2026-05-05 to 2026-05-10
    expect(
      hasDateOverlap('2026-05-01', '2026-05-20', '2026-05-05', '2026-05-10')
    ).toBe(true);
  });

  it('should detect overlap when range A is contained in range B', () => {
    // Range A: 2026-05-05 to 2026-05-10
    // Range B: 2026-05-01 to 2026-05-20
    expect(
      hasDateOverlap('2026-05-05', '2026-05-10', '2026-05-01', '2026-05-20')
    ).toBe(true);
  });

  it('should detect overlap when ranges share a boundary date', () => {
    // Range A: 2026-05-01 to 2026-05-10
    // Range B: 2026-05-10 to 2026-05-20
    expect(
      hasDateOverlap('2026-05-01', '2026-05-10', '2026-05-10', '2026-05-20')
    ).toBe(true);
  });

  it('should not detect overlap when ranges are separate', () => {
    // Range A: 2026-05-01 to 2026-05-10
    // Range B: 2026-05-15 to 2026-05-20
    expect(
      hasDateOverlap('2026-05-01', '2026-05-10', '2026-05-15', '2026-05-20')
    ).toBe(false);
  });

  it('should not detect overlap when ranges are adjacent but not overlapping', () => {
    // Range A: 2026-05-01 to 2026-05-10
    // Range B: 2026-05-11 to 2026-05-20
    expect(
      hasDateOverlap('2026-05-01', '2026-05-10', '2026-05-11', '2026-05-20')
    ).toBe(false);
  });
});

describe('getAvailableTechnicians', () => {
  const mockTechnicians: Technician[] = [
    {
      id: 'tech-001',
      name: 'Arjun Mehta',
      region: 'North',
      employmentType: 'Permanent',
      skills: ['Solar O&M', 'SCADA', 'Electrical L2'],
      status: 'Available',
      shiftStart: '08:00',
      shiftEnd: '17:00',
      avatarInitials: 'AM',
    },
    {
      id: 'tech-002',
      name: 'Priya Sharma',
      region: 'North',
      employmentType: 'Permanent',
      skills: ['Solar O&M', 'Inverter Maintenance'],
      status: 'Available',
      shiftStart: '08:00',
      shiftEnd: '17:00',
      avatarInitials: 'PS',
    },
    {
      id: 'tech-003',
      name: 'Rajesh Kumar',
      region: 'North',
      employmentType: 'Contractor',
      skills: ['Wind Turbine', 'HV Switching'],
      status: 'Available',
      shiftStart: '08:00',
      shiftEnd: '17:00',
      avatarInitials: 'RK',
    },
  ];

  const mockJob: Job = {
    id: 'WO-1001',
    title: 'Panel Inspection',
    type: 'Inspection',
    site: 'Rajasthan Solar Farm',
    requiredSkills: ['Solar O&M', 'SCADA'],
    startDate: '2026-05-01',
    endDate: '2026-05-10',
    effortDays: 10,
    status: 'Unassigned',
  };

  it('should identify available technicians with matching skills', () => {
    const result = getAvailableTechnicians(mockJob, mockTechnicians, [], []);

    // tech-001 has both Solar O&M and SCADA
    const tech001 = result.find((r) => r.technician.id === 'tech-001');
    expect(tech001?.isAvailable).toBe(true);
    expect(tech001?.matchingSkills).toEqual(['Solar O&M', 'SCADA']);
    expect(tech001?.conflicts).toEqual([]);

    // tech-002 has Solar O&M but not SCADA
    const tech002 = result.find((r) => r.technician.id === 'tech-002');
    expect(tech002?.isAvailable).toBe(true);
    expect(tech002?.matchingSkills).toEqual(['Solar O&M']);
    expect(tech002?.conflicts).toEqual([]);

    // tech-003 has neither Solar O&M nor SCADA
    const tech003 = result.find((r) => r.technician.id === 'tech-003');
    expect(tech003?.isAvailable).toBe(false);
    expect(tech003?.matchingSkills).toEqual([]);
    expect(tech003?.conflicts).toContain('Missing required skills');
  });

  it('should detect conflicts with overlapping assignments', () => {
    const assignments: Assignment[] = [
      {
        id: 'ASG-001',
        jobId: 'WO-2000',
        technicianId: 'tech-001',
        startDate: '2026-05-05',
        endDate: '2026-05-15',
      },
    ];

    const result = getAvailableTechnicians(
      mockJob,
      mockTechnicians,
      assignments,
      []
    );

    const tech001 = result.find((r) => r.technician.id === 'tech-001');
    expect(tech001?.isAvailable).toBe(false);
    expect(tech001?.conflicts).toContain('Overlap with assignment WO-2000');
  });

  it('should detect conflicts with overlapping leave', () => {
    const leaves: Leave[] = [
      {
        id: 'LV-001',
        technicianId: 'tech-002',
        type: 'Leave',
        startDate: '2026-05-01',
        endDate: '2026-05-05',
      },
    ];

    const result = getAvailableTechnicians(
      mockJob,
      mockTechnicians,
      [],
      leaves
    );

    const tech002 = result.find((r) => r.technician.id === 'tech-002');
    expect(tech002?.isAvailable).toBe(false);
    expect(tech002?.conflicts).toContain('Overlap with leave');
  });

  it('should calculate workload percentage correctly', () => {
    const assignments: Assignment[] = [
      {
        id: 'ASG-001',
        jobId: 'WO-2000',
        technicianId: 'tech-001',
        startDate: '2026-05-01',
        endDate: '2026-05-05', // 5 days out of 10
      },
    ];

    const result = getAvailableTechnicians(
      mockJob,
      mockTechnicians,
      assignments,
      []
    );

    const tech001 = result.find((r) => r.technician.id === 'tech-001');
    expect(tech001?.workloadPercent).toBe(50);
  });

  it('should handle multiple conflicts', () => {
    const assignments: Assignment[] = [
      {
        id: 'ASG-001',
        jobId: 'WO-2000',
        technicianId: 'tech-001',
        startDate: '2026-05-05',
        endDate: '2026-05-08',
      },
    ];

    const leaves: Leave[] = [
      {
        id: 'LV-001',
        technicianId: 'tech-001',
        type: 'Training',
        startDate: '2026-05-09',
        endDate: '2026-05-10',
      },
    ];

    const result = getAvailableTechnicians(
      mockJob,
      mockTechnicians,
      assignments,
      leaves
    );

    const tech001 = result.find((r) => r.technician.id === 'tech-001');
    expect(tech001?.isAvailable).toBe(false);
    expect(tech001?.conflicts).toContain('Overlap with assignment WO-2000');
    expect(tech001?.conflicts).toContain('Overlap with training');
    expect(tech001?.conflicts.length).toBe(2);
  });

  it('should return zero workload for technicians with no assignments', () => {
    const result = getAvailableTechnicians(mockJob, mockTechnicians, [], []);

    const tech001 = result.find((r) => r.technician.id === 'tech-001');
    expect(tech001?.workloadPercent).toBe(0);
  });
});
