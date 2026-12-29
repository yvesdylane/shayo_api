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
    const known = await client.systemSetting.findUnique({
      where: { id: SETTINGS.id },
    });
    if (known) return new SystemSettingModel(known);

    // When many requests come first together, one adds the row and the others
    // skip it. A conflict would end the transaction of the caller.
    await client.systemSetting.createMany({
      data: SETTINGS,
      skipDuplicates: true,
    });
    const row = await client.systemSetting.findUniqueOrThrow({
      where: { id: SETTINGS.id },
    });
    return new SystemSettingModel(row);
  }

  async show(): Promise<SystemSettingResponseDto> {
    return SystemSettingResponseDto.from(await this.get());
  }

  async update(dto: UpdateSystemSettingDto): Promise<SystemSettingResponseDto> {
    await this.get();
    const row = await this.prisma.systemSetting.update({
      where: { id: SETTINGS.id },
      data: dto,
    });
    return SystemSettingResponseDto.from(new SystemSettingModel(row));
  }
}
