import {
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../decorators/currentUserDecorator';
import { NotificationQueryDto } from '../dto/notificationQueryDto';
import { JwtAuthGuard } from '../guards/jwtAuthGuard';
import { ParseIdPipe } from '../pipes/parseIdPipe';
import { NotificationService } from '../services/notificationService';
import type { AuthUser } from '../types/authUser';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query() query: NotificationQueryDto) {
    return this.notificationService.listForUser(user.userId, query);
  }

  @Patch(':id/read')
  markRead(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIdPipe) id: number,
  ) {
    return this.notificationService.markReadForUser(user.userId, id);
  }
}
