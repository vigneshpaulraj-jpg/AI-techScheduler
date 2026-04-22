import React, { useState, useRef } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { GanttTooltip } from './GanttTooltip';
import { BAR_HEIGHT, BAR_TOP } from '../../hooks/useGanttLayout';
import type { Assignment, Leave, Job } from '../../types';

// ─── Assignment bar ───────────────────────────────────────────────────────────

interface AssignmentBarProps {
  assignment: Assignment;
  job: Job;
  left: number;
  width: number;
  isSelected: boolean;
  flashError?: boolean;
}

export const AssignmentBar: React.FC<AssignmentBarProps> = ({
  assignment,
  job,
  left,
  width,
  isSelected,
  flashError = false,
}) => {
  const [tooltipVisible, setTooltipVisible] = useState(false);
  const [barRect, setBarRect] = useState<DOMRect | null>(null);
  const barRef = useRef<HTMLDivElement>(null);

  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: assignment.id,
    data: { assignmentId: assignment.id, technicianId: assignment.technicianId },
  });

  // Merge dnd ref with our local ref
  const setRefs = (el: HTMLDivElement | null) => {
    (barRef as React.MutableRefObject<HTMLDivElement | null>).current = el;
    setNodeRef(el);
  };

  const handleMouseEnter = () => {
    if (barRef.current) {
      setBarRect(barRef.current.getBoundingClientRect());
    }
    setTooltipVisible(true);
  };

  const handleMouseLeave = () => {
    setTooltipVisible(false);
    setBarRect(null);
  };

  const clampedWidth = Math.max(width, 24);

  return (
    <>
      <div
        ref={setRefs}
        {...listeners}
        {...attributes}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={[
          'absolute rounded-lg flex items-center px-2 cursor-grab select-none overflow-hidden',
          'transition-all duration-150',
          'hover:shadow-lg hover:brightness-110',
          isDragging ? 'opacity-70 scale-[1.02] z-20' : 'z-10',
          isSelected ? 'ring-2 ring-offset-1 ring-blue-700' : '',
          flashError ? 'bg-red-500' : 'bg-blue-500',
        ].join(' ')}
        style={{
          left,
          top: BAR_TOP,
          width: clampedWidth,
          height: BAR_HEIGHT,
        }}
        role="button"
        aria-label={`Assignment: ${job.title}`}
        tabIndex={0}
      >
        <span className="text-white text-[11px] font-medium truncate leading-none pointer-events-none">
          {job.title}
        </span>
      </div>

      <GanttTooltip
        visible={tooltipVisible && !isDragging}
        barRect={barRect}
        title={`${job.id} · ${job.type}`}
        site={job.site}
        startDate={assignment.startDate}
        endDate={assignment.endDate}
        skills={job.requiredSkills}
        status={job.status}
        type="assignment"
      />
    </>
  );
};

// ─── Leave bar ────────────────────────────────────────────────────────────────

interface LeaveBarProps {
  leave: Leave;
  left: number;
  width: number;
}

export const LeaveBar: React.FC<LeaveBarProps> = ({ leave, left, width }) => {
  const [tooltipVisible, setTooltipVisible] = useState(false);
  const [barRect, setBarRect] = useState<DOMRect | null>(null);
  const barRef = useRef<HTMLDivElement>(null);

  const handleMouseEnter = () => {
    if (barRef.current) {
      setBarRect(barRef.current.getBoundingClientRect());
    }
    setTooltipVisible(true);
  };

  const handleMouseLeave = () => {
    setTooltipVisible(false);
    setBarRect(null);
  };

  const clampedWidth = Math.max(width, 24);

  return (
    <>
      <div
        ref={barRef}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="absolute rounded-lg flex items-center px-2 overflow-hidden transition-all duration-150 hover:shadow-lg hover:brightness-110 bg-orange-400 z-10 select-none"
        style={{
          left,
          top: BAR_TOP,
          width: clampedWidth,
          height: BAR_HEIGHT,
        }}
        role="img"
        aria-label={`${leave.type}: ${leave.startDate} to ${leave.endDate}`}
      >
        <span className="text-white text-[11px] font-medium truncate leading-none">
          {leave.type}
        </span>
      </div>

      <GanttTooltip
        visible={tooltipVisible}
        barRect={barRect}
        title={leave.type}
        site={leave.notes ?? ''}
        startDate={leave.startDate}
        endDate={leave.endDate}
        skills={[]}
        status={leave.type}
        type="leave"
        leaveType={leave.type}
      />
    </>
  );
};
