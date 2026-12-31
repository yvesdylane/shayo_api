import { SanitizePipe } from './sanitizePipe';

describe('SanitizePipe', () => {
  const pipe = new SanitizePipe();

  it('removes tags, control characters and outer spaces at every depth', () => {
    expect(
      pipe.transform({ a: ' <b>hi</b>\u0000 ', list: [{ c: '<i>x</i>' }] }),
    ).toEqual({ a: 'hi', list: [{ c: 'x' }] });
  });

  it('does not let nested tags reassemble', () => {
    expect(pipe.transform('<scr<b>ipt>alert(1)')).not.toMatch(/<[^>]*>/);
  });

  it('reads long hostile text quickly', () => {
    const start = Date.now();
    pipe.transform('<'.repeat(100_000));
    pipe.transform('<'.repeat(50_000) + 'a' + '>'.repeat(50_000));
    expect(Date.now() - start).toBeLessThan(200);
  });

  it('refuses a body that is nested too deeply', () => {
    const body: unknown = JSON.parse('['.repeat(5000) + ']'.repeat(5000));
    expect(() => pipe.transform(body)).toThrow('nested too deeply');
  });

  it('leaves secrets exactly as typed', () => {
    const body = { password: ' <a>secret</a> ', newPassword: ' x ' };
    expect(pipe.transform(body)).toEqual(body);
  });

  it('drops keys that could pollute a prototype', () => {
    const body: unknown = JSON.parse('{"__proto__":{"admin":true},"ok":1}');
    const result = pipe.transform(body) as Record<string, unknown>;
    expect(result.admin).toBeUndefined();
    expect(result.ok).toBe(1);
  });

  it('keeps numbers, booleans and null', () => {
    expect(pipe.transform({ a: 1, b: false, c: null })).toEqual({
      a: 1,
      b: false,
      c: null,
    });
  });
});
