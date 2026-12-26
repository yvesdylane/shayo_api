import type { SystemSettingModel } from '../models/systemSettingModel';

export class SystemSettingResponseDto {
  number: string;
  conversionRate: number;

  static from(systemSetting: SystemSettingModel): SystemSettingResponseDto {
    const dto = new SystemSettingResponseDto();
    dto.number = systemSetting.number;
    dto.conversionRate = systemSetting.conversionRate;
    return dto;
  }
}
