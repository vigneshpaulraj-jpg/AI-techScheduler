/**
 * DataSyncProvider — Mounts the server data sync hook at the app root.
 *
 * This component is the ONLY place where useServerDataSync() is called.
 * It sits just inside QueryClientProvider and above the rest of the app.
 *
 * BEHAVIOR:
 * - While the first API fetch is in flight, shows a loading overlay.
 * - If the API is unreachable, shows an error banner but still renders
 *   the app with mock data (graceful degradation).
 * - Once data arrives, the Zustand store is hydrated and the app renders
 *   with live server data.
 *
 * IMPORTANT:
 * - Children are always rendered (even during loading) so the app shell
 *   and skeleton loaders work correctly.
 * - The loading overlay only appears on the very first load, not on
 *   background refetches.
 */

import React from 'react';
import { useServerDataSync } from '../../hooks/useServerDataSync';

interface DataSyncProviderProps {
  children: React.ReactNode;
}

export const DataSyncProvider: React.FC<DataSyncProviderProps> = ({ children }) => {
  const { isLoading, isError, isSynced, error, refetch } = useServerDataSync();

  // Show a full-screen loading state only on the very first load
  // (before any data has been synced to the store)
  const showInitialLoader = isLoading && !isSynced;

  return (
    <>
      {children}

      {/* Initial loading overlay — only shown before first successful sync */}
      {showInitialLoader && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-white/80 backdrop-blur-sm"
          aria-live="polite"
          aria-label="Loading scheduling data"
        >
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-[13px] text-slate-500 font-medium">Loading scheduling data…</p>
          </div>
        </div>
      )}

      {/* Error banner — shown when API is unreachable, non-blocking */}
      {isError && !isLoading && (
        <div
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-3 bg-red-50 border border-red-200 rounded-xl shadow-lg max-w-md"
          role="alert"
        >
          <svg
            className="w-4 h-4 text-red-500 flex-shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
          <div className="flex-1 min-w-0">
            <p className="text-[12px] font-semibold text-red-700">Unable to reach the server</p>
            <p className="text-[11px] text-red-600 truncate">
              {error?.message ?? 'Showing cached data. Changes may not be saved.'}
            </p>
          </div>
          <button
            onClick={() => refetch()}
            className="flex-shrink-0 text-[12px] font-medium text-red-700 hover:text-red-900 underline"
          >
            Retry
          </button>
        </div>
      )}
    </>
  );
};
