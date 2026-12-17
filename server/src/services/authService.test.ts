import { describe, expect, it } from 'vitest';
import bcrypt from 'bcryptjs';

describe('password hashing', () => {
  it('uses a one-way hash rather than storing the supplied password', async () => {
    const password = 'a-long-test-password';
    const hash = await bcrypt.hash(password, 10);

    expect(hash).not.toBe(password);
    expect(await bcrypt.compare(password, hash)).toBe(true);
    expect(await bcrypt.compare('a-different-password', hash)).toBe(false);
  });
});
