# Technician Scheduling UI — Design Document

## 1. Architecture Overview

### 1.1 Tech Stack
- React 18 + Vite + TypeScript
- Tailwind CSS (utility-first styling)
- `@dhtmlx/trial-react-gantt` or a custom-built timeline using `date-fns` + absolute positioning (preferred for full visual control)
- `@dnd-kit/core` for drag-and-drop on Gantt bars
- `date-fns` for all date manipulation
- `zustand` for lightweight global state (selected job, filters, assignments, leave)
- `framer-motion` for modal/panel animations

### 1.2 Folder Structure
```
src/
├── components/
│   ├── layout/
│   │   ├── AppShell.tsx          # Root layout: header + main area
│   │   ├── Header.tsx            # Top nav bar
│   │   └── Sidebar.tsx           # Left technician list sidebar
│   ├── gantt/
│   │   ├── GanttChart.tsx        # Main Gantt container
│   │   ├── GanttHeader.tsx       # Date column headers
│   │   ├── GanttRow.tsx          # Single technician row
│   │   ├── GanttBar.tsx          # Assignment or leave bar
│   │   ├── TodayMarker.tsx       # Vertical "today" line
│   │   └── GanttTooltip.tsx      # Hover tooltip
│   ├── panels/
│   │   ├── JobListPanel.tsx      # Collapsible job list drawer
│   │   └── ActivityLog.tsx       # Slide-in activity feed
│   ├── modals/
│   │   ├── AssignmentModal.tsx   # Assign job to technician(s)
│   │   └── LeaveModal.tsx        # Add leave / unavailability
│   ├── filters/
│   │   └── FilterBar.tsx         # Skill + region filter dropdowns
│   └── ui/
│       ├── Badge.tsx             # Status badge component
│       ├── Button.tsx            # Primary / secondary buttons
│       ├── Modal.tsx             # Base modal wrapper
│       ├── Tooltip.tsx           # Reusable tooltip
│       └── SkeletonRow.tsx       # Loading skeleton for Gantt rows
├── data/
│   ├── technicians.ts            # Mock technician data
│   ├── jobs.ts                   # Mock job data
│   ├── assignments.ts            # Mock assignment data
│   ├── leave.ts                  # Mock leave data
│   └── index.ts                  # Re-exports all mock data
├── store/
│   └── useScheduleStore.ts       # Zustand store
├── hooks/
│   ├── useGanttLayout.ts         # Date-to-pixel calculations
│   └── useAvailability.ts        # Availability + conflict checks
├── types/
│   └── index.ts                  # All TypeScript interfaces
├── utils/
│   └── dateUtils.ts              # Date helpers
├── App.tsx
└── main.tsx
```

---

## 2. Data Models

```typescript
// types/index.ts

type EmploymentType = 'Permanent' | 'Contractor';
type TechnicianStatus = 'Available' | 'Assigned' | 'On Leave';
type JobType = 'Maintenance' | 'Inspection' | 'Repair';
type AssignmentStatus = 'Unassigned' | 'Assigned';
type LeaveType = 'Leave' | 'Training' | 'Blocked';

interface Technician {
  id: string;
  name: string;
  region: string;
  employmentType: EmploymentType;
  skills: string[];
  status: TechnicianStatus;
  shiftStart: string;  // "08:00"
  shiftEnd: string;    // "17:00"
  avatarInitials: string;
}

interface Job {
  id: string;
  title: string;
  type: JobType;
  site: string;
  requiredSkills: string[];
  startDate: string;   // ISO date "2025-05-01"
  endDate: string;
  effortDays: number;
  status: AssignmentStatus;
}

interface Assignment {
  id: string;
  jobId: string;
  technicianId: string;
  startDate: string;
  endDate: string;
}

interface Leave {
  id: string;
  technicianId: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  notes?: string;
}

interface AuditEntry {
  id: string;
  message: string;
  timestamp: Date;
}
```

---

## 3. State Management (Zustand)

```typescript
// store/useScheduleStore.ts

interface ScheduleStore {
  // Data
  technicians: Technician[];
  jobs: Job[];
  assignments: Assignment[];
  leaves: Leave[];
  auditLog: AuditEntry[];

  // UI State
  viewMode: 'day' | 'week';
  selectedJobId: string | null;
  selectedTechnicianId: string | null;
  filterSkills: string[];
  filterRegion: string | null;
  isJobPanelOpen: boolean;
  isActivityLogOpen: boolean;
  assignmentModalJob: Job | null;
  leaveModalTechnicianId: string | null;

  // Actions
  setViewMode: (mode: 'day' | 'week') => void;
  addAssignment: (assignment: Assignment) => void;
  addLeave: (leave: Leave) => void;
  removeAssignment: (id: string) => void;
  moveAssignment: (id: string, newTechnicianId: string, newStart: string, newEnd: string) => void;
  setFilterSkills: (skills: string[]) => void;
  setFilterRegion: (region: string | null) => void;
  openAssignmentModal: (job: Job) => void;
  closeAssignmentModal: () => void;
  openLeaveModal: (technicianId: string) => void;
  closeLeaveModal: () => void;
  logAction: (message: string) => void;
}
```

