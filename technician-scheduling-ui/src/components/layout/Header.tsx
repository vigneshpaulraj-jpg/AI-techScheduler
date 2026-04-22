import React from 'react';
import { useScheduleStore } from '../../store/useScheduleStore';
import { Button } from '../ui/Button';

export const Header: React.FC = () => {
  const {
    viewMode,
    setViewMode,
    openLeaveModal,
    isActivityLogOpen,
    auditLog,
  } = useScheduleStore();

  // Simple unread count: entries added since last open (tracked by index in store)
  // We use auditLog length as a proxy — in a real app you'd track a "last seen" index
  const unreadCount = isActivityLogOpen ? 0 : Math.min(auditLog.length, 9);

  const toggleActivityLog = () => {
    useScheduleStore.setState((s) => ({ isActivityLogOpen: !s.isActivityLogOpen }));
  };

  return (
    <header className="h-14 flex items-center justify-between px-5 bg-white border-b border-slate-200 flex-shrink-0 z-30">
      {/* Left: Logo + App name */}
      <div className="flex items-center gap-2.5">
        <div className="w-7 h-7 rounded-lg bg-blue-500 flex items-center justify-center">
          <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
          </svg>
        </div>
        <span className="text-[18px] font-bold text-slate-900 tracking-tight">FieldSync</span>
      </div>

      {/* Right: controls */}
      <div className="flex items-center gap-3">
        {/* Day / Week toggle pill */}
        <div className="flex items-center bg-slate-100 rounded-lg p-0.5 gap-0.5">
          <button
            onClick={() => setViewMode('day')}
            className={`px-3 py-1.5 rounded-md text-[13px] font-medium transition-all duration-150 ${
              viewMode === 'day'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            Day
          </button>
          <button
            onClick={() => setViewMode('week')}
            className={`px-3 py-1.5 rounded-md text-[13px] font-medium transition-all duration-150 ${
              viewMode === 'week'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            Week
          </button>
        </div>

        {/* Add Leave button */}
        <Button variant="secondary" onClick={() => openLeaveModal('')}>
          + Add Leave
        </Button>

        {/* Add Job button */}
        <Button
          variant="primary"
          onClick={() => useScheduleStore.setState({ isAddJobModalOpen: true })}
        >
          + Add Job
        </Button>

        {/* Activity bell */}
        <button
          onClick={toggleActivityLog}
          className="relative w-9 h-9 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-label={`Activity log${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 w-4 h-4 bg-blue-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none">
              {unreadCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
};
