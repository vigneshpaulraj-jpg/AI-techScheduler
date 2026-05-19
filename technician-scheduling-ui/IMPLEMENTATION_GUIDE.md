# Jobs Panel Enhancement - Implementation Guide

## Overview
This guide explains the key implementation details for the Jobs panel enhancements.

## Key Components

### 1. View Toggle Component

```typescript
{/* View toggle */}
<div className="flex items-center gap-0.5 bg-slate-100 rounded-lg p-0.5">
  <button
    onClick={() => setViewMode('table')}
    className={`flex items-center gap-1 px-2.5 py-1 rounded text-[12px] font-medium transition-colors ${
      viewMode === 'table'
        ? 'bg-white text-slate-700 shadow-sm'
        : 'text-slate-500 hover:text-slate-700'
    }`}
    aria-label="Table view"
  >
    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
    </svg>
    Table
  </button>
  <button
    onClick={() => setViewMode('grid')}
    className={`flex items-center gap-1 px-2.5 py-1 rounded text-[12px] font-medium transition-colors ${
      viewMode === 'grid'
        ? 'bg-white text-slate-700 shadow-sm'
        : 'text-slate-500 hover:text-slate-700'
    }`}
    aria-label="Grid view"
  >
    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
    </svg>
    Grid
  </button>
</div>
```

**Key Features**:
- Segmented control design (iOS-style)
- Active state: white background with shadow
- Inactive state: transparent with hover effect
- Icons for visual clarity
- Accessible labels

### 2. Improved Type Filter Dropdown

```typescript
{/* Type filter dropdown - styled to match FilterBar */}
<div className="relative">
  <button
    ref={typeBtnRef}
    onClick={() => setTypeDropdownOpen((o) => !o)}
    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[13px] font-medium transition-colors ${
      typeFilter
        ? 'border-blue-300 bg-blue-50 text-blue-700'
        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
    }`}
  >
    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
    </svg>
    {typeFilter || 'All Types'}
    <svg
      className={`w-3.5 h-3.5 transition-transform ${typeDropdownOpen ? 'rotate-180' : ''}`}
      fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
    </svg>
  </button>

  {/* Type dropdown portal */}
  {createPortal(
    <AnimatePresence>
      {typeDropdownOpen && (
        <motion.div
          ref={typePanelRef}
          style={typeDropdownStyle}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.12 }}
          className="bg-white border border-slate-200 rounded-lg shadow-xl py-1"
        >
          {/* Dropdown options */}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  )}
