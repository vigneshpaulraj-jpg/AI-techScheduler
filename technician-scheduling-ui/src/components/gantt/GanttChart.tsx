import React, { useRef, useState, useCallback, useEffect } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { startOfMonth, subMonths, addMonths, differenceInDays } from 'date-fns';
import { useScheduleStore } from '../../store/useScheduleStore';
import { hasDateOverlap, hasAllRequiredSkills, getMissingSkills } from '../../hooks/useAvailability';
import { GanttHeader } from './GanttHeader';
import { GanttRow } from './GanttRow';
import { TodayMarker } from './TodayMarker';
import { DAY_WIDTH, WEEK_WIDTH, ROW_HEIGHT } from '../../hooks/useGanttLayout';
import { SkeletonGantt } from '../ui/SkeletonRow';
import { SidebarColumnHeader, SidebarColumnRows, SIDEBAR_WIDTH } from '../layout/SidebarColumn';
import { ToastStack, useToast } from '../ui/Toast';

// Chart spans from 2 months before today to 4 months after
const CHART_START = startOfMonth(subMonths(new Date(), 2));
const CHART_END = startOfMonth(addMonths(new Date(), 4));
const TOTAL_DAYS = differenceInDays(CHART_END, CHART_START);

// Number of week columns — ceiling so we never clip the last partial week.
// Both the header and the body container use this same value so they're
// always exactly the same width.
const TOTAL_WEEK_COLS = Math.ceil(TOTAL_DAYS / 7);

function totalChartWidth(viewMode: 'day' | 'week'): number {
  return viewMode === 'day'
    ? TOTAL_DAYS * DAY_WIDTH
    : TOTAL_WEEK_COLS * WEEK_WIDTH;   // integer cols × column width
}

function totalColumns(viewMode: 'day' | 'week'): number {
  return viewMode === 'day' ? TOTAL_DAYS : TOTAL_WEEK_COLS;
}

