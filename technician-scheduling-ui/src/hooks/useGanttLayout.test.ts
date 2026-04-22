import { describe, it, expect } from 'vitest';
import {
  dateToPixel,
  durationToWidth,
  getVisibleDateRange,
  useGanttLayout,
  DAY_WIDTH,
  WEEK_WIDTH,
} from './useGanttLayout';

describe('useGanttLayout', () => {
  // Use UTC dates to avoid timezone issues in tests
  const chartStartDate = new Date(Date.UTC(2025, 4, 1)); // May 1, 2025 UTC

  describe('dateToPixel', () => {
    it('should convert date to pixel position in day view', () => {
      const date = new Date(Date.UTC(2025, 4, 5)); // May 5, 2025 UTC - 4 days after start
      const result = dateToPixel(date, chartStartDate, 'day');
      expect(result).toBe(4 * DAY_WIDTH); // 4 * 48 = 192
    });

    it('should return 0 for the start date in day view', () => {
      const result = dateToPixel(chartStartDate, chartStartDate, 'day');
      expect(result).toBe(0);
    });

    it('should convert date to pixel position in week view', () => {
      const date = new Date(Date.UTC(2025, 4, 15)); // May 15, 2025 UTC - 14 days after start (2 weeks)
      const result = dateToPixel(date, chartStartDate, 'week');
      expect(result).toBe((14 / 7) * WEEK_WIDTH); // 2 * 120 = 240
    });

    it('should handle partial weeks in week view', () => {
      const date = new Date(Date.UTC(2025, 4, 5)); // May 5, 2025 UTC - 4 days after start
      const result = dateToPixel(date, chartStartDate, 'week');
      expect(result).toBe((4 / 7) * WEEK_WIDTH); // ~68.57
    });
  });

  describe('durationToWidth', () => {
    it('should calculate width for single day in day view', () => {
      const start = new Date(Date.UTC(2025, 4, 1));
      const end = new Date(Date.UTC(2025, 4, 1));
      const result = durationToWidth(start, end, 'day');
      expect(result).toBe(DAY_WIDTH); // 1 day = 48px
    });

    it('should calculate width for multiple days in day view', () => {
      const start = new Date(Date.UTC(2025, 4, 1));
      const end = new Date(Date.UTC(2025, 4, 5)); // 5 days inclusive
      const result = durationToWidth(start, end, 'day');
      expect(result).toBe(5 * DAY_WIDTH); // 5 * 48 = 240
    });

    it('should calculate width for one week in week view', () => {
      const start = new Date(Date.UTC(2025, 4, 1));
      const end = new Date(Date.UTC(2025, 4, 7)); // 7 days inclusive
      const result = durationToWidth(start, end, 'week');
      expect(result).toBe(WEEK_WIDTH); // 120px
    });

    it('should calculate width for partial week in week view', () => {
      const start = new Date(Date.UTC(2025, 4, 1));
      const end = new Date(Date.UTC(2025, 4, 3)); // 3 days
      const result = durationToWidth(start, end, 'week');
      expect(result).toBe((3 / 7) * WEEK_WIDTH); // ~51.43
    });
  });

  describe('getVisibleDateRange', () => {
    it('should calculate visible range at scroll position 0 in day view', () => {
      const scrollLeft = 0;
      const viewportWidth = 480; // 10 days worth
      const result = getVisibleDateRange(
        scrollLeft,
        viewportWidth,
        chartStartDate,
        'day'
      );

      // Verify the range spans 10 days
      expect(result.startDate.toISOString().split('T')[0]).toBe('2025-04-30');
      expect(result.endDate.toISOString().split('T')[0]).toBe('2025-05-10');
    });

    it('should calculate visible range with scroll offset in day view', () => {
      const scrollLeft = 240; // 5 days scrolled (5 * 48)
      const viewportWidth = 480; // 10 days worth
      const result = getVisibleDateRange(
        scrollLeft,
        viewportWidth,
        chartStartDate,
        'day'
      );

      expect(result.startDate.toISOString().split('T')[0]).toBe('2025-05-05');
      expect(result.endDate.toISOString().split('T')[0]).toBe('2025-05-15');
    });

    it('should calculate visible range in week view', () => {
      const scrollLeft = 0;
      const viewportWidth = 360; // 3 weeks worth (3 * 120)
      const result = getVisibleDateRange(
        scrollLeft,
        viewportWidth,
        chartStartDate,
        'week'
      );

      expect(result.startDate.toISOString().split('T')[0]).toBe('2025-04-30');
      expect(result.endDate.toISOString().split('T')[0]).toBe('2025-05-21');
    });

    it('should calculate visible range with scroll offset in week view', () => {
      const scrollLeft = 240; // 2 weeks scrolled (2 * 120)
      const viewportWidth = 360; // 3 weeks worth
      const result = getVisibleDateRange(
        scrollLeft,
        viewportWidth,
        chartStartDate,
        'week'
      );

      expect(result.startDate.toISOString().split('T')[0]).toBe('2025-05-14');
      expect(result.endDate.toISOString().split('T')[0]).toBe('2025-06-04');
    });
  });

  describe('useGanttLayout hook', () => {
    it('should return all constants and bound functions', () => {
      const layout = useGanttLayout('day', chartStartDate);

      expect(layout.DAY_WIDTH).toBe(48);
      expect(layout.WEEK_WIDTH).toBe(120);
      expect(layout.ROW_HEIGHT).toBe(56);
      expect(layout.BAR_HEIGHT).toBe(36);
      expect(layout.BAR_TOP).toBe(10);

      expect(typeof layout.dateToPixel).toBe('function');
      expect(typeof layout.durationToWidth).toBe('function');
      expect(typeof layout.getVisibleDateRange).toBe('function');
    });

    it('should provide bound dateToPixel function', () => {
      const layout = useGanttLayout('day', chartStartDate);
      const date = new Date('2025-05-05');
      const result = layout.dateToPixel(date);

      expect(result).toBe(4 * DAY_WIDTH);
    });

    it('should provide bound durationToWidth function', () => {
      const layout = useGanttLayout('day', chartStartDate);
      const start = new Date('2025-05-01');
      const end = new Date('2025-05-05');
      const result = layout.durationToWidth(start, end);

      expect(result).toBe(5 * DAY_WIDTH);
    });

    it('should provide bound getVisibleDateRange function', () => {
      const layout = useGanttLayout('day', chartStartDate);
      const result = layout.getVisibleDateRange(0, 480);

      expect(result.startDate.toISOString().split('T')[0]).toBe('2025-04-30');
      expect(result.endDate.toISOString().split('T')[0]).toBe('2025-05-10');
    });
  });
});
