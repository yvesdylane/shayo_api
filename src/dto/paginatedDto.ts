import type { PaginationQueryDto } from './paginationQueryDto';

export class PaginatedDto<T> {
  readonly data: T[];
  readonly meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };

  constructor(data: T[], total: number, query: PaginationQueryDto) {
    this.data = data;
    this.meta = {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    };
  }
}
