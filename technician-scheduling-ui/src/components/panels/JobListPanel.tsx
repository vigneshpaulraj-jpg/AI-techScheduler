import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import { format, parseISO } from 'date-fns';
import { useScheduleStore } from '../../store/useScheduleStore';
import type { JobType } from '../../types';

const JOB_TYPES: JobType[] = ['Maintenance', 'Inspection', 'Repair'];

// Full expanded height of the panel body (search bar + table)
const PANEL_BODY_HEIGHT = 280;

type ViewMode = 'table' | 'grid';

export const JobListPanel: React.FC = () => {
  const { jobs, isJobPanelOpen, openAssignmentModal, selectedJobId } = useScheduleStore();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<JobType | ''>('');
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [typeDropdownOpen, setTypeDropdownOpen] = useState(false);
  const typeBtnRef = useRef<HTMLButtonElement>(null);
  const typePanelRef = useRef<HTMLDivElement>(null);

  const toggle = () =>
    useScheduleStore.setState((s) => ({ isJobPanelOpen: !s.isJobPanelOpen }));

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

  const filtered = useMemo(() => {
    return jobs.filter((j) => {
      if (typeFilter && j.type !== typeFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          j.id.toLowerCase().includes(q) ||
          j.title.toLowerCase().includes(q) ||
          j.site.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [jobs, search, typeFilter]);

  const unassignedCount = jobs.filter((j) => j.status === 'Unassigned').length;
  const fmt = (d: string) => format(parseISO(d), 'd MMM yyyy');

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

  return (
    <div
      className="flex-shrink-0 bg-white"
      style={{
        // Strong top shadow creates clear visual separation from the Gantt above
        boxShadow: '0 -4px 16px rgba(0, 0, 0, 0.08)',
      }}
    >
      {/* ── Grab handle ── */}
      {/* Centered pill — signals "this panel can be opened/closed" */}
      <div className="flex justify-center pt-2 pb-0">
        <div className="w-10 h-1.5 rounded-full bg-slate-300" aria-hidden="true" />
      </div>

      {/* ── Header / toggle button ── */}
      <button
        onClick={toggle}
        className="w-full flex items-center justify-between px-5 py-3 hover:bg-slate-50 transition-colors group"
        aria-expanded={isJobPanelOpen}
        aria-controls="job-panel-body"
      >
        {/* Left: icon + title + unassigned badge */}
        <span className="flex items-center gap-2.5">
          <svg
            className="w-4 h-4 text-slate-500"
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>

          <span className="text-[13px] font-semibold text-slate-800">
            Jobs
          </span>

          {/* Total count */}
          <span className="text-[12px] text-slate-400 font-normal">
            ({jobs.length})
          </span>

          {/* Unassigned badge — draws attention to actionable items */}
          {unassignedCount > 0 && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-orange-100 text-orange-700 border border-orange-200">
              {unassignedCount} unassigned
            </span>
          )}
        </span>

        {/* Right: chevron — points UP when open (inviting close), DOWN when closed (inviting open) */}
        <svg
          className={`w-4 h-4 text-slate-400 transition-transform duration-200 group-hover:text-slate-600 ${
            isJobPanelOpen ? 'rotate-180' : 'rotate-0'
          }`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
        >
          {/* Chevron up — rotate-180 when open makes it point down (close signal) */}
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
        </svg>
      </button>

      {/* ── Collapsible body ── */}
      <AnimatePresence initial={false}>
        {isJobPanelOpen && (
          <motion.div
            id="job-panel-body"
            key="job-panel"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: PANEL_BODY_HEIGHT, opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
            className="overflow-hidden border-t border-slate-100"
          >
            {/* Search + type filter + view toggle */}
            <div className="flex items-center gap-3 px-4 py-2 border-b border-slate-100 bg-slate-50">
              <div className="relative flex-1 max-w-xs">
                <svg
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400"
                  fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round"
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text"
                  placeholder="Search jobs…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-[13px] border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                />
              </div>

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
                        <button
                          onClick={() => {
                            setTypeFilter('');
                            setTypeDropdownOpen(false);
                          }}
                          className={`w-full flex items-center gap-2 px-3 py-2 text-[13px] transition-colors ${
                            !typeFilter
                              ? 'text-blue-700 bg-blue-50'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {!typeFilter ? (
                            <svg className="w-3.5 h-3.5 text-blue-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          ) : (
                            <span className="w-3.5 h-3.5 flex-shrink-0" />
                          )}
                          All Types
                        </button>
                        {JOB_TYPES.map((t) => (
                          <button
                            key={t}
                            onClick={() => {
                              setTypeFilter(t);
                              setTypeDropdownOpen(false);
                            }}
                            className={`w-full flex items-center gap-2 px-3 py-2 text-[13px] transition-colors ${
                              typeFilter === t
                                ? 'text-blue-700 bg-blue-50'
                                : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {typeFilter === t ? (
                              <svg className="w-3.5 h-3.5 text-blue-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                              </svg>
                            ) : (
                              <span className="w-3.5 h-3.5 flex-shrink-0" />
                            )}
                            {t}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>,
                  document.body
                )}
              </div>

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
            </div>

            {/* Content area - Table or Grid */}
            <div className="overflow-auto" style={{ height: PANEL_BODY_HEIGHT - 44 }}>
              {viewMode === 'table' ? (
                // Table View
                <table className="w-full text-[13px] border-collapse">
                  <thead className="sticky top-0 bg-slate-50 z-10">
                    <tr>
                      {['Job ID', 'Type', 'Site', 'Skills', 'Dates', 'Status'].map((h) => (
                        <th
                          key={h}
                          className="text-left px-4 py-2 text-[11px] font-semibold text-slate-500 uppercase tracking-wide border-b border-slate-200 whitespace-nowrap"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((job) => {
                      const isAssigned = job.status === 'Assigned';
                      const isSelected = selectedJobId === job.id;
                      return (
                        <tr
                          key={job.id}
                          onClick={() => {
                            if (isAssigned) {
                              useScheduleStore.setState({ selectedJobId: job.id });
                            } else {
                              openAssignmentModal(job);
                            }
                          }}
                          className={[
                            'border-b border-slate-100 cursor-pointer transition-colors',
                            isSelected ? 'bg-blue-50' : 'hover:bg-slate-50',
                          ].join(' ')}
                        >
                          {/* Left accent border via inset box-shadow on first cell */}
                          <td
                            className="px-4 py-2.5 font-medium text-slate-800 whitespace-nowrap"
                            style={{
                              boxShadow: `inset 4px 0 0 ${isAssigned ? '#60a5fa' : '#fb923c'}`,
                            }}
                          >
                            {job.id}
                          </td>
                          <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium ${
                              job.type === 'Maintenance' ? 'bg-purple-50 text-purple-700' :
                              job.type === 'Inspection'  ? 'bg-sky-50 text-sky-700' :
                                                           'bg-red-50 text-red-700'
                            }`}>
                              {job.type}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-slate-600 max-w-[180px] truncate">
                            {job.site}
                          </td>
                          <td className="px-4 py-2.5 text-slate-500 max-w-[200px]">
                            <span className="truncate block">{job.requiredSkills.join(', ')}</span>
                          </td>
                          <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">
                            {fmt(job.startDate)} – {fmt(job.endDate)}
                          </td>
                          <td className="px-4 py-2.5 whitespace-nowrap">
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
                          </td>
                        </tr>
                      );
                    })}
                    {filtered.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                          No jobs match your search
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              ) : (
                // Grid View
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
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
