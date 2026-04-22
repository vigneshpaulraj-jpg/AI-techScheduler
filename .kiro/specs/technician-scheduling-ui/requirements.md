  # Technician Scheduling UI — Requirements

## Overview
A modern, interactive web-based scheduling UI for field technician management. The product is UI-first with mock/in-memory data, built to look and feel like a real SaaS product.

---

## Requirements

### 1. Project Setup
- React + Vite + TypeScript
- Tailwind CSS for styling
- A Gantt/timeline library for the core scheduling view
- No backend, no auth, no database — all data is in-memory mock JSON

---

### 2. Mock Data

#### 2.1 Technicians
Each technician record includes:
- ID, Name
- Base location / region
- Employment type (Permanent / Contractor)
- Skills (array of skill tags)
- Current status (Available / On Leave / Assigned)
- Daily shift window (e.g., 08:00–17:00)

Minimum 15–20 realistic mock technicians across at least 3 regions.

#### 2.2 Skills
Predefined skill tags:
- Solar O&M, Inverter Maintenance, Electrical L2, Wind Turbine, HV Switching, SCADA, Civil Works

#### 2.3 Jobs / Work Orders
Each job includes:
- Job ID, Job type (Maintenance / Inspection / Repair)
- Site/location name
- Required skill(s)
- Planned start date, Planned end date
- Estimated effort (days)
- Assignment status (Unassigned / Assigned)

Minimum 20 realistic mock jobs.

#### 2.4 Assignments
Links a job to one or more technicians with a date range. Multiple technicians can be assigned to the same job with potentially different work windows.

#### 2.5 Leave / Unavailability
Each entry includes:
- Technician ID
- Start date, End date
- Type (Leave / Training / Blocked)
- Notes

---

### 3. Core UI — Gantt / Resource Timeline

This is the centerpiece of the application.

#### 3.1 Layout
- Left sidebar: list of technician rows (name, region, status badge)
- Right panel: horizontal timeline with date columns
- Rows align between sidebar and timeline

#### 3.2 Timeline Bars
- Assigned jobs → blue bars
- Leave / unavailability → orange bars
- Bars show job name or leave type as label (truncated if needed)

#### 3.3 Time Axis
- Toggle between Day view and Week view
- Smooth horizontal scroll
- Today marker (vertical line)

#### 3.4 Interactions
- Hover tooltip on each bar showing: job name, dates, technician, skill required, status
- Click on a bar to open a detail side panel or modal
- Highlight selected bar with a subtle glow/border
- Drag-and-drop to reassign a job bar to a different technician row (with overlap validation)

#### 3.5 Filters
- Filter by skill (multi-select dropdown)
- Filter by region/location
- Filters update the Gantt rows in real time

---

### 4. Job List Panel

A collapsible side panel or bottom drawer listing all jobs:
- Columns: Job ID, Type, Site, Required Skills, Dates, Status
- Unassigned jobs highlighted
- Click a job to highlight its bar on the Gantt (if assigned) or open assignment modal (if unassigned)
- Search/filter by job type or status

---

### 5. Assignment Modal

Triggered when a user selects an unassigned job and clicks "Assign":
- Shows job details at the top
- Lists technicians who are:
  - Available in the job's date range (no overlapping assignments or leave)
  - Have at least one of the required skills
- Each technician row shows: name, region, skills, current workload indicator
- User selects one or more technicians and confirms
- On confirm: assignment is created, Gantt updates immediately
- Validation: block assignment if technician has overlapping work

---

### 6. Leave / Unavailability Modal

Triggered from a "Add Leave" button or right-click on a technician row:
- Select technician (pre-filled if triggered from row)
- Select type: Leave / Training / Blocked
- Pick start and end dates
- Optional notes
- On save: leave bar appears on Gantt immediately

---

### 7. Audit / Activity Log (Minimal)
- In-memory log of actions: "Job X assigned to Technician Y by Dispatcher at [time]"
- Accessible from a small activity feed panel or icon in the header
- No persistence required

---

### 8. UI / UX Design Requirements

#### 8.1 Visual Style
- Minimal, modern SaaS aesthetic
- Color palette: neutral grays/whites for background, blue for primary actions, orange for leave, green for available status
- Soft box shadows on cards and panels
- Rounded corners (8–12px) throughout
- Clean sans-serif typography (Inter or similar)

#### 8.2 Spacing & Layout
- Proper padding — not cramped
- Clear visual hierarchy between header, sidebar, Gantt, and panels
- Responsive enough to work on a 1440px desktop screen

#### 8.3 Animations & Transitions
- Smooth bar hover effects (slight lift / shadow increase)
- Panel open/close transitions (slide or fade)
- Modal entrance animation
- Gantt scroll is smooth

#### 8.4 Status Badges
- Available → green badge
- Assigned → blue badge
- On Leave → orange badge

#### 8.5 Loading States
- Skeleton loaders for the Gantt rows on initial render (optional but preferred)

---

### 9. Header / Navigation
- App name / logo on the left
- View toggle (Day / Week) in the center or top-right of Gantt
- "Add Job" and "Add Leave" action buttons
- Activity log icon with unread count badge

---

### 10. Validation Rules (Enforced in UI)
- Cannot assign a technician to overlapping jobs
- Cannot assign a technician who lacks the required skill
- Leave dates cannot overlap with existing confirmed assignments (show warning)
- All validation errors shown inline in modals, not as alerts

---

### 11. Out of Scope
- Backend API or database
- Authentication / login
- Mobile responsiveness
- Auto-scheduling or optimization
- Salesforce integration (noted as future)
- Skill proficiency levels
- Certification tracking
- GPS / route optimization
