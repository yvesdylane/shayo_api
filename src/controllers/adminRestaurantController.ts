import {
  Body,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { AdminController } from '../decorators/adminControllerDecorator';
import { AdminRestaurantQueryDto } from '../dto/adminRestaurantQueryDto';
import { CreateRestaurantDto } from '../dto/createRestaurantDto';
import { UpdateRestaurantDto } from '../dto/updateRestaurantDto';
import { ParseIdPipe } from '../pipes/parseIdPipe';
import { AdminRestaurantService } from '../services/adminRestaurantService';

@AdminController('admin/restaurants')
export class AdminRestaurantController {
  constructor(private readonly restaurantService: AdminRestaurantService) {}

  @Get()
  list(@Query() query: AdminRestaurantQueryDto) {
    return this.restaurantService.list(query);
  }

  @Get(':id')
  get(@Param('id', ParseIdPipe) id: number) {
    return this.restaurantService.get(id);
  }

  @Post()
  create(@Body() dto: CreateRestaurantDto) {
    return this.restaurantService.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdateRestaurantDto,
  ) {
    return this.restaurantService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIdPipe) id: number) {
    return this.restaurantService.remove(id);
  }
}
