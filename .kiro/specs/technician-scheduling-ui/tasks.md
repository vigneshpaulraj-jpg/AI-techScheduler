# Technician Scheduling UI — Implementation Tasks

## Task List

- [x] 1. Project Scaffolding & Configuration
  - [x] 1.1 Initialise Vite + React + TypeScript project
  - [x] 1.2 Install and configure Tailwind CSS
  - [x] 1.3 Install dependencies: zustand, date-fns, framer-motion, @dnd-kit/core, @dnd-kit/sortable
  - [x] 1.4 Add Inter font via Google Fonts in index.html
  - [x] 1.5 Set up folder structure as per design (components, data, store, hooks, types, utils)
  - [x] 1.6 Configure Tailwind theme with custom color tokens from design (primary, leave, success, surface, bg, border)

- [-] 2. TypeScript Types
  - [x] 2.1 Define all interfaces and union types in `src/types/index.ts` (Technician, Job, Assignment, Leave, AuditEntry and all enums)

- [ ] 3. Mock Data
  - [x] 3.1 Create `src/data/technicians.ts` with 18 realistic technicians across North, South, West regions with varied skills and statuses
  - [x] 3.2 Create `src/data/jobs.ts` with 22 realistic jobs (mix of Maintenance, Inspection, Repair) spanning the current month ±2 months
  - [x] 3.3 Create `src/data/assignments.ts` with pre-seeded assignments linking jobs to technicians
  - [x] 3.4 Create `src/data/leave.ts` with pre-seeded leave/training/blocked entries
  - [x] 3.5 Create `src/data/index.ts` re-exporting all mock data

- [ ] 4. Utilities & Hooks
  - [x] 4.1 Create `src/utils/dateUtils.ts` with helpers: formatDate, parseDate, getDaysBetween, isDateInRange, formatRelativeTime
  - [x] 4.2 Create `src/hooks/useGanttLayout.ts` with dateToPixel, durationToWidth, getVisibleDateRange using DAY_WIDTH=48 and WEEK_WIDTH=120 constants
  - [x] 4.3 Create `src/hooks/useAvailability.ts` with getAvailableTechnicians function implementing overlap check (startA <= endB && endA >= startB) and skill matching

- [ ] 5. Zustand Store
  - [x] 5.1 Create `src/store/useScheduleStore.ts` with full state shape: technicians, jobs, assignments, leaves, auditLog, all UI state flags
  - [x] 5.2 Implement all store actions: setViewMode, addAssignment, addLeave, removeAssignment, moveAssignment, setFilterSkills, setFilterRegion, openAssignmentModal, closeAssignmentModal, openLeaveModal, closeLeaveModal, logAction
  - [x] 5.3 Derive computed technician status from assignments/leaves in the store (a technician is "Assigned" if they have an active assignment today, "On Leave" if they have active leave today)

- [ ] 6. Base UI Components
  - [x] 6.1 Create `src/components/ui/Badge.tsx` — status badge with green/blue/orange variants and dot indicator
  - [x] 6.2 Create `src/components/ui/Button.tsx` — primary and secondary variants with hover/active states
  - [x] 6.3 Create `src/components/ui/Modal.tsx` — base modal wrapper with framer-motion scale+fade entrance, backdrop blur, close on Escape key
  - [x] 6.4 Create `src/components/ui/Tooltip.tsx` — dark tooltip with fade-in, positioned above trigger element
  - [x] 6.5 Create `src/components/ui/SkeletonRow.tsx` — shimmer skeleton matching Gantt row height (56px) with animated gradient sweep

- [ ] 7. Layout Shell
  - [x] 7.1 Create `src/components/layout/Header.tsx` — logo + "FieldSync" name left, Day/Week toggle pill center-right, Add Job + Add Leave buttons, activity bell with unread badge
  - [x] 7.2 Create `src/components/layout/Sidebar.tsx` — 260px fixed sidebar, technician rows (avatar initials circle, name, region, status badge), synced scroll with Gantt
  - [x] 7.3 Create `src/components/layout/AppShell.tsx` — full-viewport flex layout composing Header, Sidebar, GanttChart area, and JobListPanel

- [x] 8. Filter Bar
  - [x] 8.1 Create `src/components/filters/FilterBar.tsx` — horizontal bar with multi-select skill dropdown (chip-style), single-select region dropdown, active filter chips with dismiss button, "Clear all" link

