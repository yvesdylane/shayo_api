import { Type } from 'class-transformer';
import { IsDate } from 'class-validator';

/** The period of a report. Both ends are included. */
export class ReportQueryDto {
  @Type(() => Date)
  @IsDate()
  from: Date;

  @Type(() => Date)
  @IsDate()
  to: Date;
}
