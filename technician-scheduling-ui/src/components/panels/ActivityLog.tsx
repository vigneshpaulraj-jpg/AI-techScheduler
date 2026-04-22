import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useScheduleStore } from '../../store/useScheduleStore';
import { formatRelativeTime } from '../../utils/dateUtils';
import type { AuditEntryType } from '../../types';

const MAX_ENTRIES = 50;

function EntryIcon({ type }: { type: AuditEntryType }) {
  if (type === 'assign') {
    return (
      <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
        <svg className="w-3.5 h-3.5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
      </div>
    );
  }
  if (type === 'leave') {
    return (
      <div className="w-7 h-7 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0">
        <svg className="w-3.5 h-3.5 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      </div>
    );
  }
  // remove
  return (
    <div className="w-7 h-7 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
      <svg className="w-3.5 h-3.5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
      </svg>
    </div>
  );
}

export const ActivityLog: React.FC = () => {
  const { auditLog, isActivityLogOpen } = useScheduleStore();

  const close = () => useScheduleStore.setState({ isActivityLogOpen: false });

  const entries = auditLog.slice(0, MAX_ENTRIES);

  return (
    <AnimatePresence>
      {isActivityLogOpen && (
        <>
          {/* Backdrop (subtle) */}
          <motion.div
            key="log-backdrop"
            className="fixed inset-0 z-30"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
          />

          {/* Slide-in panel */}
          <motion.div
            key="log-panel"
            className="fixed top-0 right-0 h-full w-80 bg-white border-l border-slate-200 shadow-xl z-40 flex flex-col"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 flex-shrink-0">
              <h2 className="text-[14px] font-semibold text-slate-900">Activity Log</h2>
              <button
                onClick={close}
                className="text-slate-400 hover:text-slate-600 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 rounded"
                aria-label="Close activity log"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Entries */}
            <div className="flex-1 overflow-y-auto">
              {entries.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full gap-3 text-slate-400">
                  <svg className="w-10 h-10 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                  <p className="text-[13px]">No activity yet</p>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {entries.map((entry) => (
                    <li key={entry.id} className="flex items-start gap-3 px-5 py-3">
                      <EntryIcon type={entry.type} />
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] text-slate-700 leading-snug">{entry.message}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {formatRelativeTime(entry.timestamp)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {auditLog.length > MAX_ENTRIES && (
              <div className="px-5 py-2 border-t border-slate-100 text-center">
                <p className="text-[11px] text-slate-400">
                  Showing {MAX_ENTRIES} of {auditLog.length} entries
                </p>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
