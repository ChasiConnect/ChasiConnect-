import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { InvestmentReturnsService } from './investment-returns.service.js';
import { CreateInvestmentReturnDto } from './dto/create-investment-return.dto.js';
import { UpdateInvestmentReturnDto } from './dto/update-investment-return.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { APP_ROLES, Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
@Controller() @UseGuards(JwtAuthGuard, RolesGuard)
export class InvestmentReturnsController {
  constructor(private readonly service: InvestmentReturnsService) {}
  @Post('projects/:projectId/distribute-returns') @Roles(APP_ROLES.ADMIN) distribute(@Param('projectId', ParseIntPipe) id: number) { return this.service.distribute(id); }
  @Post('investment-returns') @Roles(APP_ROLES.ADMIN) create(@Body() dto: CreateInvestmentReturnDto) { return this.service.create(dto); }
  @Get('investment-returns') @Roles(APP_ROLES.INVESTOR, APP_ROLES.ADMIN) findAll(@CurrentUser('userId') id: number, @CurrentUser('role') role: string) { return this.service.findAll(id, role === APP_ROLES.ADMIN); }
  @Get('investments/:investmentId/returns') @Roles(APP_ROLES.INVESTOR, APP_ROLES.ADMIN) findByInvestment(@Param('investmentId', ParseIntPipe) id: number, @CurrentUser('userId') userId: number, @CurrentUser('role') role: string) { return this.service.findByInvestment(id, userId, role === APP_ROLES.ADMIN); }
  @Get('investment-returns/:id') @Roles(APP_ROLES.INVESTOR, APP_ROLES.ADMIN) findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser('userId') userId: number, @CurrentUser('role') role: string) { return this.service.findOne(id, userId, role === APP_ROLES.ADMIN); }
  @Patch('investment-returns/:id') @Roles(APP_ROLES.ADMIN) update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateInvestmentReturnDto) { return this.service.update(id, dto); }
}
