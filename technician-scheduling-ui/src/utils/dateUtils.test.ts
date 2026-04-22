import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  formatDate,
  parseDate,
  getDaysBetween,
  isDateInRange,
  formatRelativeTime,
} from './dateUtils';

describe('dateUtils', () => {
  describe('formatDate', () => {
    it('should format ISO date string to default format', () => {
      const result = formatDate('2025-05-01');
      expect(result).toBe('1 May 2025');
    });

    it('should format ISO date string with custom format', () => {
      const result = formatDate('2025-05-01', 'yyyy-MM-dd');
      expect(result).toBe('2025-05-01');
    });

    it('should format ISO date string with different custom format', () => {
      const result = formatDate('2025-12-25', 'MMM d, yyyy');
      expect(result).toBe('Dec 25, 2025');
    });

    it('should handle invalid date gracefully', () => {
      const result = formatDate('invalid-date');
      expect(result).toBe('invalid-date');
    });
  });

  describe('parseDate', () => {
    it('should parse ISO date string to Date object', () => {
      const result = parseDate('2025-05-01');
      expect(result).toBeInstanceOf(Date);
      expect(result.getFullYear()).toBe(2025);
      expect(result.getMonth()).toBe(4); // May is month 4 (0-indexed)
      expect(result.getDate()).toBe(1);
    });

    it('should parse ISO datetime string', () => {
      const result = parseDate('2025-05-01T10:30:00Z');
      expect(result).toBeInstanceOf(Date);
      expect(result.getFullYear()).toBe(2025);
    });

    it('should handle invalid date string', () => {
      const result = parseDate('invalid-date');
      expect(result).toBeInstanceOf(Date);
      expect(result.toString()).toBe('Invalid Date');
    });
  });

  describe('getDaysBetween', () => {
    it('should calculate days between two ISO date strings (inclusive)', () => {
      const result = getDaysBetween('2025-05-01', '2025-05-05');
      expect(result).toBe(5); // 1, 2, 3, 4, 5 = 5 days
    });

    it('should return 1 for same start and end date', () => {
      const result = getDaysBetween('2025-05-01', '2025-05-01');
      expect(result).toBe(1);
    });

    it('should work with Date objects', () => {
      const start = new Date('2025-05-01');
      const end = new Date('2025-05-10');
      const result = getDaysBetween(start, end);
      expect(result).toBe(10);
    });

    it('should work with mixed string and Date inputs', () => {
      const result = getDaysBetween('2025-05-01', new Date('2025-05-03'));
      expect(result).toBe(3);
    });

    it('should handle negative ranges (end before start)', () => {
      const result = getDaysBetween('2025-05-10', '2025-05-01');
      expect(result).toBe(-8); // -9 + 1 = -8
    });

    it('should handle invalid dates gracefully', () => {
      const result = getDaysBetween('invalid', '2025-05-01');
      expect(result).toBe(0);
    });
  });

  describe('isDateInRange', () => {
    it('should return true when date is within range', () => {
      const result = isDateInRange('2025-05-05', '2025-05-01', '2025-05-10');
      expect(result).toBe(true);
    });

    it('should return true when date equals range start', () => {
      const result = isDateInRange('2025-05-01', '2025-05-01', '2025-05-10');
      expect(result).toBe(true);
    });

    it('should return true when date equals range end', () => {
      const result = isDateInRange('2025-05-10', '2025-05-01', '2025-05-10');
      expect(result).toBe(true);
    });

    it('should return false when date is before range', () => {
      const result = isDateInRange('2025-04-30', '2025-05-01', '2025-05-10');
      expect(result).toBe(false);
    });

    it('should return false when date is after range', () => {
      const result = isDateInRange('2025-05-11', '2025-05-01', '2025-05-10');
      expect(result).toBe(false);
    });

    it('should work with Date objects', () => {
      const date = new Date('2025-05-05');
      const start = new Date('2025-05-01');
      const end = new Date('2025-05-10');
      const result = isDateInRange(date, start, end);
      expect(result).toBe(true);
    });

    it('should work with mixed string and Date inputs', () => {
      const result = isDateInRange(
        '2025-05-05',
        new Date('2025-05-01'),
        '2025-05-10'
      );
      expect(result).toBe(true);
    });

    it('should handle invalid dates gracefully', () => {
      const result = isDateInRange('invalid', '2025-05-01', '2025-05-10');
      expect(result).toBe(false);
    });
  });

  describe('formatRelativeTime', () => {
    beforeEach(() => {
      // Mock current time to 2025-05-01 12:00:00
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2025-05-01T12:00:00Z'));
    });

    it('should format recent timestamp as relative time', () => {
      const twoHoursAgo = new Date('2025-05-01T10:00:00Z');
      const result = formatRelativeTime(twoHoursAgo);
      expect(result).toBe('about 2 hours ago');
    });

    it('should format ISO string timestamp', () => {
      const result = formatRelativeTime('2025-05-01T11:30:00Z');
      expect(result).toBe('30 minutes ago');
    });

    it('should format days ago', () => {
      const threeDaysAgo = new Date('2025-04-28T12:00:00Z');
      const result = formatRelativeTime(threeDaysAgo);
      expect(result).toBe('3 days ago');
    });

    it('should format minutes ago', () => {
      const fiveMinutesAgo = new Date('2025-05-01T11:55:00Z');
      const result = formatRelativeTime(fiveMinutesAgo);
      expect(result).toBe('5 minutes ago');
    });

    it('should work without addSuffix option', () => {
      const twoHoursAgo = new Date('2025-05-01T10:00:00Z');
      const result = formatRelativeTime(twoHoursAgo, { addSuffix: false });
      expect(result).toBe('about 2 hours');
    });

    it('should handle invalid timestamp gracefully', () => {
      const result = formatRelativeTime('invalid-date');
      expect(result).toBe('unknown time');
    });
  });
});
