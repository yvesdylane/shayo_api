import { Body, Post } from '@nestjs/common';
import { AdminController } from '../decorators/adminControllerDecorator';
import { SendNotificationDto } from '../dto/sendNotificationDto';
import { BroadcastService } from '../services/broadcastService';

@AdminController('admin/notifications')
export class AdminNotificationController {
  constructor(private readonly broadcastService: BroadcastService) {}

  @Post()
  send(@Body() dto: SendNotificationDto) {
    return this.broadcastService.send(dto);
  }
}