- [x] 9. Gantt Chart — Core
  - [x] 9.1 Create `src/components/gantt/GanttHeader.tsx` — sticky date header row, day columns (48px) or week columns (120px), month label grouping above date numbers
  - [x] 9.2 Create `src/components/gantt/TodayMarker.tsx` — absolute positioned blue vertical line spanning full Gantt height, "Today" label at top
  - [x] 9.3 Create `src/components/gantt/GanttTooltip.tsx` — dark card tooltip showing job name, site, date range, skills, status; fade-in 150ms
  - [x] 9.4 Create `src/components/gantt/GanttBar.tsx` — absolutely positioned bar with blue (assignment) or orange (leave) styling, truncated label, hover shadow+scale effect, selected ring, drag handle cursor
  - [x] 9.5 Create `src/components/gantt/GanttRow.tsx` — single technician row (56px height), renders all bars for that technician using absolute positioning from useGanttLayout, alternating background
  - [x] 9.6 Create `src/components/gantt/GanttChart.tsx` — horizontally scrollable container, composes GanttHeader + TodayMarker + all GanttRows, applies skill/region filters from store

- [x] 10. Drag and Drop
  - [x] 10.1 Wrap GanttChart in `@dnd-kit/core` DndContext with onDragEnd handler
  - [x] 10.2 Make each assignment GanttBar a Draggable with data `{ assignmentId, technicianId }`
  - [x] 10.3 Make each GanttRow a Droppable with data `{ technicianId }`
  - [x] 10.4 In onDragEnd: run overlap + skill validation; on pass call moveAssignment + logAction; on fail apply brief red flash CSS class to the bar then remove it

- [x] 11. Job List Panel
  - [x] 11.1 Create `src/components/panels/JobListPanel.tsx` — collapsible bottom drawer (280px open height), framer-motion slide-up animation, "Jobs (N)" toggle button with chevron
  - [x] 11.2 Implement job table: columns Job ID, Type, Site, Skills, Dates, Status; left border accent (orange=unassigned, blue=assigned)
  - [x] 11.3 Add search input and Type filter dropdown at panel top
  - [x] 11.4 Row click handler: if assigned → scroll Gantt to bar and set selectedJobId in store; if unassigned → call openAssignmentModal

- [x] 12. Assignment Modal
  - [x] 12.1 Create `src/components/modals/AssignmentModal.tsx` — triggered by assignmentModalJob in store, shows job details header (title, type, site, dates, skills)
  - [x] 12.2 Render available technician list using useAvailability hook — each row shows avatar, name, region, skill tags, workload progress bar (% of job days already assigned)
  - [x] 12.3 Show incompatible technicians greyed out with a tooltip explaining the conflict (overlap or missing skill)
  - [x] 12.4 Multi-select technician rows with visual selected state (blue ring)
  - [x] 12.5 Confirm button: call addAssignment for each selected technician, call logAction, call closeAssignmentModal; show inline error if no technician selected

- [x] 13. Leave Modal
  - [x] 13.1 Create `src/components/modals/LeaveModal.tsx` — triggered by leaveModalTechnicianId in store, technician pre-selected if triggered from row
  - [x] 13.2 Form fields: technician dropdown, type dropdown (Leave/Training/Blocked), start date input, end date input, notes textarea
  - [x] 13.3 Inline warning (not blocking) if selected dates overlap with an existing assignment for that technician
  - [x] 13.4 On save: call addLeave, call logAction, call closeLeaveModal; validate that end date >= start date with inline error

- [x] 14. Activity Log Panel
  - [x] 14.1 Create `src/components/panels/ActivityLog.tsx` — slide-in panel from right (320px), framer-motion translateX animation
  - [x] 14.2 Render auditLog entries newest-first: color-coded icon (blue=assign, orange=leave, red=remove), message text, relative timestamp using formatRelativeTime
  - [x] 14.3 Cap display at 50 entries; show "No activity yet" empty state

- [x] 15. Wiring & Integration
  - [x] 15.1 Update `src/App.tsx` to render AppShell and conditionally render AssignmentModal, LeaveModal, ActivityLog based on store state
  - [x] 15.2 Connect Header Day/Week toggle to setViewMode in store
  - [x] 15.3 Connect Header "Add Leave" button to openLeaveModal(null) — technician dropdown starts empty
  - [x] 15.4 Connect Header activity bell to toggle isActivityLogOpen; show unread count badge (count of entries since last open)
  - [x] 15.5 Verify sidebar rows scroll in sync with Gantt rows (shared scrollable container, sidebar rows are non-scrolling labels aligned to Gantt)
  - [x] 15.6 Verify filters in FilterBar correctly filter Gantt rows and Job List Panel in real time

- [x] 16. Polish & Animations
  - [x] 16.1 Add skeleton loader: show SkeletonRow components for 300ms on initial mount before rendering real Gantt rows
  - [x] 16.2 Verify all framer-motion animations match the animation spec (modal scale+fade, panel slide, bar hover, filter chip dismiss)
  - [x] 16.3 Ensure smooth horizontal scroll on Gantt (overflow-x: auto, scroll-behavior: smooth)
  - [x] 16.4 Add subtle alternating row backgrounds (white / slate-50) across both sidebar and Gantt rows
  - [x] 16.5 Final visual pass: check spacing, font sizes, border radii, shadow depths match design spec on a 1440px viewport
