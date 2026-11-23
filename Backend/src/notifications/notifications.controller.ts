import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';

@ApiTags('notifications')
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'Listar notificações (mais recentes primeiro). Use afterId para buscar só as novas.' })
  @ApiQuery({ name: 'afterId', required: false, type: Number })
  findAll(@Query('afterId') afterId?: string) {
    const parsed = Number(afterId);
    return this.notificationsService.findAll(Number.isInteger(parsed) && parsed > 0 ? parsed : 0);
  }
}
