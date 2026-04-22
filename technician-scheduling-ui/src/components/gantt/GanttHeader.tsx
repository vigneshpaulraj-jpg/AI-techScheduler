import React from 'react';
import {
  addDays,
  addWeeks,
  format,
  startOfWeek,
  isSameMonth,
  differenceInDays,
  startOfDay,
} from 'date-fns';
import { DAY_WIDTH, WEEK_WIDTH } from '../../hooks/useGanttLayout';
import type { ViewMode } from '../../hooks/useGanttLayout';

interface GanttHeaderProps {
  chartStartDate: Date;
  totalColumns: number;
  viewMode: ViewMode;
}

export const GanttHeader: React.FC<GanttHeaderProps> = ({
  chartStartDate,
  totalColumns,
  viewMode,
}) => {
  if (viewMode === 'day') {
    return <DayHeader chartStartDate={chartStartDate} totalDays={totalColumns} />;
  }
  return (
    <WeekHeader
      chartStartDate={chartStartDate}
      totalColumns={totalColumns}
    />
  );
};

// ─── Day view header ──────────────────────────────────────────────────────────

const DayHeader: React.FC<{ chartStartDate: Date; totalDays: number }> = ({
  chartStartDate,
  totalDays,
}) => {
  const days = Array.from({ length: totalDays }, (_, i) => addDays(chartStartDate, i));

  const monthGroups: { label: string; count: number }[] = [];
  days.forEach((day) => {
    const label = format(day, 'MMMM yyyy');
    const last = monthGroups[monthGroups.length - 1];
    if (last && last.label === label) last.count++;
    else monthGroups.push({ label, count: 1 });
  });

  return (
    <div className="bg-white select-none">
      {/* Month row */}
      <div className="flex border-b border-slate-100" style={{ height: 20 }}>
        {monthGroups.map((group) => (
          <div
            key={group.label}
            className="flex-shrink-0 flex items-center px-2 text-[11px] font-semibold text-slate-500 border-r border-slate-100 overflow-hidden"
            style={{ width: group.count * DAY_WIDTH }}
          >
            {group.label}
          </div>
        ))}
      </div>

      {/* Day row */}
      <div className="flex" style={{ height: 28 }}>
        {days.map((day, i) => {
          const isToday =
            format(day, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
          const isWeekend = [0, 6].includes(day.getDay());
          return (
            <div
              key={i}
              className={[
                'flex-shrink-0 flex flex-col items-center justify-center border-r border-slate-100',
                isToday ? 'bg-blue-50' : isWeekend ? 'bg-slate-50' : '',
              ].join(' ')}
              style={{ width: DAY_WIDTH }}
            >
              <span
                className={`text-[10px] font-medium ${
                  isToday ? 'text-blue-600' : 'text-slate-400'
                }`}
              >
                {format(day, 'EEE')}
              </span>
              <span
                className={`text-[11px] font-semibold leading-none ${
                  isToday ? 'text-blue-600' : 'text-slate-700'
                }`}
              >
                {format(day, 'd')}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── Week view header ─────────────────────────────────────────────────────────
//
// CRITICAL: week columns must be anchored to chartStartDate, NOT to
// startOfWeek(chartStartDate). The bars use dateToPixel(date, chartStartDate)
// which treats chartStartDate as pixel-0. The header must do the same.
//
// Each column i covers the 7-day window starting at chartStartDate + i*7 days.
// Column width = WEEK_WIDTH px. Column i starts at pixel i * WEEK_WIDTH.
// This is identical to how dateToPixel maps dates → pixels in week mode.

const WeekHeader: React.FC<{
  chartStartDate: Date;
  totalColumns: number;
}> = ({ chartStartDate, totalColumns }) => {
  // Build columns anchored to chartStartDate (same origin as dateToPixel)
  const columns = Array.from({ length: totalColumns }, (_, i) => ({
    start: addDays(chartStartDate, i * 7),
    end: addDays(chartStartDate, i * 7 + 6),
  }));

  // Group columns by month for the top label row
  const monthGroups: { label: string; count: number }[] = [];
  columns.forEach(({ start, end }) => {
    // Use the day that falls in the majority of the week (Thursday = day 3)
    const thursday = addDays(start, 3);
    const label = format(thursday, 'MMMM yyyy');
    const last = monthGroups[monthGroups.length - 1];
    if (last && last.label === label) last.count++;
    else monthGroups.push({ label, count: 1 });
  });

  const today = new Date();

  return (
    <div className="bg-white select-none">
      {/* Month row */}
      <div className="flex border-b border-slate-100" style={{ height: 20 }}>
        {monthGroups.map((group) => (
          <div
            key={group.label}
            className="flex-shrink-0 flex items-center px-2 text-[11px] font-semibold text-slate-500 border-r border-slate-100 overflow-hidden"
            style={{ width: group.count * WEEK_WIDTH }}
          >
            {group.label}
          </div>
        ))}
      </div>

      {/* Week row — each column is exactly WEEK_WIDTH px, same as dateToPixel */}
      <div className="flex" style={{ height: 28 }}>
        {columns.map(({ start, end }, i) => {
          const containsToday = today >= start && today <= end;
          return (
            <div
              key={i}
              className={[
                'flex-shrink-0 flex items-center justify-center border-r border-slate-100 text-[11px] font-medium',
                containsToday ? 'bg-blue-50 text-blue-600' : 'text-slate-600',
              ].join(' ')}
              style={{ width: WEEK_WIDTH }}
            >
              {format(start, 'd MMM')}
              {!isSameMonth(start, end)
                ? ` – ${format(end, 'd MMM')}`
                : ` – ${format(end, 'd')}`}
            </div>
          );
        })}
      </div>
    </div>
  );
};
