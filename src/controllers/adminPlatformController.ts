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
import { CurrentAdmin } from '../decorators/currentAdminDecorator';
import { CreateAdminDto } from '../dto/createAdminDto';
import { PaginationQueryDto } from '../dto/paginationQueryDto';
import { UpdateSystemSettingDto } from '../dto/updateSystemSettingDto';
import { SuperAdminOnly } from '../guards/adminGuard';
import { AdminModel } from '../models/adminModel';
import { ParseIdPipe } from '../pipes/parseIdPipe';
import { AdminService } from '../services/adminService';
import { DashboardService } from '../services/dashboardService';
import { SystemSettingService } from '../services/systemSettingService';

@AdminController('admin')
export class AdminPlatformController {
  constructor(
    private readonly dashboardService: DashboardService,
    private readonly adminService: AdminService,
    private readonly settingService: SystemSettingService,
  ) {}

  @Get('dashboard')
  getDashboard() {
    return this.dashboardService.get();
  }

  @Get('admins')
  listAdmins(@Query() query: PaginationQueryDto) {
    return this.adminService.list(query);
  }

  @Post('admins')
  @SuperAdminOnly()
  createAdmin(@Body() dto: CreateAdminDto) {
    return this.adminService.create(dto);
  }

  @Delete('admins/:id')
  @SuperAdminOnly()
  @HttpCode(204)
  removeAdmin(
    @CurrentAdmin() admin: AdminModel,
    @Param('id', ParseIdPipe) id: number,
  ) {
    return this.adminService.remove(admin, id);
  }

  @Get('system-settings')
  getSettings() {
    return this.settingService.show();
  }

  /** Super admins only: this decides where the money of every top-up goes. */
  @Patch('system-settings')
  @SuperAdminOnly()
  updateSettings(@Body() dto: UpdateSystemSettingDto) {
    return this.settingService.update(dto);
  }
}
