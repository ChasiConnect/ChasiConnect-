import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { InvestorProfilesService } from './investor-profiles.service.js';
import { CreateInvestorProfileDto } from './dto/create-investor-profile.dto.js';
import { UpdateInvestorProfileDto } from './dto/update-investor-profile.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { APP_ROLES, Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto.js';
@Controller('investor-profiles') @UseGuards(JwtAuthGuard, RolesGuard)
export class InvestorProfilesController {
  constructor(private readonly service: InvestorProfilesService) {}
  @Post() @Roles(APP_ROLES.INVESTOR) create(@Body() dto: CreateInvestorProfileDto, @CurrentUser('userId') userId: number) { return this.service.create(dto, userId); }
  @Get() @Roles(APP_ROLES.ADMIN) findAll(@Query() query: PaginationQueryDto) { return this.service.findAll(query); }
  @Get('me') @Roles(APP_ROLES.INVESTOR) findMine(@CurrentUser('userId') userId: number) { return this.service.findMine(userId); }
  @Get('me/portfolio') @Roles(APP_ROLES.INVESTOR) portfolio(@CurrentUser('userId') userId: number) { return this.service.portfolio(userId); }
  @Get(':id') @Roles(APP_ROLES.ADMIN) findOne(@Param('id', ParseIntPipe) id: number) { return this.service.findOne(id, undefined, true); }
  @Patch(':id') @Roles(APP_ROLES.INVESTOR) update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateInvestorProfileDto, @CurrentUser('userId') userId: number) { return this.service.update(id, dto, userId); }
}
