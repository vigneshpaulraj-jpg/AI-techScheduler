import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { parseISO } from 'date-fns';
import { AssignmentBar, LeaveBar } from './GanttBar';
import { ROW_HEIGHT, dateToPixel, durationToWidth } from '../../hooks/useGanttLayout';
import type { ViewMode } from '../../hooks/useGanttLayout';
import type { Technician, Assignment, Leave, Job } from '../../types';

interface GanttRowProps {
  technician: Technician;
  assignments: Assignment[];
  leaves: Leave[];
  jobs: Job[];
  chartStartDate: Date;
  viewMode: ViewMode;
  totalWidth: number;
  isAlt: boolean;
  selectedJobId: string | null;
  errorBarIds?: Set<string>;
  /**
   * Visual hint shown while a bar is being dragged:
   * - 'valid'   → green tint (this row accepts the drop)
   * - 'invalid' → red tint  (skill/overlap mismatch)
   * - 'none'    → no hint   (not dragging, or same row)
   */
  dropValidity?: 'valid' | 'invalid' | 'none';
}

export const GanttRow: React.FC<GanttRowProps> = ({
  technician,
  assignments,
  leaves,
  jobs,
  chartStartDate,
  viewMode,
  totalWidth,
  isAlt,
  selectedJobId,
  errorBarIds = new Set(),
  dropValidity = 'none',
}) => {
  const { setNodeRef, isOver } = useDroppable({
    id: `row-${technician.id}`,
    data: { technicianId: technician.id },
  });

  const jobMap = new Map(jobs.map((j) => [j.id, j]));

  // Background: validity hint takes priority over isOver/alt
  let bgClass = isAlt ? 'bg-slate-50' : 'bg-white';
  if (dropValidity === 'valid')   bgClass = isOver ? 'bg-green-100' : 'bg-green-50';
  if (dropValidity === 'invalid') bgClass = isOver ? 'bg-red-100'   : 'bg-red-50/60';
  if (dropValidity === 'none' && isOver) bgClass = 'bg-blue-50';

  return (
    <div
      ref={setNodeRef}
      className={`relative flex-shrink-0 border-b border-slate-100 transition-colors ${bgClass}`}
      style={{ height: ROW_HEIGHT, width: totalWidth }}
    >
      {/* Validity indicator stripe on the left edge while dragging */}
      {dropValidity !== 'none' && (
        <div
          className={`absolute left-0 top-0 bottom-0 w-0.5 ${
            dropValidity === 'valid' ? 'bg-green-500' : 'bg-red-400'
          }`}
        />
      )}

      {/* Assignment bars */}
      {assignments.map((assignment) => {
        const job = jobMap.get(assignment.jobId);
        if (!job) return null;

        const left = dateToPixel(parseISO(assignment.startDate), chartStartDate, viewMode);
        const width = durationToWidth(
          parseISO(assignment.startDate),
          parseISO(assignment.endDate),
          viewMode
        );

        return (
          <AssignmentBar
            key={assignment.id}
            assignment={assignment}
            job={job}
            left={left}
            width={width}
            isSelected={selectedJobId === assignment.jobId}
            flashError={errorBarIds.has(assignment.id)}
          />
        );
      })}

      {/* Leave bars */}
      {leaves.map((leave) => {
        const left = dateToPixel(parseISO(leave.startDate), chartStartDate, viewMode);
        const width = durationToWidth(
          parseISO(leave.startDate),
          parseISO(leave.endDate),
          viewMode
        );

        return (
          <LeaveBar
            key={leave.id}
            leave={leave}
            left={left}
            width={width}
          />
        );
      })}
    </div>
  );
};
