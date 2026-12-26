import { UserModel } from '../models/userModel';
import { CodeService } from './codeService';

describe('CodeService', () => {
  const service = new CodeService();
  const id = '7f0c1a52-7a0e-4a0e-9d55-0d8f7f0c1a52';
  const userWith = (code: string, codeExpireAt: Date) =>
    new UserModel({ id, email: 'a@b.cm', userName: 'a', code, codeExpireAt });

  beforeAll(() => {
    process.env.JWT_SECRET ??= 'test-secret';
  });

  it('accepts its own code and never stores it in clear', () => {
    const issued = service.issue(id, 'verify');
    expect(issued.code).toMatch(/^[A-Z2-9]{8}$/);
    expect(issued.hash).not.toContain(issued.code);
    const user = userWith(issued.hash, issued.expiresAt);
    expect(service.matches(user, 'verify', issued.code)).toBe(true);
  });

  it('rejects a wrong code, another purpose and an expired code', () => {
    const issued = service.issue(id, 'verify');
    const user = userWith(issued.hash, issued.expiresAt);
    expect(service.matches(user, 'verify', 'AAAAAAAA')).toBe(false);
    expect(service.matches(user, 'reset-password', issued.code)).toBe(false);
    const expired = userWith(issued.hash, new Date(Date.now() - 1));
    expect(service.matches(expired, 'verify', issued.code)).toBe(false);
  });
});
