import { Controller, Get, Query } from '@nestjs/common';
import { DishListingQueryDto } from '../dto/dishListingQueryDto';
import { DishListingService } from '../services/dishListingService';

@Controller('dishes')
export class DishController {
  constructor(private readonly dishes: DishListingService) {}

  @Get()
  list(@Query() query: DishListingQueryDto) {
    return this.dishes.list(query);
  }
}
