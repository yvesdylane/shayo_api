import {
  Body,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { AdminController } from '../decorators/adminControllerDecorator';
import { CurrentAdmin } from '../decorators/currentAdminDecorator';
import { AdminUpdateUserDto } from '../dto/adminUpdateUserDto';
import { BulkGrantPointsDto } from '../dto/bulkGrantPointsDto';
import { GrantPointsDto } from '../dto/grantPointsDto';
import { UserQueryDto } from '../dto/userQueryDto';
import { AdminModel } from '../models/adminModel';
import { AdminUserService } from '../services/adminUserService';
import { PointGrantService } from '../services/pointGrantService';

@AdminController('admin/users')
export class AdminUserController {
  constructor(
    private readonly userService: AdminUserService,
    private readonly pointGrantService: PointGrantService,
  ) {}

  @Get()
  list(@Query() query: UserQueryDto) {
    return this.userService.list(query);
  }

  @Post('grant-points-bulk')
  grantPointsBulk(
    @CurrentAdmin() admin: AdminModel,
    @Body() dto: BulkGrantPointsDto,
  ) {
    return this.pointGrantService.grant(admin, dto.userIds, dto);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.userService.get(id);
  }

  @Patch(':id')
  update(
    @CurrentAdmin() admin: AdminModel,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminUpdateUserDto,
  ) {
    return this.userService.update(admin, id, dto);
  }

  @Post(':id/grant-points')
  grantPoints(
    @CurrentAdmin() admin: AdminModel,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: GrantPointsDto,
  ) {
    return this.pointGrantService.grant(admin, [id], dto);
  }
}
