import { Get, Query } from '@nestjs/common';
import { AdminController } from '../decorators/adminControllerDecorator';
import { PointGrantQueryDto } from '../dto/pointGrantQueryDto';
import { PointGrantService } from '../services/pointGrantService';

@AdminController('admin/point-grants')
export class AdminPointGrantController {
  constructor(private readonly pointGrantService: PointGrantService) {}

  @Get()
  list(@Query() query: PointGrantQueryDto) {
    return this.pointGrantService.list(query);
  }
}
