import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard.js';
import { APP_ROLES, FarmerOnly, Roles } from '../../common/decorators/roles.decorator.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { CreateFarmingProjectDto } from './dto/create-farmer_projects.dto.js';
import { UpdateFarmingProjectDto } from './dto/update-farmer_projects.dto.js';
import { FarmingProjectsService } from './farming_projects.service.js';
import { AssignProjectLandDto } from './dto/assign-project-land.dto.js';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

type AuthenticatedRequest = Request & { user: { userId: number; role: string } };

@Controller('projects')
@ApiTags('Farmer Projects')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
export class FarmingProjectsController {
  constructor(private readonly farmingProjectsService: FarmingProjectsService) {}

  @Post()
  @FarmerOnly()
  create(
    @Body() dto: CreateFarmingProjectDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.farmingProjectsService.create(dto, req.user.userId);
  }

  @Get('my')
  @FarmerOnly()
  findMine(@Req() req: AuthenticatedRequest) {
    return this.farmingProjectsService.findMine(req.user.userId);
  }

  @Get()
  findAll(@Query('status') status?: string, @Req() req?: AuthenticatedRequest) {
    return this.farmingProjectsService.findAll(status, req?.user.role);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.farmingProjectsService.findOne(id);
  }

  @Get(':id/investments')
  @Roles(APP_ROLES.ADMIN, APP_ROLES.FARMER)
  investments(@Param('id', ParseIntPipe) id: number, @Req() req: AuthenticatedRequest) {
    return this.farmingProjectsService.investmentsSummary(id, req.user.userId, (req.user as any).role);
  }

  @Get(':id/harvest-summary')
  harvestSummary(@Param('id', ParseIntPipe) id: number) { return this.farmingProjectsService.harvestSummary(id); }

  @Patch(':id/approve')
  @Roles(APP_ROLES.ADMIN)
  approve(@Param('id', ParseIntPipe) id: number, @Req() req: AuthenticatedRequest) {
    return this.farmingProjectsService.review(id, req.user.userId, 'approved');
  }

  @Patch(':id/assign-land')
  @Roles(APP_ROLES.ADMIN)
  assignLand(@Param('id', ParseIntPipe) id: number, @Body() dto: AssignProjectLandDto, @Req() req: AuthenticatedRequest) {
    return this.farmingProjectsService.assignLand(id, dto.land_id, req.user.userId);
  }

  @Patch(':id/reject')
  @Roles(APP_ROLES.ADMIN)
  reject(@Param('id', ParseIntPipe) id: number, @Req() req: AuthenticatedRequest) {
    return this.farmingProjectsService.review(id, req.user.userId, 'rejected');
  }

  @Patch(':id')
  @FarmerOnly()
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateFarmingProjectDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.farmingProjectsService.update(id, dto, req.user.userId);
  }

  @Delete(':id')
  @FarmerOnly()
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.farmingProjectsService.remove(id, req.user.userId);
  }
}