---

## 4. Component Design

### 4.1 AppShell
Full-viewport layout:
```
┌─────────────────────────────────────────────────────┐
│                     Header                          │
├──────────────┬──────────────────────────────────────┤
│              │  FilterBar                           │
│  Technician  ├──────────────────────────────────────┤
│  Sidebar     │  GanttChart (scrollable)             │
│  (fixed)     │                                      │
│              │                                      │
├──────────────┴──────────────────────────────────────┤
│  JobListPanel (collapsible drawer, bottom)          │
└─────────────────────────────────────────────────────┘
```

### 4.2 Header
- Left: Logo + "FieldSync" app name
- Center: nothing (clean)
- Right: `[Day | Week]` toggle pill, `+ Add Job` button, `+ Add Leave` button, activity bell icon with badge

### 4.3 Technician Sidebar
- Fixed width: 260px
- Each row (height: 56px, matching Gantt row height):
  - Avatar circle with initials
  - Name (semibold) + region (muted small text)
  - Status badge (Available / Assigned / On Leave)
- Rows scroll in sync with Gantt rows (shared scroll container)

### 4.4 GanttChart
- Horizontally scrollable container
- `GanttHeader`: sticky date row at top
  - Day view: each column = 1 day (width: 48px)
  - Week view: each column = 1 week (width: 120px)
- `TodayMarker`: absolute positioned vertical line, blue, with "Today" label
- Each `GanttRow` renders bars for that technician's assignments and leaves
- Row height: 56px, with 8px vertical padding for bars (bar height: 40px)
- Alternating row background: white / gray-50

### 4.5 GanttBar
- Positioned absolutely using `left` and `width` calculated from dates
- Assignment bar: `bg-blue-500`, rounded-lg, text-white, truncated label
- Leave bar: `bg-orange-400`, rounded-lg, text-white, truncated label
- Hover state: `shadow-lg scale-y-105 brightness-110` transition
- Selected state: `ring-2 ring-offset-1 ring-blue-700`
- Drag handle on left edge (cursor: grab)

### 4.6 GanttTooltip
Appears on bar hover, positioned above the bar:
```
┌─────────────────────────────┐
│ WO-1042 · Maintenance       │
│ Site: Rajasthan Solar Farm  │
│ 12 May → 18 May (6 days)    │
│ Skills: Solar O&M, SCADA    │
│ Status: Assigned            │
└─────────────────────────────┘
```
- Dark background (`gray-900`), white text, rounded-lg, shadow-xl
- Fade-in animation (150ms)

### 4.7 FilterBar
- Horizontal bar below header, above Gantt
- "Filter by Skill" multi-select chip dropdown
- "Filter by Region" single-select dropdown
- Active filters shown as dismissible chips
- "Clear all" link when filters are active

### 4.8 JobListPanel
- Collapsible bottom drawer (height: 280px when open)
- Toggle button: "Jobs (20)" with chevron icon
- Table columns: Job ID | Type | Site | Skills | Dates | Status
- Unassigned rows: left border accent `border-l-4 border-orange-400`
- Assigned rows: left border `border-l-4 border-blue-400`
- Row click: if assigned → scroll Gantt to bar + highlight; if unassigned → open AssignmentModal
- Search input + Type filter dropdown at top of panel

### 4.9 AssignmentModal
```
┌──────────────────────────────────────────────────┐
│  Assign Job                              [×]      │
├──────────────────────────────────────────────────┤
│  WO-1042 · Maintenance · Rajasthan Solar Farm    │
│  12 May – 18 May  ·  Skills: Solar O&M, SCADA   │
├──────────────────────────────────────────────────┤
│  Available Technicians (skill-matched)           │
│  ┌────────────────────────────────────────────┐  │
│  │ ● Arjun Mehta    North  ████░░ 60%         │  │
│  │   Solar O&M, SCADA, Electrical L2          │  │
│  │                              [Select]      │  │
│  ├────────────────────────────────────────────┤  │
│  │ ● Priya Sharma   West   ██░░░░ 30%         │  │
│  │   Solar O&M, Inverter                      │  │
│  │                              [Select]      │  │
│  └────────────────────────────────────────────┘  │
│                                                  │
│  Selected: Arjun Mehta                           │
│                    [Cancel]  [Confirm Assign →]  │
└──────────────────────────────────────────────────┘
```
- Workload bar shows % of days in range already assigned
- Incompatible technicians shown greyed out with reason tooltip
- Multi-select supported

