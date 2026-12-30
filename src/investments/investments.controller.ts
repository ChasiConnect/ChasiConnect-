import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { InvestmentsService } from './investments.service.js';
import { CreateInvestmentDto } from './dto/create-investment.dto.js';
import { UpdateInvestmentDto } from './dto/update-investment.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { APP_ROLES, Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
@Controller('investments') @UseGuards(JwtAuthGuard, RolesGuard)
export class InvestmentsController {
  constructor(private readonly service: InvestmentsService) {}
  @Post() @Roles(APP_ROLES.INVESTOR) create(@Body() dto: CreateInvestmentDto, @CurrentUser('userId') userId: number) { return this.service.create(dto, userId); }
  @Get('portfolio') @Roles(APP_ROLES.INVESTOR) portfolio(@CurrentUser('userId') id: number) { return this.service.portfolio(id); }
  @Get() @Roles(APP_ROLES.INVESTOR, APP_ROLES.ADMIN) findAll(@CurrentUser('userId') userId: number, @CurrentUser('role') role: string) { return this.service.findAll(userId, role === APP_ROLES.ADMIN); }
  @Get(':id') @Roles(APP_ROLES.INVESTOR, APP_ROLES.ADMIN) findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser('userId') userId: number, @CurrentUser('role') role: string) { return this.service.findOne(id, userId, role === APP_ROLES.ADMIN); }
  @Patch(':id/cancel') @Roles(APP_ROLES.INVESTOR) cancel(@Param('id', ParseIntPipe) id: number, @CurrentUser('userId') userId: number) { return this.service.cancel(id, userId); }
  @Patch(':id') @Roles(APP_ROLES.ADMIN) update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateInvestmentDto) { return this.service.update(id, dto); }
}