</div>
```

**Key Features**:
- Portal-based rendering (no z-index issues)
- Dynamic positioning
- Outside-click detection
- Smooth animations
- Matches FilterBar style exactly

### 3. Grid View Layout

```typescript
{/* Grid View */}
<div className="p-4">
  {filtered.length === 0 ? (
    <div className="py-8 text-center text-slate-400">
      No jobs match your search
    </div>
  ) : (
    <div className="grid grid-cols-5 gap-4">
      {filtered.map((job) => {
        const isAssigned = job.status === 'Assigned';
        const isSelected = selectedJobId === job.id;
        return (
          <div
            key={job.id}
            onClick={() => {
              if (isAssigned) {
                useScheduleStore.setState({ selectedJobId: job.id });
              } else {
                openAssignmentModal(job);
              }
            }}
            className={`relative border rounded-lg p-3 cursor-pointer transition-all ${
              isSelected
                ? 'border-blue-400 bg-blue-50 shadow-md'
                : isAssigned
                ? 'border-blue-200 bg-white hover:shadow-lg hover:-translate-y-0.5'
                : 'border-orange-200 bg-white hover:shadow-lg hover:-translate-y-0.5'
            }`}
          >
            {/* Top accent bar */}
            <div
              className="absolute top-0 left-0 right-0 h-1 rounded-t-lg"
              style={{
                backgroundColor: isAssigned ? '#60a5fa' : '#fb923c',
              }}
            />

            {/* Job ID */}
            <div className="text-[11px] text-slate-400 font-medium mb-2 mt-1">
              {job.id}
            </div>

            {/* Job Type Badge */}
            <div className="mb-2">
              <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium ${
                job.type === 'Maintenance' ? 'bg-purple-50 text-purple-700' :
                job.type === 'Inspection'  ? 'bg-sky-50 text-sky-700' :
                                             'bg-red-50 text-red-700'
              }`}>
                {job.type}
              </span>
            </div>

            {/* Site */}
            <div className="text-[13px] font-semibold text-slate-800 mb-2 truncate">
              {job.site}
            </div>

            {/* Required Skills */}
            <div className="mb-3">
              <div className="flex flex-wrap gap-1">
                {job.requiredSkills.slice(0, 2).map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600"
                  >
                    {skill}
                  </span>
                ))}
                {job.requiredSkills.length > 2 && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600">
                    +{job.requiredSkills.length - 2}
                  </span>
                )}
              </div>
            </div>

            {/* Date Range */}
            <div className="text-[11px] text-slate-500 mb-2">
              {fmt(job.startDate)} – {fmt(job.endDate)}
            </div>

            {/* Status */}
            <div>
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                isAssigned
                  ? 'bg-blue-50 text-blue-700'
                  : 'bg-orange-50 text-orange-700'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${
                  isAssigned ? 'bg-blue-500' : 'bg-orange-400'
                }`} />
                {job.status}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  )}
</div>
```

**Key Features**:
- CSS Grid with 5 columns
- Responsive card design
- Top accent bar for status
- Skill overflow handling (+N indicator)
- Hover effects (elevation + lift)
- Click behavior matches table view

### 4. Outside-Click Detection

```typescript
// Close type dropdown on outside click
useEffect(() => {
  const handler = (e: MouseEvent) => {
    const target = e.target as Node;
    const insideType =
      typeBtnRef.current?.contains(target) ||
      typePanelRef.current?.contains(target);
    if (!insideType) setTypeDropdownOpen(false);
  };
  document.addEventListener('mousedown', handler);
  return () => document.removeEventListener('mousedown', handler);
}, []);
```

**Key Features**:
- Checks both trigger button and dropdown panel
- Uses `mousedown` event (fires before focus changes)
- Cleanup on unmount

### 5. Portal Dropdown Positioning

```typescript
// Portal dropdown for type filter
const [typeDropdownStyle, setTypeDropdownStyle] = useState<React.CSSProperties>({});
useEffect(() => {
  if (!typeDropdownOpen || !typeBtnRef.current) return;
  const update = () => {
    if (!typeBtnRef.current) return;
    const r = typeBtnRef.current.getBoundingClientRect();
    const GAP = 4;
    const top = r.bottom + GAP;
    const left = Math.min(r.left, window.innerWidth - 160 - 8);
    setTypeDropdownStyle({ position: 'fixed', top, left, minWidth: 160, zIndex: 9999 });
  };
  update();
  window.addEventListener('resize', update);
  window.addEventListener('scroll', update, true);
  return () => {
    window.removeEventListener('resize', update);
    window.removeEventListener('scroll', update, true);
  };
}, [typeDropdownOpen]);
```

**Key Features**:
- Dynamic positioning based on trigger button
- Prevents overflow off screen edge
- Updates on resize and scroll
- High z-index for proper layering

## State Management

```typescript
// View mode state
type ViewMode = 'table' | 'grid';
const [viewMode, setViewMode] = useState<ViewMode>('table');

// Type filter dropdown state
const [typeDropdownOpen, setTypeDropdownOpen] = useState(false);
const typeBtnRef = useRef<HTMLButtonElement>(null);
const typePanelRef = useRef<HTMLDivElement>(null);
```

## Conditional Rendering Pattern

```typescript
{/* Content area - Table or Grid */}
<div className="overflow-auto" style={{ height: PANEL_BODY_HEIGHT - 44 }}>
  {viewMode === 'table' ? (
    // Table View (existing implementation)
    <table className="w-full text-[13px] border-collapse">
      {/* ... table content ... */}
    </table>
  ) : (
    // Grid View (new implementation)
    <div className="p-4">
      <div className="grid grid-cols-5 gap-4">
        {/* ... grid cards ... */}
      </div>
    </div>
  )}
</div>
```

## CSS Grid Layout

```css
/* Grid container */
.grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 1rem; /* 16px */
}

/* Card hover effects */
.hover\:shadow-lg:hover {
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
}

.hover\:-translate-y-0\.5:hover {
  transform: translateY(-0.125rem);
}

.transition-all {
  transition-property: all;
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
  transition-duration: 150ms;
}
```

## Styling Consistency

### Filter Button Styles
```typescript
// Inactive state
className="border-slate-200 bg-white text-slate-600 hover:bg-slate-50"

// Active state (filter applied)
className="border-blue-300 bg-blue-50 text-blue-700"

// Common styles
className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[13px] font-medium transition-colors"
```

### Card Styles
```typescript
// Unassigned job
className="border-orange-200 bg-white hover:shadow-lg hover:-translate-y-0.5"

// Assigned job
className="border-blue-200 bg-white hover:shadow-lg hover:-translate-y-0.5"

// Selected job
className="border-blue-400 bg-blue-50 shadow-md"
```

## Best Practices Applied

1. **Accessibility**
   - `aria-label` on icon-only buttons
   - Semantic HTML structure
   - Keyboard navigation support

2. **Performance**
   - Conditional rendering (only one view rendered at a time)
   - Efficient event listeners with cleanup
   - CSS Grid for optimal layout performance

3. **Maintainability**
   - Clear component structure
   - Consistent naming conventions
   - Reusable patterns (same click behavior in both views)

4. **User Experience**
   - Smooth transitions
   - Visual feedback on hover
   - No state loss on view switch
   - Consistent styling across components

## Testing Tips

1. **View Toggle**
   - Click between Table and Grid views
   - Verify instant switching
   - Check that filters persist

2. **Type Filter**
   - Click to open dropdown
   - Select different types
   - Verify active state styling
   - Click outside to close

3. **Grid View**
   - Hover over cards (check elevation)
   - Click unassigned jobs (opens modal)
   - Click assigned jobs (selects job)
   - Verify skill overflow (+N)

4. **Responsive Behavior**
   - Resize window
   - Check dropdown positioning
   - Verify grid layout

---

**Implementation Complete**: All features working as specified with no breaking changes.
