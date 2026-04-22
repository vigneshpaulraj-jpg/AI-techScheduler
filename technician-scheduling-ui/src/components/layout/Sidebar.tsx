import React from 'react';
import { useScheduleStore } from '../../store/useScheduleStore';
import { Badge } from '../ui/Badge';
import type { TechnicianStatus } from '../../types';
import type { BadgeVariant } from '../ui/Badge';

// Must match GanttHeader total height: 20px (month row) + 28px (day/week row) = 48px
const GANTT_HEADER_HEIGHT = 48;
const ROW_HEIGHT = 56; // px — must match GanttRow height

function statusVariant(status: TechnicianStatus): BadgeVariant {
  switch (status) {
    case 'Available': return 'green';
    case 'Assigned':  return 'blue';
    case 'On Leave':  return 'orange';
  }
}

interface SidebarProps {
  scrollRef?: React.RefObject<HTMLDivElement>;
  onScroll?: (e: React.UIEvent<HTMLDivElement>) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ scrollRef, onScroll }) => {
  const { technicians, filterRegion, filterSkills, getTechnicianStatus } = useScheduleStore();
  const [search, setSearch] = React.useState('');

  const filtered = technicians.filter((t) => {
    if (filterRegion && t.region !== filterRegion) return false;
    if (filterSkills.length > 0 && !filterSkills.some((s) => t.skills.includes(s))) return false;
    if (search && !t.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <aside className="w-[260px] flex-shrink-0 bg-white border-r border-slate-200 flex flex-col overflow-hidden">
      {/*
        This header block must be exactly GANTT_HEADER_HEIGHT (48px) tall so that
        the first technician row aligns with the first Gantt row below the date header.
        It contains a search input that also serves as the visual spacer.
      */}
      <div
        className="flex-shrink-0 border-b border-slate-200 bg-slate-50 flex items-center px-3"
        style={{ height: GANTT_HEADER_HEIGHT }}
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
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-[12px] bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder-slate-400"
          />
        </div>
      </div>

      {/* Scrollable rows — synced with Gantt body via shared scrollRef */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto overflow-x-hidden"
        style={{ scrollbarWidth: 'none' }}
        onScroll={onScroll}
      >
        {filtered.map((tech, index) => {
          const status = getTechnicianStatus(tech.id);
          const isAlt = index % 2 === 1;

          return (
            <div
              key={tech.id}
              className={`flex items-center gap-3 px-4 border-b border-slate-100 flex-shrink-0 ${
                isAlt ? 'bg-slate-50' : 'bg-white'
              }`}
              style={{ height: ROW_HEIGHT }}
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

        {filtered.length === 0 && (
          <div className="flex items-center justify-center h-24 text-[13px] text-slate-400">
            No technicians match
          </div>
        )}
      </div>
    </aside>
  );
};