### 4.10 LeaveModal
```
┌──────────────────────────────────────────────┐
│  Add Leave / Unavailability          [×]     │
├──────────────────────────────────────────────┤
│  Technician  [Arjun Mehta ▾]                 │
│  Type        [Leave ▾]                       │
│  Start Date  [📅 2025-05-20]                 │
│  End Date    [📅 2025-05-23]                 │
│  Notes       [________________________]      │
│                                              │
│  ⚠ Overlaps with WO-1042 (12–18 May)        │  ← warning only
│                                              │
│              [Cancel]  [Save Leave →]        │
└──────────────────────────────────────────────┘
```

### 4.11 ActivityLog
- Slide-in panel from the right (width: 320px)
- Each entry: icon + message + relative timestamp ("2 min ago")
- Color-coded icons: assignment (blue), leave (orange), removal (red)
- Max 50 entries, newest first

---

## 5. Color System

| Token | Value | Usage |
|---|---|---|
| `primary` | `#3B82F6` (blue-500) | Buttons, assignment bars, links |
| `primary-dark` | `#1D4ED8` (blue-700) | Hover states |
| `leave` | `#FB923C` (orange-400) | Leave bars, unassigned accents |
| `success` | `#22C55E` (green-500) | Available status |
| `surface` | `#FFFFFF` | Cards, modals, sidebar |
| `bg` | `#F8FAFC` (slate-50) | App background |
| `row-alt` | `#F1F5F9` (slate-100) | Alternating Gantt rows |
| `border` | `#E2E8F0` (slate-200) | Dividers, card borders |
| `text-primary` | `#0F172A` (slate-900) | Headings |
| `text-muted` | `#64748B` (slate-500) | Secondary text |
| `today-line` | `#3B82F6` | Today marker |

---

## 6. Typography

| Element | Font | Size | Weight |
|---|---|---|---|
| App name | Inter | 18px | 700 |
| Section heading | Inter | 14px | 600 |
| Technician name | Inter | 14px | 500 |
| Region / muted | Inter | 12px | 400 |
| Bar label | Inter | 11px | 500 |
| Tooltip text | Inter | 12px | 400 |
| Button | Inter | 13px | 500 |
| Table cell | Inter | 13px | 400 |

---

## 7. Gantt Layout Calculations

```typescript
// hooks/useGanttLayout.ts

const DAY_WIDTH = 48;   // px per day in day view
const WEEK_WIDTH = 120; // px per week in week view
const ROW_HEIGHT = 56;  // px per technician row
const BAR_HEIGHT = 36;  // px
const BAR_TOP = 10;     // px from row top

function dateToPixel(date: Date, startDate: Date, viewMode: 'day' | 'week'): number {
  const daysDiff = differenceInDays(date, startDate);
  return viewMode === 'day' ? daysDiff * DAY_WIDTH : (daysDiff / 7) * WEEK_WIDTH;
}

function durationToWidth(start: Date, end: Date, viewMode: 'day' | 'week'): number {
  const days = differenceInDays(end, start) + 1;
  return viewMode === 'day' ? days * DAY_WIDTH : (days / 7) * WEEK_WIDTH;
}
```

---

## 8. Availability Logic

```typescript
// hooks/useAvailability.ts

// Returns technicians who:
// 1. Have at least one required skill
// 2. Have no overlapping assignments in the date range
// 3. Have no leave covering the date range
function getAvailableTechnicians(
  job: Job,
  technicians: Technician[],
  assignments: Assignment[],
  leaves: Leave[]
): { technician: Technician; workloadPercent: number; conflicts: string[] }[]
```

Overlap check: two ranges overlap if `startA <= endB && endA >= startB`.

---

## 9. Drag and Drop

Using `@dnd-kit/core`:
- Each `GanttBar` is a `<Draggable>` with `data: { assignmentId, technicianId }`
- Each `GanttRow` is a `<Droppable>` with `data: { technicianId }`
- On drop: run overlap + skill validation
  - Pass → call `moveAssignment()` in store + log action
  - Fail → snap back with a brief red flash on the bar

---

## 10. Animation Spec

| Interaction | Animation |
|---|---|
| Modal open | `scale(0.95) → scale(1)` + `opacity 0 → 1`, 200ms ease-out |
| Modal close | `opacity 1 → 0`, 150ms |
| Panel slide-in (activity log) | `translateX(100%) → translateX(0)`, 250ms ease-out |
| Job panel open | `translateY(100%) → translateY(0)`, 200ms ease-out |
| Bar hover | `scaleY(1.05)` + `shadow-lg`, 150ms |
| Bar drag | `opacity: 0.7` + `scale(1.02)` |
| Filter chip dismiss | `scale(1) → scale(0)` + fade, 150ms |
| Skeleton shimmer | CSS `@keyframes shimmer` left-to-right gradient sweep |
