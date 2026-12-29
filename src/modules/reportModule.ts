import { Module } from '@nestjs/common';
import { ReportService } from '../services/reportService';

@Module({
  providers: [ReportService],
  exports: [ReportService],
})
export class ReportModule {}
