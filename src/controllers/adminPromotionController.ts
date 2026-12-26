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
import { CreatePromotionDto } from '../dto/createPromotionDto';
import { PromotionQueryDto } from '../dto/promotionQueryDto';
import { UpdatePromotionDto } from '../dto/updatePromotionDto';
import { ParseIdPipe } from '../pipes/parseIdPipe';
import { PromotionService } from '../services/promotionService';

@AdminController('admin/promotions')
export class AdminPromotionController {
  constructor(private readonly promotionService: PromotionService) {}

  @Get()
  list(@Query() query: PromotionQueryDto) {
    return this.promotionService.list(query);
  }

  @Post()
  create(@Body() dto: CreatePromotionDto) {
    return this.promotionService.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdatePromotionDto,
  ) {
    return this.promotionService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIdPipe) id: number) {
    return this.promotionService.remove(id);
  }
}