export const GanttChart: React.FC = () => {
  const {
    technicians,
    jobs,
    assignments,
    leaves,
    viewMode,
    filterSkills,
    filterRegion,
    selectedJobId,
    moveAssignment,
    logAction,
  } = useScheduleStore();

  const [errorBarIds, setErrorBarIds] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [techSearch, setTechSearch] = useState('');
  // ID of the assignment currently being dragged (null when not dragging)
  const [draggingAssignmentId, setDraggingAssignmentId] = useState<string | null>(null);

  const { toasts, addToast, dismiss } = useToast();

  // Ref for the horizontal scroll container
  const ganttScrollRef = useRef<HTMLDivElement>(null);

  // Show skeleton for 300ms on initial mount
  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 300);
    return () => clearTimeout(timer);
  }, []);

  // Auto-scroll to current month on initial load
  useEffect(() => {
    if (!isLoading && ganttScrollRef.current) {
      const today = new Date();
      const daysFromStart = differenceInDays(today, CHART_START);
      
      // Calculate scroll position based on view mode
      const scrollPosition = viewMode === 'day'
        ? daysFromStart * DAY_WIDTH
        : Math.floor(daysFromStart / 7) * WEEK_WIDTH;
      
      // Center the current date in the viewport
      const viewportWidth = ganttScrollRef.current.clientWidth;
      const centeredScroll = scrollPosition - viewportWidth / 2;
      
      // Smooth scroll to position
      ganttScrollRef.current.scrollTo({
        left: Math.max(0, centeredScroll),
        behavior: 'smooth',
      });
    }
  }, [isLoading, viewMode]);

  // Apply filters + search — same list used for both sidebar and Gantt rows
  const filteredTechnicians = technicians.filter((t) => {
    if (filterRegion && t.region !== filterRegion) return false;
    if (filterSkills.length > 0 && !filterSkills.some((s) => t.skills.includes(s))) return false;
    if (techSearch && !t.name.toLowerCase().includes(techSearch.toLowerCase())) return false;
    return true;
  });

  const chartWidth = totalChartWidth(viewMode);
  const cols = totalColumns(viewMode);
  const totalHeight = filteredTechnicians.length * ROW_HEIGHT;

  // ─── Horizontal scroll sync: Gantt rows ↔ date header ──────────────────────
  // The date header sits in a separate non-scrolling div above the body.
  // We mirror the body's scrollLeft into it so they stay in sync.
  const headerScrollRef = useRef<HTMLDivElement>(null);

  const handleBodyHorizScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (headerScrollRef.current) {
      headerScrollRef.current.scrollLeft = (e.target as HTMLDivElement).scrollLeft;
    }
  };

  // ─── Drag and drop ──────────────────────────────────────────────────────────

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setDraggingAssignmentId(event.active.id as string);
  }, []);

  const flashError = useCallback((assignmentId: string) => {
    setErrorBarIds((prev) => new Set(prev).add(assignmentId));
    setTimeout(() => {
      setErrorBarIds((prev) => {
        const next = new Set(prev);
        next.delete(assignmentId);
        return next;
      });
    }, 600);
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      setDraggingAssignmentId(null);

      const { active, over } = event;
      if (!over) return;

      const assignmentId = active.id as string;
      const targetTechnicianId = (over.data.current as { technicianId: string })?.technicianId;
      if (!targetTechnicianId) return;

      const assignment = assignments.find((a) => a.id === assignmentId);
      if (!assignment) return;
      if (assignment.technicianId === targetTechnicianId) return;

      const targetTechnician = technicians.find((t) => t.id === targetTechnicianId);
      const job = jobs.find((j) => j.id === assignment.jobId);
      if (!targetTechnician || !job) return;

      // ── Skill validation ──────────────────────────────────────────────────
      const missingSkills = getMissingSkills(job, targetTechnician);
      if (missingSkills.length > 0) {
        flashError(assignmentId);
        addToast(
          `${targetTechnician.name} is missing required skill${missingSkills.length > 1 ? 's' : ''}: ${missingSkills.join(', ')}`,
          'error'
        );
        return;
      }

      // ── Overlap validation ────────────────────────────────────────────────
      const targetAssignments = assignments.filter(
        (a) => a.technicianId === targetTechnicianId && a.id !== assignmentId
      );
      const hasOverlap = targetAssignments.some((a) =>
        hasDateOverlap(assignment.startDate, assignment.endDate, a.startDate, a.endDate)
      );
      if (hasOverlap) {
        flashError(assignmentId);
        addToast(
          `${targetTechnician.name} already has an overlapping assignment in this period`,
          'warning'
        );
        return;
      }

      // ── Leave overlap validation ──────────────────────────────────────────
      const targetLeaves = leaves.filter((l) => l.technicianId === targetTechnicianId);
      const hasLeaveOverlap = targetLeaves.some((l) =>
        hasDateOverlap(assignment.startDate, assignment.endDate, l.startDate, l.endDate)
      );
      if (hasLeaveOverlap) {
        flashError(assignmentId);
        addToast(
          `${targetTechnician.name} is on leave during this period`,
          'warning'
        );
        return;
      }

      // ── All checks passed — commit the move ───────────────────────────────
      moveAssignment(assignmentId, targetTechnicianId, assignment.startDate, assignment.endDate);
      logAction(`Moved assignment ${assignmentId} to ${targetTechnician.name}`);
    },
    [assignments, technicians, jobs, leaves, moveAssignment, logAction, flashError, addToast]
  );

  // ─── Render ─────────────────────────────────────────────────────────────────
  //
  // Single vertical scroll container architecture:
  //
  //  ┌─ outer (flex col, h-full, overflow-hidden) ──────────────────────────┐
  //  │  ┌─ sticky header row (flex, no scroll) ───────────────────────────┐ │
  //  │  │  [search box 260px] │ [date header — mirrors body scrollLeft]   │ │
  //  │  └─────────────────────────────────────────────────────────────────┘ │
  //  │  ┌─ body (flex-1, overflow-y-auto, overflow-x-hidden) ─────────────┐ │
  //  │  │  ┌─ inner (flex row) ─────────────────────────────────────────┐ │ │
  //  │  │  │ [sidebar col sticky left 260px] │ [gantt rows overflow-x]  │ │ │
  //  │  │  └───────────────────────────────────────────────────────────┘ │ │
  //  │  └─────────────────────────────────────────────────────────────────┘ │
  //  └──────────────────────────────────────────────────────────────────────┘
  //
  // Vertical scroll: ONE container (the body div) moves both sidebar and rows.
  // Horizontal scroll: ONLY the gantt rows div; header mirrors it via JS.
  // Sidebar: sticky left:0 so it never scrolls horizontally.

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="flex flex-col h-full overflow-hidden">

        {/* ── Fixed header row (search + date header) ── */}
        <div className="flex flex-shrink-0 border-b border-slate-200 bg-white z-20">
          {/* Search box — same height and width as sidebar column */}
          <SidebarColumnHeader onSearch={setTechSearch} />

          {/* Date header — overflow hidden, scrollLeft driven by body scroll */}
          <div
            ref={headerScrollRef}
            className="flex-1 overflow-hidden"
            style={{ pointerEvents: 'none' }}
          >
            <div style={{ width: chartWidth, minWidth: chartWidth }}>
              <GanttHeader
                chartStartDate={CHART_START}
                totalColumns={cols}
                viewMode={viewMode}
              />
            </div>
          </div>
        </div>

        {/* ── Single vertical scroll body ── */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden">
          {isLoading ? (
            <SkeletonGantt rows={10} />
          ) : (
            <div className="flex">

              {/* Sidebar column — sticky left, never scrolls horizontally */}
              <div
                className="flex-shrink-0 sticky left-0 z-10 bg-white border-r border-slate-200 self-start"
                style={{ width: SIDEBAR_WIDTH, minHeight: totalHeight || undefined }}
              >
                <SidebarColumnRows technicians={filteredTechnicians} />
              </div>

              {/* Gantt rows — horizontal scroll only */}
              <div
                ref={ganttScrollRef}
                className="flex-1 overflow-x-auto gantt-scroll-area"
                onScroll={handleBodyHorizScroll}
              >
                <div style={{ width: chartWidth, minWidth: chartWidth, position: 'relative' }}>
                  <TodayMarker
                    chartStartDate={CHART_START}
                    viewMode={viewMode}
                    totalHeight={totalHeight}
                  />

                  {filteredTechnicians.map((tech, index) => {
                    const techAssignments = assignments.filter(
                      (a) => a.technicianId === tech.id
                    );
                    const techLeaves = leaves.filter((l) => l.technicianId === tech.id);

                    // Compute whether this row is a valid drop target for the
                    // currently dragged assignment (used for visual indicator only)
                    let dropValidity: 'valid' | 'invalid' | 'none' = 'none';
                    if (draggingAssignmentId) {
                      const draggedAssignment = assignments.find(
                        (a) => a.id === draggingAssignmentId
                      );
                      if (draggedAssignment && draggedAssignment.technicianId !== tech.id) {
                        const draggedJob = jobs.find((j) => j.id === draggedAssignment.jobId);
                        if (draggedJob) {
                          const skillsOk = hasAllRequiredSkills(draggedJob, tech);
                          const hasOverlap =
                            techAssignments.some((a) =>
                              a.id !== draggingAssignmentId &&
                              hasDateOverlap(
                                draggedAssignment.startDate,
                                draggedAssignment.endDate,
                                a.startDate,
                                a.endDate
                              )
                            ) ||
                            techLeaves.some((l) =>
                              hasDateOverlap(
                                draggedAssignment.startDate,
                                draggedAssignment.endDate,
                                l.startDate,
                                l.endDate
                              )
                            );
                          dropValidity = skillsOk && !hasOverlap ? 'valid' : 'invalid';
                        }
                      }
                    }

                    return (
                      <GanttRow
                        key={tech.id}
                        technician={tech}
                        assignments={techAssignments}
                        leaves={techLeaves}
                        jobs={jobs}
                        chartStartDate={CHART_START}
                        viewMode={viewMode}
                        totalWidth={chartWidth}
                        isAlt={index % 2 === 1}
                        selectedJobId={selectedJobId}
                        errorBarIds={errorBarIds}
                        dropValidity={dropValidity}
                      />
                    );
                  })}

                  {filteredTechnicians.length === 0 && (
                    <div
                      className="flex items-center justify-center text-[13px] text-slate-400"
                      style={{ height: ROW_HEIGHT * 3 }}
                    >
                      No technicians match the current filters
                    </div>
                  )}
                </div>
              </div>

            </div>
          )}
        </div>
      </div>

      <DragOverlay>
        <div className="bg-blue-500 opacity-80 rounded-lg h-9 w-32 shadow-xl" />
      </DragOverlay>

      {/* Toast notifications for validation failures */}
      <ToastStack toasts={toasts} onDismiss={dismiss} />
    </DndContext>
  );
};
