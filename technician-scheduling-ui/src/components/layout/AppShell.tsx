import React from 'react';
import { Header } from './Header';

/**
 * AppShell — full-viewport flex layout.
 *
 * New scroll architecture (single shared scroll container):
 *
 * ┌─────────────────────────────────────────────────────┐
 * │  Header (fixed, 56px)                               │
 * ├─────────────────────────────────────────────────────┤
 * │  FilterBar (fixed below header)                     │
 * ├──────────────┬──────────────────────────────────────┤
 * │  Sticky      │  Sticky date header (top: 0)         │
 * │  Sidebar     ├──────────────────────────────────────┤
 * │  (left: 0)   │  Gantt rows (horiz scroll only)      │
 * │              │                                      │
 * ├──────────────┴──────────────────────────────────────┤
 * │  JobListPanel (fixed bottom drawer)                 │
 * └─────────────────────────────────────────────────────┘
 *
 * The single `overflow-y: auto` container wraps both sidebar
 * and Gantt rows. The sidebar is `position: sticky; left: 0`
 * so it never scrolls horizontally. The Gantt area handles
 * its own horizontal overflow.
 */
interface AppShellProps {
  filterBar?: React.ReactNode;
  /** Must be a GanttChart component — rendered directly inside the scroll area */
  ganttChart?: React.ReactNode;
  jobListPanel?: React.ReactNode;
  overlays?: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  filterBar,
  ganttChart,
  jobListPanel,
  overlays,
}) => {
  return (
    <div className="flex flex-col h-screen bg-slate-50 overflow-hidden">
      {/* ── Top nav ── */}
      <Header />

      {/* ── Filter bar (sits between header and scroll area) ── */}
      {filterBar && (
        <div className="flex-shrink-0 border-b border-slate-200 bg-white z-20">
          {filterBar}
        </div>
      )}

      {/* ── Main area: single vertical scroll container ── */}
      <div className="flex flex-1 overflow-hidden">
        {/*
          The GanttChart component owns the single scroll container.
          It renders the sticky sidebar column and the Gantt rows column
          side-by-side inside one scrollable div, so vertical scroll
          always moves both together — no JS sync needed.
        */}
        <div className="flex-1 overflow-hidden">
          {ganttChart ?? (
            <div className="flex items-center justify-center h-full text-slate-400 text-[13px]">
              Gantt chart coming soon…
            </div>
          )}
        </div>
      </div>

      {/* ── Job list panel (bottom drawer) ── */}
      {jobListPanel}

      {/* ── Modals / overlays ── */}
      {overlays}
    </div>
  );
};
