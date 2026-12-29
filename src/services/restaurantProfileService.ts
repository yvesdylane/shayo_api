import { Injectable } from '@nestjs/common';
import { RestaurantResponseDto } from '../dto/restaurantResponseDto';
import { UpdateOwnRestaurantDto } from '../dto/updateOwnRestaurantDto';
import { PrismaService } from './prismaService';

/** The restaurant as its own admins see it, verified or not. */
@Injectable()
export class RestaurantProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async get(id: number): Promise<RestaurantResponseDto> {
    const row = await this.prisma.restaurant.findUniqueOrThrow({
      where: { id },
    });
    return RestaurantResponseDto.from(row);
  }

  async update(
    id: number,
    dto: UpdateOwnRestaurantDto,
  ): Promise<RestaurantResponseDto> {
    const row = await this.prisma.restaurant.update({
      where: { id },
      data: dto,
    });
    return RestaurantResponseDto.from(row);
  }
}
