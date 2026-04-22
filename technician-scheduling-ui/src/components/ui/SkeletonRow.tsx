import React from 'react';

interface SkeletonRowProps {
  /** Number of skeleton bars to render per row, defaults to 2 */
  barCount?: number;
}

/**
 * Shimmer skeleton matching Gantt row height (56px).
 * Renders placeholder bars with an animated left-to-right gradient sweep.
 */
export const SkeletonRow: React.FC<SkeletonRowProps> = ({ barCount = 2 }) => {
  return (
    <div
      className="flex items-center h-14 px-3 gap-3 border-b border-slate-100"
      aria-hidden="true"
    >
      {/* Avatar placeholder */}
      <div className="skeleton-shimmer w-8 h-8 rounded-full flex-shrink-0" />

      {/* Name + region placeholder */}
      <div className="flex flex-col gap-1.5 w-28 flex-shrink-0">
        <div className="skeleton-shimmer h-3 rounded w-full" />
        <div className="skeleton-shimmer h-2.5 rounded w-3/4" />
      </div>

      {/* Gantt bar placeholders */}
      <div className="flex-1 flex items-center gap-4 overflow-hidden">
        {Array.from({ length: barCount }).map((_, i) => (
          <div
            key={i}
            className="skeleton-shimmer h-9 rounded-lg"
            style={{
              width: `${80 + (i % 3) * 40}px`,
              marginLeft: i === 0 ? `${(i + 1) * 48}px` : undefined,
            }}
          />
        ))}
      </div>
    </div>
  );
};

/**
 * Renders multiple skeleton rows for the initial loading state.
 */
export const SkeletonGantt: React.FC<{ rows?: number }> = ({ rows = 8 }) => (
  <div className="flex flex-col">
    {Array.from({ length: rows }).map((_, i) => (
      <SkeletonRow key={i} barCount={i % 3 === 0 ? 3 : 2} />
    ))}
  </div>
);
