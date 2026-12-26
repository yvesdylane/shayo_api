import { ParseBigIdPipe } from './parseBigIdPipe';
import { ParseIdPipe } from './parseIdPipe';

describe('id pipes', () => {
  it('reads valid ids', () => {
    expect(new ParseIdPipe().transform('12')).toBe(12);
    expect(new ParseBigIdPipe().transform('9007199254740993')).toBe(
      9007199254740993n,
    );
  });

  it.each(['0', '-1', '1.5', 'abc', '', '2147483648', '1e3'])(
    'rejects "%s" as an integer id',
    (value) => {
      expect(() => new ParseIdPipe().transform(value)).toThrow('Invalid id');
    },
  );

  it.each(['0', '-1', 'abc', '9223372036854775808'])(
    'rejects "%s" as a bigint id',
    (value) => {
      expect(() => new ParseBigIdPipe().transform(value)).toThrow('Invalid id');
    },
  );
});
