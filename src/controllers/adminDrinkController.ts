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
import { CreateDrinkDto } from '../dto/createDrinkDto';
import { DrinkQueryDto } from '../dto/drinkQueryDto';
import { UpdateDrinkDto } from '../dto/updateDrinkDto';
import { ParseIdPipe } from '../pipes/parseIdPipe';
import { CatalogueDrinkService } from '../services/catalogueDrinkService';

@AdminController('admin/drinks')
export class AdminDrinkController {
  constructor(private readonly drinkService: CatalogueDrinkService) {}

  @Get()
  list(@Query() query: DrinkQueryDto) {
    return this.drinkService.list(query);
  }

  @Post()
  create(@Body() dto: CreateDrinkDto) {
    return this.drinkService.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseIdPipe) id: number, @Body() dto: UpdateDrinkDto) {
    return this.drinkService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIdPipe) id: number) {
    return this.drinkService.remove(id);
  }
}
