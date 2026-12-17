import { describe, expect, it } from 'vitest';
import { csrfTokenMatches } from './csrf.js';

describe('CSRF token comparison', () => {
  it('accepts only an exact matching token', () => {
    expect(csrfTokenMatches('valid-token', 'valid-token')).toBe(true);
    expect(csrfTokenMatches('valid-token', 'different-token')).toBe(false);
    expect(csrfTokenMatches(undefined, 'valid-token')).toBe(false);
    expect(csrfTokenMatches('valid-token', undefined)).toBe(false);
  });
});
