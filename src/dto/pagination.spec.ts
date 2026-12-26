import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { PaginatedDto } from './paginatedDto';
import { PaginationQueryDto } from './paginationQueryDto';

const parse = (query: object) => plainToInstance(PaginationQueryDto, query);

describe('pagination', () => {
  it('uses defaults', () => {
    const query = parse({});
    expect([query.page, query.limit, query.skip]).toEqual([1, 20, 0]);
  });

  it('computes the offset and the number of pages', () => {
    const query = parse({ page: '3', limit: '10' });
    expect(validateSync(query)).toHaveLength(0);
    expect(query.skip).toBe(20);
    expect(new PaginatedDto(['a'], 21, query).meta).toEqual({
      page: 3,
      limit: 10,
      total: 21,
      totalPages: 3,
    });
  });

  it.each([{ page: '0' }, { limit: '101' }, { limit: 'x' }, { page: '1.5' }])(
    'rejects %o',
    (query) => {
      expect(validateSync(parse(query))).not.toHaveLength(0);
    },
  );
});
