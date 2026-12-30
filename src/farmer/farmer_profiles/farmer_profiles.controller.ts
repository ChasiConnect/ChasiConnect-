import {
  BadRequestException,
  Body,
  Controller,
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
import { CreateFarmerProfileDto } from './dto/create-farmer_profile.dto.js';
import { FarmerProfilesService } from './farmer_profiles.service.js';
import { UpdateFarmerProfileDto } from './dto/update-farmer_profile.dto.js';
import { UpdateFarmerProfileVerificationDto } from './dto/update-farmer-profile-verification.dto.js';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';
import { FarmerProfile } from './entities/farmer_profile.entity.js';
import { APP_ROLES, FarmerOnly, Roles } from '../../common/decorators/roles.decorator.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

type AuthenticatedRequest = Request & {
  user: {
    userId: number;
    email: string;
    role: string;
  };
};

@Controller('farmer-profiles')
@ApiTags('Farmer Profiles')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)

export class FarmerProfilesController {
  constructor(
    private readonly farmerProfilesService: FarmerProfilesService,
  ) {}

  @Post()
  @FarmerOnly()
  create(
    @Body() createDto: CreateFarmerProfileDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.farmerProfilesService.create(createDto, req.user.userId);
  }
@Patch(':id')
  @FarmerOnly()
  async updateProfile(@Body() updateDto: UpdateFarmerProfileDto, 
@Param('id', ParseIntPipe) id: number,
@Req() req: AuthenticatedRequest
): Promise<{message: string,farmerProfile: FarmerProfile}> {
  const updatefarmerProfile= await this.farmerProfilesService.updateProfile(updateDto, req.user.userId, id);
  if(!updatefarmerProfile){
    throw new BadRequestException('Failed to update farmer profile');
  }else{
    return{
      message: 'Farmer profile updated successfully',
      farmerProfile: updatefarmerProfile
    }

  }

  }

  @Get('me')
  @FarmerOnly()
  findMyProfile(@Req() req: AuthenticatedRequest) {
    return this.farmerProfilesService.findByUserId(req.user.userId);
  }

  @Get()
  @Roles(APP_ROLES.ADMIN, APP_ROLES.LANDOWNER)
  findAll(@Query() query: PaginationQueryDto) { return this.farmerProfilesService.findAll(query); }

  @Get(':id')
  @Roles(APP_ROLES.ADMIN, APP_ROLES.LANDOWNER)
  findOne(@Param('id', ParseIntPipe) id: number) { return this.farmerProfilesService.findOne(id); }

  @Patch(':id/verify')
  @Roles(APP_ROLES.ADMIN)
  verify(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateFarmerProfileVerificationDto, @Req() req: AuthenticatedRequest) {
    return this.farmerProfilesService.verify(id, dto.status, req.user.userId);
  }
}
