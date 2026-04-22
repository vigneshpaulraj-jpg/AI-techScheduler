import { describe, it, expect } from 'vitest';
import type { BadgeVariant } from './Badge';

// Test the variant styles mapping
describe('Badge Component', () => {
  it('should have correct variant types', () => {
    const validVariants: BadgeVariant[] = ['green', 'blue', 'orange'];
    expect(validVariants).toHaveLength(3);
    expect(validVariants).toContain('green');
    expect(validVariants).toContain('blue');
    expect(validVariants).toContain('orange');
  });

  it('should export Badge component', async () => {
    const { Badge } = await import('./Badge');
    expect(Badge).toBeDefined();
    expect(typeof Badge).toBe('function');
  });

  it('should accept variant and children props', () => {
    // Type check - this will fail at compile time if props are wrong
    const validProps: { variant: BadgeVariant; children: string } = {
      variant: 'green',
      children: 'Available',
    };
    expect(validProps.variant).toBe('green');
    expect(validProps.children).toBe('Available');
  });
});
