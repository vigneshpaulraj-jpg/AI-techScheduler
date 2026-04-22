import { differenceInDays, addDays, startOfDay } from 'date-fns';

// Layout constants
export const DAY_WIDTH = 48; // px per day in day view
export const WEEK_WIDTH = 120; // px per week in week view
export const ROW_HEIGHT = 56; // px per technician row
export const BAR_HEIGHT = 36; // px
export const BAR_TOP = 10; // px from row top

export type ViewMode = 'day' | 'week';

/**
 * Convert a date to pixel position on the Gantt chart
 * @param date - The date to convert
 * @param startDate - The start date of the Gantt chart (leftmost date)
 * @param viewMode - Current view mode ('day' or 'week')
 * @returns Pixel position from the left edge of the chart
 */
export function dateToPixel(
  date: Date,
  startDate: Date,
  viewMode: ViewMode
): number {
  const daysDiff = differenceInDays(startOfDay(date), startOfDay(startDate));
  
  if (viewMode === 'day') {
    return daysDiff * DAY_WIDTH;
  } else {
    // In week view, each week column represents 7 days
    return (daysDiff / 7) * WEEK_WIDTH;
  }
}

/**
 * Convert duration (in days) to pixel width
 * @param startDate - Start date of the duration
 * @param endDate - End date of the duration
 * @param viewMode - Current view mode ('day' or 'week')
 * @returns Width in pixels
 */
export function durationToWidth(
  startDate: Date,
  endDate: Date,
  viewMode: ViewMode
): number {
  // +1 to make it inclusive (e.g., May 1 to May 1 = 1 day)
  const days = differenceInDays(startOfDay(endDate), startOfDay(startDate)) + 1;
  
  if (viewMode === 'day') {
    return days * DAY_WIDTH;
  } else {
    // In week view, calculate proportional width
    return (days / 7) * WEEK_WIDTH;
  }
}

/**
 * Calculate the visible date range based on viewport scroll position and width
 * @param scrollLeft - Current horizontal scroll position in pixels
 * @param viewportWidth - Width of the visible viewport in pixels
 * @param chartStartDate - The start date of the entire Gantt chart
 * @param viewMode - Current view mode ('day' or 'week')
 * @returns Object with startDate and endDate of the visible range
 */
export function getVisibleDateRange(
  scrollLeft: number,
  viewportWidth: number,
  chartStartDate: Date,
  viewMode: ViewMode
): { startDate: Date; endDate: Date } {
  const columnWidth = viewMode === 'day' ? DAY_WIDTH : WEEK_WIDTH;
  const daysPerColumn = viewMode === 'day' ? 1 : 7;
  
  // Calculate which column is at the left edge of the viewport
  const startColumn = Math.floor(scrollLeft / columnWidth);
  const startDaysOffset = startColumn * daysPerColumn;
  
  // Calculate which column is at the right edge of the viewport
  const endColumn = Math.ceil((scrollLeft + viewportWidth) / columnWidth);
  const endDaysOffset = endColumn * daysPerColumn;
  
  const startDate = addDays(startOfDay(chartStartDate), startDaysOffset);
  const endDate = addDays(startOfDay(chartStartDate), endDaysOffset);
  
  return { startDate, endDate };
}

/**
 * Custom hook for Gantt chart layout calculations
 * @param viewMode - Current view mode ('day' or 'week')
 * @param chartStartDate - The start date of the Gantt chart
 * @returns Object with layout calculation functions and constants
 */
export function useGanttLayout(viewMode: ViewMode, chartStartDate: Date) {
  return {
    // Constants
    DAY_WIDTH,
    WEEK_WIDTH,
    ROW_HEIGHT,
    BAR_HEIGHT,
    BAR_TOP,
    
    // Functions
    dateToPixel: (date: Date) => dateToPixel(date, chartStartDate, viewMode),
    durationToWidth: (startDate: Date, endDate: Date) =>
      durationToWidth(startDate, endDate, viewMode),
    getVisibleDateRange: (scrollLeft: number, viewportWidth: number) =>
      getVisibleDateRange(scrollLeft, viewportWidth, chartStartDate, viewMode),
  };
}
