import { Controller, Get, Param, Query } from '@nestjs/common';
import { PaginationQueryDto } from '../dto/paginationQueryDto';
import { RestaurantQueryDto } from '../dto/restaurantQueryDto';
import { ParseIdPipe } from '../pipes/parseIdPipe';
import { RestaurantService } from '../services/restaurantService';

@Controller('restaurants')
export class RestaurantController {
  constructor(private readonly restaurantService: RestaurantService) {}

  @Get()
  list(@Query() query: RestaurantQueryDto) {
    return this.restaurantService.list(query);
  }

  @Get(':id')
  get(@Param('id', ParseIdPipe) id: number) {
    return this.restaurantService.get(id);
  }

  @Get(':id/branches')
  listBranches(
    @Param('id', ParseIdPipe) id: number,
    @Query() query: PaginationQueryDto,
  ) {
    return this.restaurantService.listBranches(id, query);
  }
}
