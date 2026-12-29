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
import { CreateDishDto } from '../dto/createDishDto';
import { DishQueryDto } from '../dto/dishQueryDto';
import { UpdateDishDto } from '../dto/updateDishDto';
import { ParseIdPipe } from '../pipes/parseIdPipe';
import { CatalogueDishService } from '../services/catalogueDishService';

@AdminController('admin/dishes')
export class AdminDishController {
  constructor(private readonly dishService: CatalogueDishService) {}

  @Get()
  list(@Query() query: DishQueryDto) {
    return this.dishService.list(query);
  }

  @Post()
  create(@Body() dto: CreateDishDto) {
    return this.dishService.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseIdPipe) id: number, @Body() dto: UpdateDishDto) {
    return this.dishService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIdPipe) id: number) {
    return this.dishService.remove(id);
  }
}
