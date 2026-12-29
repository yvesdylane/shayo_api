import { Delete, Get, HttpCode, Param, Query } from '@nestjs/common';
import { AdminController } from '../decorators/adminControllerDecorator';
import { AdminReviewQueryDto } from '../dto/adminReviewQueryDto';
import type { ReviewType } from '../dto/reviewQueryDto';
import { ParseBigIdPipe } from '../pipes/parseBigIdPipe';
import { ParseReviewTypePipe } from '../pipes/parseReviewTypePipe';
import { AdminReviewService } from '../services/adminReviewService';

@AdminController('admin/reviews')
export class AdminReviewController {
  constructor(private readonly reviewService: AdminReviewService) {}

  @Get()
  list(@Query() query: AdminReviewQueryDto) {
    return this.reviewService.list(query);
  }

  /** Each kind of review has its own ids, so the kind is part of the path. */
  @Delete(':type/:id')
  @HttpCode(204)
  remove(
    @Param('type', ParseReviewTypePipe) type: ReviewType,
    @Param('id', ParseBigIdPipe) id: bigint,
  ) {
    return this.reviewService.remove(type, id);
  }
}
