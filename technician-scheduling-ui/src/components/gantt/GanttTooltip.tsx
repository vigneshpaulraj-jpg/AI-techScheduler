import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { format, parseISO } from 'date-fns';

interface TooltipRect {
  /** Bar's bounding rect in viewport coordinates */
  barRect: DOMRect;
}

interface GanttTooltipProps {
  visible: boolean;
  barRect: DOMRect | null;
  title: string;
  site: string;
  startDate: string;
  endDate: string;
  skills: string[];
  status: string;
  type?: 'assignment' | 'leave';
  leaveType?: string;
}

export const GanttTooltip: React.FC<GanttTooltipProps> = ({
  visible,
  barRect,
  title,
  site,
  startDate,
  endDate,
  skills,
  status,
  type = 'assignment',
  leaveType,
}) => {
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  const fmt = (d: string) => format(parseISO(d), 'd MMM');

  useEffect(() => {
    if (!visible || !barRect || !tooltipRef.current) return;

    const tooltip = tooltipRef.current;
    const tooltipH = tooltip.offsetHeight;
    const tooltipW = tooltip.offsetWidth;
    const GAP = 8;
    const VIEWPORT_PADDING = 8;

    // Prefer above the bar; fall back to below if not enough room
    let top = barRect.top - tooltipH - GAP;
    if (top < VIEWPORT_PADDING) {
      top = barRect.bottom + GAP;
    }

    // Center horizontally over the bar, clamped to viewport
    let left = barRect.left + barRect.width / 2 - tooltipW / 2;
    left = Math.max(VIEWPORT_PADDING, Math.min(left, window.innerWidth - tooltipW - VIEWPORT_PADDING));

    setPos({ top, left });
  }, [visible, barRect]);

  const content = (
    <AnimatePresence>
      {visible && barRect && (
        <motion.div
          ref={tooltipRef}
          className="fixed z-[9999] pointer-events-none"
          style={{ top: pos.top, left: pos.left }}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 4 }}
          transition={{ duration: 0.15 }}
        >
          <div className="bg-gray-900 text-white rounded-lg shadow-xl px-3 py-2.5 min-w-[200px] max-w-[260px]">
            {type === 'assignment' ? (
              <>
                <p className="text-[12px] font-semibold leading-tight mb-1.5">{title}</p>
                <div className="space-y-0.5 text-[11px] text-gray-300">
                  <p><span className="text-gray-400">Site: </span>{site}</p>
                  <p><span className="text-gray-400">Dates: </span>{fmt(startDate)} → {fmt(endDate)}</p>
                  {skills.length > 0 && (
                    <p><span className="text-gray-400">Skills: </span>{skills.join(', ')}</p>
                  )}
                  <p><span className="text-gray-400">Status: </span>{status}</p>
                </div>
              </>
            ) : (
              <>
                <p className="text-[12px] font-semibold leading-tight mb-1.5">{leaveType ?? 'Leave'}</p>
                <div className="space-y-0.5 text-[11px] text-gray-300">
                  <p><span className="text-gray-400">Dates: </span>{fmt(startDate)} → {fmt(endDate)}</p>
                  {site && <p><span className="text-gray-400">Notes: </span>{site}</p>}
                </div>
              </>
            )}
          </div>
          {/* Arrow pointing down toward the bar */}
          <div
            className="absolute left-1/2 -translate-x-1/2 bottom-0 translate-y-full w-0 h-0"
            style={{
              borderLeft: '5px solid transparent',
              borderRight: '5px solid transparent',
              borderTop: '5px solid #111827',
            }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );

  return createPortal(content, document.body);
};
