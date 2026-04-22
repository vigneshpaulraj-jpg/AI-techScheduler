import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useScheduleStore } from '../../store/useScheduleStore';
import { SKILLS, REGIONS } from '../../types';

// ─── Portal dropdown ──────────────────────────────────────────────────────────
//
// Rendered into document.body so no parent overflow:hidden or z-index stacking
// context can clip or obscure it.
//
// Outside-click detection tracks BOTH the trigger button ref AND the dropdown
// panel ref, so clicking inside either one never accidentally closes the menu.

interface DropdownPortalProps {
  triggerRef: React.RefObject<HTMLButtonElement>;
  panelRef: React.RefObject<HTMLDivElement>;
  open: boolean;
  children: React.ReactNode;
  minWidth?: number;
}

const DropdownPortal: React.FC<DropdownPortalProps> = ({
  triggerRef,
  panelRef,
  open,
  children,
  minWidth = 160,
}) => {
  const [style, setStyle] = useState<React.CSSProperties>({});

  // Recompute position whenever the dropdown opens or the viewport changes
  useEffect(() => {
    if (!open || !triggerRef.current) return;

    const update = () => {
      if (!triggerRef.current) return;
      const r = triggerRef.current.getBoundingClientRect();
      const GAP = 4;
      const top = r.bottom + GAP;
      // Clamp left so the panel never overflows the right edge
      const left = Math.min(r.left, window.innerWidth - minWidth - 8);
      setStyle({ position: 'fixed', top, left, minWidth, zIndex: 9999 });
    };

    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [open, triggerRef, minWidth]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          ref={panelRef}
          style={style}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.12 }}
          className="bg-white border border-slate-200 rounded-lg shadow-xl py-1"
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

// ─── FilterBar ────────────────────────────────────────────────────────────────

export const FilterBar: React.FC = () => {
  const { filterSkills, filterRegion, setFilterSkills, setFilterRegion } = useScheduleStore();

  const [skillOpen, setSkillOpen] = useState(false);
  const [regionOpen, setRegionOpen] = useState(false);

  // Separate refs for trigger buttons and portal panels
  const skillBtnRef = useRef<HTMLButtonElement>(null);
  const skillPanelRef = useRef<HTMLDivElement>(null);
  const regionBtnRef = useRef<HTMLButtonElement>(null);
  const regionPanelRef = useRef<HTMLDivElement>(null);

  // Close on outside click — must check BOTH trigger and panel refs
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = e.target as Node;

      const insideSkill =
        skillBtnRef.current?.contains(target) ||
        skillPanelRef.current?.contains(target);
      if (!insideSkill) setSkillOpen(false);

      const insideRegion =
        regionBtnRef.current?.contains(target) ||
        regionPanelRef.current?.contains(target);
      if (!insideRegion) setRegionOpen(false);
    };

    // Use 'mousedown' so we catch the event before focus changes,
    // but we do NOT call preventDefault — that would block onClick.
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const toggleSkill = useCallback(
    (skill: string) => {
      setFilterSkills(
        filterSkills.includes(skill)
          ? filterSkills.filter((s) => s !== skill)
          : [...filterSkills, skill]
      );
      // Multi-select: keep dropdown open after each toggle
    },
    [filterSkills, setFilterSkills]
  );

  const removeSkill = (skill: string) =>
    setFilterSkills(filterSkills.filter((s) => s !== skill));

  const clearAll = () => {
    setFilterSkills([]);
    setFilterRegion(null);
  };

  const hasFilters = filterSkills.length > 0 || filterRegion !== null;

  return (
    <div className="flex items-center gap-3 px-4 py-2.5 flex-wrap">

      {/* ── Skill multi-select ── */}
      <div className="relative">
        <button
          ref={skillBtnRef}
          onClick={() => {
            setSkillOpen((o) => !o);
            setRegionOpen(false);
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[13px] font-medium transition-colors ${
            filterSkills.length > 0
              ? 'border-blue-300 bg-blue-50 text-blue-700'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z" />
          </svg>
          Filter by Skill
          {filterSkills.length > 0 && (
            <span className="ml-0.5 bg-blue-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
              {filterSkills.length}
            </span>
          )}
          <svg
            className={`w-3.5 h-3.5 transition-transform ${skillOpen ? 'rotate-180' : ''}`}
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        <DropdownPortal
          triggerRef={skillBtnRef}
          panelRef={skillPanelRef}
          open={skillOpen}
          minWidth={208}
        >
          {SKILLS.map((skill) => {
            const checked = filterSkills.includes(skill);
            return (
              <button
                key={skill}
                // onClick fires after mousedown; the outside-click handler already
                // confirmed this click is inside the panel, so the dropdown stays open.
                onClick={() => toggleSkill(skill)}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <span
                  className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 transition-colors ${
                    checked ? 'bg-blue-500 border-blue-500' : 'border-slate-300'
                  }`}
                >
                  {checked && (
                    <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </span>
                {skill}
              </button>
            );
          })}
        </DropdownPortal>
      </div>

      {/* ── Region single-select ── */}
      <div className="relative">
        <button
          ref={regionBtnRef}
          onClick={() => {
            setRegionOpen((o) => !o);
            setSkillOpen(false);
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[13px] font-medium transition-colors ${
            filterRegion
              ? 'border-blue-300 bg-blue-50 text-blue-700'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          {filterRegion ?? 'Filter by Region'}
          <svg
            className={`w-3.5 h-3.5 transition-transform ${regionOpen ? 'rotate-180' : ''}`}
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        <DropdownPortal
          triggerRef={regionBtnRef}
          panelRef={regionPanelRef}
          open={regionOpen}
          minWidth={160}
        >
          {REGIONS.map((region) => (
            <button
              key={region}
              onClick={() => {
                setFilterRegion(filterRegion === region ? null : region);
                setRegionOpen(false);
              }}
              className={`w-full flex items-center gap-2 px-3 py-2 text-[13px] transition-colors ${
                filterRegion === region
                  ? 'text-blue-700 bg-blue-50'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {filterRegion === region ? (
                <svg className="w-3.5 h-3.5 text-blue-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <span className="w-3.5 h-3.5 flex-shrink-0" />
              )}
              {region}
            </button>
          ))}
        </DropdownPortal>
      </div>

      {/* ── Active filter chips ── */}
      {filterSkills.map((skill) => (
        <span
          key={skill}
          className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-1 bg-blue-100 text-blue-700 text-[12px] font-medium rounded-full"
        >
          {skill}
          <button
            onClick={() => removeSkill(skill)}
            className="w-4 h-4 rounded-full hover:bg-blue-200 flex items-center justify-center transition-colors"
            aria-label={`Remove ${skill} filter`}
          >
            <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </span>
      ))}

      {filterRegion && (
        <span className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-1 bg-blue-100 text-blue-700 text-[12px] font-medium rounded-full">
          {filterRegion}
          <button
            onClick={() => setFilterRegion(null)}
            className="w-4 h-4 rounded-full hover:bg-blue-200 flex items-center justify-center transition-colors"
            aria-label="Remove region filter"
          >
            <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </span>
      )}

      {/* ── Clear all ── */}
      {hasFilters && (
        <button
          onClick={clearAll}
          className="text-[12px] text-slate-500 hover:text-slate-700 underline underline-offset-2 transition-colors ml-1"
        >
          Clear all
        </button>
      )}
    </div>
  );
};
