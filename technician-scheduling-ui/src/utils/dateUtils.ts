import {
  format,
  parseISO,
  differenceInDays,
  isWithinInterval,
  formatDistanceToNow,
} from 'date-fns';

/**
 * Format an ISO date string to a display format
 * @param isoDate - ISO date string (e.g., "2025-05-01")
 * @param formatString - date-fns format string (default: "d MMM yyyy")
 * @returns Formatted date string (e.g., "1 May 2025")
 */
export function formatDate(
  isoDate: string,
  formatString: string = 'd MMM yyyy'
): string {
  try {
    const date = parseISO(isoDate);
    return format(date, formatString);
  } catch (error) {
    console.error('Invalid date format:', isoDate, error);
    return isoDate;
  }
}

/**
 * Parse a date string to a Date object
 * @param dateString - ISO date string or date string
 * @returns Date object
 */
export function parseDate(dateString: string): Date {
  try {
    return parseISO(dateString);
  } catch (error) {
    console.error('Failed to parse date:', dateString, error);
    return new Date(dateString);
  }
}

/**
 * Calculate the number of days between two dates (inclusive)
 * @param startDate - Start date (ISO string or Date)
 * @param endDate - End date (ISO string or Date)
 * @returns Number of days between the dates (inclusive)
 */
export function getDaysBetween(
  startDate: string | Date,
  endDate: string | Date
): number {
  try {
    const start = typeof startDate === 'string' ? parseISO(startDate) : startDate;
    const end = typeof endDate === 'string' ? parseISO(endDate) : endDate;
    
    // Check if dates are valid
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return 0;
    }
    
    return differenceInDays(end, start) + 1; // +1 to make it inclusive
  } catch (error) {
    console.error('Failed to calculate days between:', startDate, endDate, error);
    return 0;
  }
}

/**
 * Check if a date falls within a date range (inclusive)
 * @param date - Date to check (ISO string or Date)
 * @param rangeStart - Range start date (ISO string or Date)
 * @param rangeEnd - Range end date (ISO string or Date)
 * @returns True if date is within range, false otherwise
 */
export function isDateInRange(
  date: string | Date,
  rangeStart: string | Date,
  rangeEnd: string | Date
): boolean {
  try {
    const checkDate = typeof date === 'string' ? parseISO(date) : date;
    const start = typeof rangeStart === 'string' ? parseISO(rangeStart) : rangeStart;
    const end = typeof rangeEnd === 'string' ? parseISO(rangeEnd) : rangeEnd;
    
    return isWithinInterval(checkDate, { start, end });
  } catch (error) {
    console.error('Failed to check date range:', date, rangeStart, rangeEnd, error);
    return false;
  }
}

/**
 * Format a timestamp as relative time (e.g., "2 hours ago")
 * @param timestamp - Date object or ISO string
 * @param options - Optional configuration for formatDistanceToNow
 * @returns Relative time string (e.g., "2 hours ago", "3 minutes ago")
 */
export function formatRelativeTime(
  timestamp: Date | string,
  options?: { addSuffix?: boolean; includeSeconds?: boolean }
): string {
  try {
    const date = typeof timestamp === 'string' ? parseISO(timestamp) : timestamp;
    return formatDistanceToNow(date, {
      addSuffix: true,
      includeSeconds: false,
      ...options,
    });
  } catch (error) {
    console.error('Failed to format relative time:', timestamp, error);
    return 'unknown time';
  }
}
