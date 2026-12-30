import { Body, Controller,Delete,Get,Param, ParseIntPipe, Patch, Post, Query, UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service.js';
import { UserQueryDto } from './dto/user-query.dto.js';
import { UpdateUserStatusDto } from './dto/update-user-status.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { APP_ROLES, Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { RegisterDto } from '../auth/dto/register.dto.js';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Roles(APP_ROLES.ADMIN)
  findAll(@Query() query: UserQueryDto) {
    return this.usersService.findAll(query);
  }

  @Get(':id') @Roles(APP_ROLES.ADMIN)
  findOne(@Param('id', ParseIntPipe) id: number) { return this.usersService.findOne(id); }

  @Post() @Roles(APP_ROLES.ADMIN)
  create(@Body() dto: RegisterDto) { return this.usersService.create(dto); }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateUserDto, @CurrentUser('userId') userId: number) {
    return this.usersService.update(id, dto, userId);
  }

  @Delete(':id') @Roles(APP_ROLES.ADMIN)
  remove(@Param('id', ParseIntPipe) id: number) { return this.usersService.remove(id); }

  @Patch(':id/status')
  @Roles(APP_ROLES.ADMIN)
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserStatusDto,
    @CurrentUser('userId') adminId: number,
  ) {
    return this.usersService.updateStatus(id, dto, adminId);
  }
}
