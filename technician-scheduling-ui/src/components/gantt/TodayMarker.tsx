import React from 'react';
import { dateToPixel } from '../../hooks/useGanttLayout';
import type { ViewMode } from '../../hooks/useGanttLayout';

interface TodayMarkerProps {
  chartStartDate: Date;
  viewMode: ViewMode;
  /** Total height of the Gantt body in px */
  totalHeight: number;
}

export const TodayMarker: React.FC<TodayMarkerProps> = ({
  chartStartDate,
  viewMode,
  totalHeight,
}) => {
  const today = new Date();
  const left = dateToPixel(today, chartStartDate, viewMode);

  // Don't render if today is before the chart start
  if (left < 0) return null;

  return (
    <div
      className="absolute top-0 z-10 pointer-events-none"
      style={{ left, height: totalHeight }}
    >
      {/* "Today" label */}
      <div className="absolute -top-5 left-1/2 -translate-x-1/2 bg-blue-500 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded whitespace-nowrap">
        Today
      </div>
      {/* Vertical line */}
      <div className="w-px h-full bg-blue-500 opacity-60" />
    </div>
  );
};
