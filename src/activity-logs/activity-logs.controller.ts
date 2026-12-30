import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { APP_ROLES, Roles } from '../common/decorators/roles.decorator.js';
import { ActivityLogsService } from './activity-logs.service.js';

@Controller('admin-activity-logs')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(APP_ROLES.ADMIN)
export class ActivityLogsController {
  constructor(private readonly logs: ActivityLogsService) {}
  @Get() findAll(@Query('admin_id') adminId?: string, @Query('entity_type') entityType?: string) {
    return this.logs.findAll(adminId ? Number(adminId) : undefined, entityType);
  }
}
