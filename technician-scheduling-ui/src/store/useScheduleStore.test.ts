import { describe, it, expect, beforeEach } from 'vitest';
import { useScheduleStore } from './useScheduleStore';
import type { Assignment, Leave, Job } from '../types';

describe('useScheduleStore actions', () => {
  beforeEach(() => {
    // Reset store to initial state before each test
    const store = useScheduleStore.getState();
    useScheduleStore.setState({
      technicians: store.technicians,
      jobs: store.jobs,
      assignments: store.assignments,
      leaves: store.leaves,
      auditLog: [],
      viewMode: 'week',
      selectedJobId: null,
      selectedTechnicianId: null,
      filterSkills: [],
      filterRegion: null,
      isJobPanelOpen: false,
      isActivityLogOpen: false,
      assignmentModalJob: null,
      leaveModalTechnicianId: null,
    });
  });

  describe('setViewMode', () => {
    it('should update view mode to day', () => {
      const { setViewMode } = useScheduleStore.getState();
      setViewMode('day');
      expect(useScheduleStore.getState().viewMode).toBe('day');
    });

    it('should update view mode to week', () => {
      const { setViewMode } = useScheduleStore.getState();
      setViewMode('week');
      expect(useScheduleStore.getState().viewMode).toBe('week');
    });
  });

  describe('addAssignment', () => {
    it('should add a new assignment and update job status to Assigned', () => {
      const store = useScheduleStore.getState();
      const unassignedJob = store.jobs.find((j) => j.status === 'Unassigned');
      
      if (!unassignedJob) {
        // Create a test job if none exists
        const testJob: Job = {
          id: 'test-job-1',
          title: 'Test Job',
          type: 'Maintenance',
          site: 'Test Site',
          requiredSkills: ['Solar O&M'],
          startDate: '2025-05-01',
          endDate: '2025-05-05',
          effortDays: 5,
          status: 'Unassigned',
        };
        useScheduleStore.setState({ jobs: [...store.jobs, testJob] });
      }

      const jobToAssign = useScheduleStore.getState().jobs.find((j) => j.status === 'Unassigned')!;
      const initialAssignmentCount = useScheduleStore.getState().assignments.length;

      const newAssignment: Assignment = {
        id: 'test-assignment-1',
        jobId: jobToAssign.id,
        technicianId: 'tech-1',
        startDate: '2025-05-01',
        endDate: '2025-05-05',
      };

      const { addAssignment } = useScheduleStore.getState();
      addAssignment(newAssignment);

      const state = useScheduleStore.getState();
      expect(state.assignments.length).toBe(initialAssignmentCount + 1);
      expect(state.assignments).toContainEqual(newAssignment);

      const updatedJob = state.jobs.find((j) => j.id === jobToAssign.id);
      expect(updatedJob?.status).toBe('Assigned');
    });
  });

  describe('addLeave', () => {
    it('should add a new leave entry', () => {
      const initialLeaveCount = useScheduleStore.getState().leaves.length;

      const newLeave: Leave = {
        id: 'test-leave-1',
        technicianId: 'tech-1',
        type: 'Leave',
        startDate: '2025-05-10',
        endDate: '2025-05-12',
        notes: 'Vacation',
      };

      const { addLeave } = useScheduleStore.getState();
      addLeave(newLeave);

      const state = useScheduleStore.getState();
      expect(state.leaves.length).toBe(initialLeaveCount + 1);
      expect(state.leaves).toContainEqual(newLeave);
    });
  });

  describe('removeAssignment', () => {
    it('should remove assignment and update job status to Unassigned when no other assignments exist', () => {
      const store = useScheduleStore.getState();
      
      // Create a test job and assignment
      const testJob: Job = {
        id: 'test-job-remove-1',
        title: 'Test Job Remove',
        type: 'Maintenance',
        site: 'Test Site',
        requiredSkills: ['Solar O&M'],
        startDate: '2025-05-01',
        endDate: '2025-05-05',
        effortDays: 5,
        status: 'Assigned',
      };

      const testAssignment: Assignment = {
        id: 'test-assignment-remove-1',
        jobId: testJob.id,
        technicianId: 'tech-1',
        startDate: '2025-05-01',
        endDate: '2025-05-05',
      };

      useScheduleStore.setState({
        jobs: [...store.jobs, testJob],
        assignments: [...store.assignments, testAssignment],
      });

      const { removeAssignment } = useScheduleStore.getState();
      removeAssignment(testAssignment.id);

      const state = useScheduleStore.getState();
      expect(state.assignments.find((a) => a.id === testAssignment.id)).toBeUndefined();

      const updatedJob = state.jobs.find((j) => j.id === testJob.id);
      expect(updatedJob?.status).toBe('Unassigned');
    });

    it('should remove assignment but keep job status as Assigned when other assignments exist', () => {
      const store = useScheduleStore.getState();
      
      // Create a test job with two assignments
      const testJob: Job = {
        id: 'test-job-remove-2',
        title: 'Test Job Remove 2',
        type: 'Maintenance',
        site: 'Test Site',
        requiredSkills: ['Solar O&M'],
        startDate: '2025-05-01',
        endDate: '2025-05-05',
        effortDays: 5,
        status: 'Assigned',
      };

      const testAssignment1: Assignment = {
        id: 'test-assignment-remove-2a',
        jobId: testJob.id,
        technicianId: 'tech-1',
        startDate: '2025-05-01',
        endDate: '2025-05-05',
      };

      const testAssignment2: Assignment = {
        id: 'test-assignment-remove-2b',
        jobId: testJob.id,
        technicianId: 'tech-2',
        startDate: '2025-05-01',
        endDate: '2025-05-05',
      };

      useScheduleStore.setState({
        jobs: [...store.jobs, testJob],
        assignments: [...store.assignments, testAssignment1, testAssignment2],
      });

      const { removeAssignment } = useScheduleStore.getState();
      removeAssignment(testAssignment1.id);

      const state = useScheduleStore.getState();
      expect(state.assignments.find((a) => a.id === testAssignment1.id)).toBeUndefined();
      expect(state.assignments.find((a) => a.id === testAssignment2.id)).toBeDefined();

      const updatedJob = state.jobs.find((j) => j.id === testJob.id);
      expect(updatedJob?.status).toBe('Assigned');
    });
  });

  describe('moveAssignment', () => {
    it('should update assignment with new technician and dates', () => {
      const store = useScheduleStore.getState();
      const existingAssignment = store.assignments[0];

      if (!existingAssignment) {
        // Create a test assignment if none exists
        const testAssignment: Assignment = {
          id: 'test-assignment-move-1',
          jobId: 'job-1',
          technicianId: 'tech-1',
          startDate: '2025-05-01',
          endDate: '2025-05-05',
        };
        useScheduleStore.setState({ assignments: [testAssignment] });
      }

      const assignmentToMove = useScheduleStore.getState().assignments[0];
      const { moveAssignment } = useScheduleStore.getState();

      moveAssignment(
        assignmentToMove.id,
        'tech-new',
        '2025-05-10',
        '2025-05-15'
      );

      const state = useScheduleStore.getState();
      const movedAssignment = state.assignments.find((a) => a.id === assignmentToMove.id);

      expect(movedAssignment?.technicianId).toBe('tech-new');
      expect(movedAssignment?.startDate).toBe('2025-05-10');
      expect(movedAssignment?.endDate).toBe('2025-05-15');
    });
  });

  describe('setFilterSkills', () => {
    it('should update filter skills', () => {
      const { setFilterSkills } = useScheduleStore.getState();
      const skills = ['Solar O&M', 'SCADA'];
      
      setFilterSkills(skills);
      
      expect(useScheduleStore.getState().filterSkills).toEqual(skills);
    });
  });

  describe('setFilterRegion', () => {
    it('should update filter region', () => {
      const { setFilterRegion } = useScheduleStore.getState();
      
      setFilterRegion('North');
      expect(useScheduleStore.getState().filterRegion).toBe('North');
    });

    it('should clear filter region when set to null', () => {
      const { setFilterRegion } = useScheduleStore.getState();
      
      setFilterRegion('North');
      setFilterRegion(null);
      
      expect(useScheduleStore.getState().filterRegion).toBeNull();
    });
  });

  describe('openAssignmentModal', () => {
    it('should set assignmentModalJob', () => {
      const store = useScheduleStore.getState();
      const job = store.jobs[0];
      const { openAssignmentModal } = useScheduleStore.getState();

      openAssignmentModal(job);

      expect(useScheduleStore.getState().assignmentModalJob).toEqual(job);
    });
  });

  describe('closeAssignmentModal', () => {
    it('should clear assignmentModalJob', () => {
      const store = useScheduleStore.getState();
      const job = store.jobs[0];
      
      useScheduleStore.setState({ assignmentModalJob: job });
      
      const { closeAssignmentModal } = useScheduleStore.getState();
      closeAssignmentModal();

      expect(useScheduleStore.getState().assignmentModalJob).toBeNull();
    });
  });

  describe('openLeaveModal', () => {
    it('should set leaveModalTechnicianId', () => {
      const { openLeaveModal } = useScheduleStore.getState();

      openLeaveModal('tech-123');

      expect(useScheduleStore.getState().leaveModalTechnicianId).toBe('tech-123');
    });
  });

  describe('closeLeaveModal', () => {
    it('should clear leaveModalTechnicianId', () => {
      useScheduleStore.setState({ leaveModalTechnicianId: 'tech-123' });
      
      const { closeLeaveModal } = useScheduleStore.getState();
      closeLeaveModal();

      expect(useScheduleStore.getState().leaveModalTechnicianId).toBeNull();
    });
  });

  describe('logAction', () => {
    it('should add audit entry with type "assign" for assignment messages', () => {
      const { logAction } = useScheduleStore.getState();
      
      logAction('Job WO-1042 assigned to Arjun Mehta');

      const state = useScheduleStore.getState();
      expect(state.auditLog.length).toBe(1);
      expect(state.auditLog[0].message).toBe('Job WO-1042 assigned to Arjun Mehta');
      expect(state.auditLog[0].type).toBe('assign');
      expect(state.auditLog[0].id).toMatch(/^audit-\d+$/);
      expect(state.auditLog[0].timestamp).toBeInstanceOf(Date);
    });

    it('should add audit entry with type "leave" for leave messages', () => {
      const { logAction } = useScheduleStore.getState();
      
      logAction('Leave added for Priya Sharma from 2025-05-10 to 2025-05-12');

      const state = useScheduleStore.getState();
      expect(state.auditLog[0].type).toBe('leave');
    });

    it('should add audit entry with type "leave" for training messages', () => {
      const { logAction } = useScheduleStore.getState();
      
      logAction('Training scheduled for Arjun Mehta');

      const state = useScheduleStore.getState();
      expect(state.auditLog[0].type).toBe('leave');
    });

    it('should add audit entry with type "remove" for removal messages', () => {
      const { logAction } = useScheduleStore.getState();
      
      logAction('Assignment removed for Job WO-1042');

      const state = useScheduleStore.getState();
      expect(state.auditLog[0].type).toBe('remove');
    });

    it('should add audit entry with type "remove" for unassign messages', () => {
      const { logAction } = useScheduleStore.getState();
      
      logAction('Job WO-1042 unassigned from Arjun Mehta');

      const state = useScheduleStore.getState();
      expect(state.auditLog[0].type).toBe('remove');
    });

    it('should add new entries at the beginning of the audit log', () => {
      const { logAction } = useScheduleStore.getState();
      
      logAction('First action');
      logAction('Second action');

      const state = useScheduleStore.getState();
      expect(state.auditLog.length).toBe(2);
      expect(state.auditLog[0].message).toBe('Second action');
      expect(state.auditLog[1].message).toBe('First action');
    });
  });

  describe('getTechnicianStatus', () => {
    it('should return "On Leave" when technician has active leave today', () => {
      const store = useScheduleStore.getState();
      const today = new Date().toISOString().split('T')[0];

      // Add a leave entry that includes today
      const testLeave: Leave = {
        id: 'test-leave-today',
        technicianId: 'tech-status-1',
        type: 'Leave',
        startDate: today,
        endDate: today,
      };

      useScheduleStore.setState({
        leaves: [...store.leaves, testLeave],
      });

      const { getTechnicianStatus } = useScheduleStore.getState();
      const status = getTechnicianStatus('tech-status-1');

      expect(status).toBe('On Leave');
    });

    it('should return "Assigned" when technician has active assignment today', () => {
      const store = useScheduleStore.getState();
      const today = new Date().toISOString().split('T')[0];

      // Add an assignment that includes today
      const testAssignment: Assignment = {
        id: 'test-assignment-today',
        jobId: 'job-1',
        technicianId: 'tech-status-2',
        startDate: today,
        endDate: today,
      };

      useScheduleStore.setState({
        assignments: [...store.assignments, testAssignment],
      });

      const { getTechnicianStatus } = useScheduleStore.getState();
      const status = getTechnicianStatus('tech-status-2');

      expect(status).toBe('Assigned');
    });

    it('should return "Available" when technician has no active assignment or leave today', () => {
      const { getTechnicianStatus } = useScheduleStore.getState();
      const status = getTechnicianStatus('tech-status-3');

      expect(status).toBe('Available');
    });

    it('should prioritize "On Leave" over "Assigned" when both exist', () => {
      const store = useScheduleStore.getState();
      const today = new Date().toISOString().split('T')[0];

      // Add both an assignment and leave for the same technician on the same day
      const testAssignment: Assignment = {
        id: 'test-assignment-priority',
        jobId: 'job-1',
        technicianId: 'tech-status-4',
        startDate: today,
        endDate: today,
      };

      const testLeave: Leave = {
        id: 'test-leave-priority',
        technicianId: 'tech-status-4',
        type: 'Leave',
        startDate: today,
        endDate: today,
      };

      useScheduleStore.setState({
        assignments: [...store.assignments, testAssignment],
        leaves: [...store.leaves, testLeave],
      });

      const { getTechnicianStatus } = useScheduleStore.getState();
      const status = getTechnicianStatus('tech-status-4');

      expect(status).toBe('On Leave');
    });

    it('should return "On Leave" when today is within a multi-day leave range', () => {
      const store = useScheduleStore.getState();
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const testLeave: Leave = {
        id: 'test-leave-range',
        technicianId: 'tech-status-5',
        type: 'Leave',
        startDate: yesterday.toISOString().split('T')[0],
        endDate: tomorrow.toISOString().split('T')[0],
      };

      useScheduleStore.setState({
        leaves: [...store.leaves, testLeave],
      });

      const { getTechnicianStatus } = useScheduleStore.getState();
      const status = getTechnicianStatus('tech-status-5');

      expect(status).toBe('On Leave');
    });

    it('should return "Assigned" when today is within a multi-day assignment range', () => {
      const store = useScheduleStore.getState();
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const testAssignment: Assignment = {
        id: 'test-assignment-range',
        jobId: 'job-1',
        technicianId: 'tech-status-6',
        startDate: yesterday.toISOString().split('T')[0],
        endDate: tomorrow.toISOString().split('T')[0],
      };

      useScheduleStore.setState({
        assignments: [...store.assignments, testAssignment],
      });

      const { getTechnicianStatus } = useScheduleStore.getState();
      const status = getTechnicianStatus('tech-status-6');

      expect(status).toBe('Assigned');
    });
  });
});
