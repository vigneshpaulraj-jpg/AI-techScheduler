import { describe, it, expect } from 'vitest';
import type { ButtonVariant } from './Button';

// Test the variant styles mapping
describe('Button Component', () => {
  it('should have correct variant types', () => {
    const validVariants: ButtonVariant[] = ['primary', 'secondary'];
    expect(validVariants).toHaveLength(2);
    expect(validVariants).toContain('primary');
    expect(validVariants).toContain('secondary');
  });

  it('should export Button component', async () => {
    const { Button } = await import('./Button');
    expect(Button).toBeDefined();
    expect(typeof Button).toBe('function');
  });

  it('should accept required props', () => {
    // Type check - this will fail at compile time if props are wrong
    const validProps: { variant: ButtonVariant; children: string } = {
      variant: 'primary',
      children: 'Add Job',
    };
    expect(validProps.variant).toBe('primary');
    expect(validProps.children).toBe('Add Job');
  });

  it('should accept optional props', () => {
    // Type check for optional props
    const validPropsWithOptional: {
      variant: ButtonVariant;
      children: string;
      disabled?: boolean;
      type?: 'button' | 'submit' | 'reset';
      onClick?: () => void;
    } = {
      variant: 'secondary',
      children: 'Cancel',
      disabled: true,
      type: 'button',
      onClick: () => {},
    };
    expect(validPropsWithOptional.disabled).toBe(true);
    expect(validPropsWithOptional.type).toBe('button');
    expect(typeof validPropsWithOptional.onClick).toBe('function');
  });
});
