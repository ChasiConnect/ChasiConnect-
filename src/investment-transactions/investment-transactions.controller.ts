import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { InvestmentTransactionsService } from './investment-transactions.service.js';
import { CreateInvestmentTransactionDto } from './dto/create-investment-transaction.dto.js';
import { UpdateInvestmentTransactionDto } from './dto/update-investment-transaction.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { APP_ROLES, Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
@Controller() @UseGuards(JwtAuthGuard, RolesGuard)
export class InvestmentTransactionsController {
  constructor(private readonly service: InvestmentTransactionsService) {}
  @Post('investment-transactions') @Roles(APP_ROLES.INVESTOR) create(@Body() dto: CreateInvestmentTransactionDto, @CurrentUser('userId') id: number) { return this.service.create(dto, id); }
  @Get('investment-transactions') @Roles(APP_ROLES.INVESTOR, APP_ROLES.ADMIN) findAll(@CurrentUser('userId') id: number, @CurrentUser('role') role: string) { return this.service.findAll(id, role === APP_ROLES.ADMIN); }
  @Get('investments/:investmentId/transactions') @Roles(APP_ROLES.INVESTOR, APP_ROLES.ADMIN) findByInvestment(@Param('investmentId', ParseIntPipe) id: number, @CurrentUser('userId') userId: number, @CurrentUser('role') role: string) { return this.service.findByInvestment(id, userId, role === APP_ROLES.ADMIN); }
  @Get('investment-transactions/:id') @Roles(APP_ROLES.INVESTOR, APP_ROLES.ADMIN) findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser('userId') userId: number, @CurrentUser('role') role: string) { return this.service.findOne(id, userId, role === APP_ROLES.ADMIN); }
  @Patch('investment-transactions/:id') @Roles(APP_ROLES.ADMIN) update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateInvestmentTransactionDto) { return this.service.update(id, dto); }
}
