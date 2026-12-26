import { Controller, Get, Param, Query } from '@nestjs/common';
import { PaginationQueryDto } from '../dto/paginationQueryDto';
import { ParseIdPipe } from '../pipes/parseIdPipe';
import { MenuService } from '../services/menuService';

@Controller('branches')
export class BranchController {
  constructor(private readonly menuService: MenuService) {}

  @Get(':id/menu')
  getMenu(
    @Param('id', ParseIdPipe) id: number,
    @Query() query: PaginationQueryDto,
  ) {
    return this.menuService.getPublicMenu(id, query);
  }
}
