import React from 'react';
import { useScheduleStore } from '../../store/useScheduleStore';
import { Badge } from '../ui/Badge';
import type { Technician, TechnicianStatus } from '../../types';
import type { BadgeVariant } from '../ui/Badge';
import { ROW_HEIGHT } from '../../hooks/useGanttLayout';

// Gantt date header height: 20px (month row) + 28px (day/week row) = 48px
// SidebarColumn.Header MUST be exactly this height so rows stay aligned.
export const GANTT_HEADER_HEIGHT = 48;
export const SIDEBAR_WIDTH = 260;

function statusVariant(status: TechnicianStatus): BadgeVariant {
  switch (status) {
    case 'Available': return 'green';
    case 'Assigned':  return 'blue';
    case 'On Leave':  return 'orange';
  }
}

// ─── Header (search bar) ─────────────────────────────────────────────────────

interface HeaderProps {
  onSearch: (query: string) => void;
}

const Header: React.FC<HeaderProps> = ({ onSearch }) => (
  <div
    className="flex items-center px-3 border-b border-slate-200 bg-slate-50 flex-shrink-0"
    style={{ height: GANTT_HEADER_HEIGHT, width: SIDEBAR_WIDTH }}
  >
    <div className="relative w-full">
      <svg
        className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none"
        fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
      <input
        type="text"
        placeholder="Search technicians..."
        onChange={(e) => onSearch(e.target.value)}
        className="w-full pl-8 pr-3 py-1.5 text-[12px] bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder-slate-400"
      />
    </div>
  </div>
);

// ─── Rows ─────────────────────────────────────────────────────────────────────

interface SidebarColumnProps {
  technicians: Technician[];
}

const Rows: React.FC<SidebarColumnProps> = ({ technicians }) => {
  const { getTechnicianStatus } = useScheduleStore();

  const openDetail = (id: string) =>
    useScheduleStore.setState({ selectedTechnicianId: id });

  return (
    <div style={{ width: SIDEBAR_WIDTH }}>
      {technicians.map((tech, index) => {
        const status = getTechnicianStatus(tech.id);
        const isAlt = index % 2 === 1;

        return (
          <div
            key={tech.id}
            className={`flex items-center gap-3 px-4 border-b border-slate-100 cursor-pointer hover:bg-blue-50 transition-colors ${
              isAlt ? 'bg-slate-50' : 'bg-white'
            }`}
            style={{ height: ROW_HEIGHT }}
            onClick={() => openDetail(tech.id)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && openDetail(tech.id)}
            aria-label={`View details for ${tech.name}`}
          >
            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[11px] font-semibold flex-shrink-0 select-none">
              {tech.avatarInitials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[14px] font-medium text-slate-900 truncate leading-tight">
                {tech.name}
              </p>
              <p className="text-[12px] text-slate-500 truncate leading-tight">
                {tech.region}
              </p>
            </div>
            <Badge variant={statusVariant(status)}>
              {status}
            </Badge>
          </div>
        );
      })}

      {technicians.length === 0 && (
        <div className="flex items-center justify-center h-24 text-[13px] text-slate-400">
          No technicians match
        </div>
      )}
    </div>
  );
};

// Export both as named exports and as a namespace object
export const SidebarColumnHeader = Header;
export const SidebarColumnRows = Rows;
