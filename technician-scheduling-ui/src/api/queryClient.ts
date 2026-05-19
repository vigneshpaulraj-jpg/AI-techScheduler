/**
 * React Query client configuration.
 *
 * Defaults chosen for a scheduling dashboard:
 * - staleTime: 30s — data is fresh for 30s, avoids redundant refetches
 *   during normal navigation. Scheduling data changes infrequently.
 * - gcTime: 5min — keep unused cache for 5 minutes (was cacheTime in v4)
 * - retry: 2 — retry failed requests twice before surfacing error
 * - retryDelay: exponential backoff (1s, 2s)
 * - refetchOnWindowFocus: false — scheduling data doesn't need aggressive
 *   background sync; users trigger refreshes explicitly
 */

import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,          // 30 seconds
      gcTime: 5 * 60 * 1000,      // 5 minutes
      retry: 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 10_000),
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,                   // mutations should not auto-retry
    },
  },
});
