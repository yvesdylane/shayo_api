import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { SystemSettingResponseDto } from '../dto/systemSettingResponseDto';
import { UpdateSystemSettingDto } from '../dto/updateSystemSettingDto';
import { SystemSettingModel } from '../models/systemSettingModel';
import { PrismaService } from './prismaService';

/** The settings are one row. It is created with its defaults on first use. */
const SETTINGS = new SystemSettingModel({ id: 1 });

@Injectable()
export class SystemSettingService {
  constructor(private readonly prisma: PrismaService) {}

  async get(
    client: Prisma.TransactionClient = this.prisma,
  ): Promise<SystemSettingModel> {
    const row =
      (await client.systemSetting.findUnique({ where: { id: SETTINGS.id } })) ??
      (await client.systemSetting.upsert({
        where: { id: SETTINGS.id },
        create: SETTINGS,
        update: {},
      }));
    return new SystemSettingModel(row);
  }

  async show(): Promise<SystemSettingResponseDto> {
    return SystemSettingResponseDto.from(await this.get());
  }

  async update(dto: UpdateSystemSettingDto): Promise<SystemSettingResponseDto> {
    const row = await this.prisma.systemSetting.upsert({
      where: { id: SETTINGS.id },
      create: new SystemSettingModel({ ...dto, id: SETTINGS.id }),
      update: dto,
    });
    return SystemSettingResponseDto.from(new SystemSettingModel(row));
  }
}
