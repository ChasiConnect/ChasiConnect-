import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { APP_ROLES, Roles } from '../common/decorators/roles.decorator.js';
import { AdminDashboardService } from './admin-dashboard.service.js';
@Controller('admin/dashboard') @UseGuards(JwtAuthGuard, RolesGuard) @Roles(APP_ROLES.ADMIN)
export class AdminDashboardController { constructor(private readonly dashboard: AdminDashboardService) {} @Get() summary() { return this.dashboard.summary(); } }
