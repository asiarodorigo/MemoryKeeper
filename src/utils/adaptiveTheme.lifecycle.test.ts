import { describe, expect, it } from 'vitest';
import { shouldApplyAdaptiveResult } from './adaptiveTheme';

describe('shouldApplyAdaptiveResult', () => {
  it('restituisce false quando il caricamento è stato annullato', () => {
    expect(shouldApplyAdaptiveResult(true)).toBe(false);
    expect(shouldApplyAdaptiveResult(false)).toBe(true);
  });
});
