import { Get, Query } from '@nestjs/common';
import { AdminController } from '../decorators/adminControllerDecorator';
import { ReportQueryDto } from '../dto/reportQueryDto';
import { ReportService } from '../services/reportService';

@AdminController('admin/reports')
export class AdminReportController {
  constructor(private readonly reportService: ReportService) {}

  @Get()
  get(@Query() query: ReportQueryDto) {
    return this.reportService.forPlatform(query);
  }
}
