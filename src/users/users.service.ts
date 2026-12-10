import {
  BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, FindOptionsSelect, Repository } from 'typeorm';
import { User } from './entities/user.entity.js';
import { UserQueryDto } from './dto/user-query.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UpdateUserStatusDto } from './dto/update-user-status.dto.js';
import { ActivityLogsService } from '../activity-logs/activity-logs.service.js';
import { APP_ROLES } from '../common/decorators/roles.decorator.js';
import { paginate, skipTake } from '../common/dto/pagination-query.dto.js';

const USER_SELECT: FindOptionsSelect<User> = {
  id: true,
  full_name: true,
  email: true,
  phone: true,
  status: true,
  created_at: true,
  updated_at: true,
  role: { id: true, name: true },
};

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly dataSource: DataSource,
    private readonly activityLogsService: ActivityLogsService,
  ) {}

  async findAll(query: UserQueryDto) {
    const { role, status, page, limit } = query;
    const result = await this.userRepository.findAndCount({
      where: {
        ...(status && { status }),
        ...(role && { role: { name: role } }),
      },
      relations: { role: true },
      select: USER_SELECT,
      order: { id: 'ASC' },
      ...skipTake(query),
    });
    return paginate(result, page, limit);
  }

  async findOne(id: number, currentUserId: number, role: string) {
    if (role !== APP_ROLES.ADMIN && currentUserId !== id) {
      throw new ForbiddenException('You can only view your own account');
    }
    const user = await this.userRepository.findOne({
      where: { id },
      relations: { role: true },
      select: USER_SELECT,
    });
    if (!user) throw new NotFoundException(`User with id ${id} not found`);
    return user;
  }

  async update(id: number, dto: UpdateUserDto, currentUserId: number, role: string) {
    if (role !== APP_ROLES.ADMIN && currentUserId !== id) {
      throw new ForbiddenException('You can only update your own account');
    }
    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('Nothing to update');
    }
    const user = await this.userRepository.findOne({
      where: { id },
      select: { id: true, phone: true },
    });
    if (!user) throw new NotFoundException(`User with id ${id} not found`);

    if (dto.phone && dto.phone !== user.phone) {
      const taken = await this.userRepository.findOne({
        where: { phone: dto.phone },
        select: { id: true },
      });
      if (taken) throw new ConflictException('Phone already in use');
    }

    await this.userRepository.update(id, dto);
    return this.findOne(id, currentUserId, role);
  }

  async updateStatus(id: number, dto: UpdateUserStatusDto, adminId: number) {
    if (id === adminId) {
      throw new BadRequestException('You cannot change your own status');
    }
    return this.dataSource.transaction(async (manager) => {
      const user = await manager.findOne(User, {
        where: { id },
        select: { id: true, status: true },
      });
      if (!user) throw new NotFoundException(`User with id ${id} not found`);
      if (user.status === dto.status) {
        throw new ConflictException(`User is already ${dto.status}`);
      }
      await manager.update(User, { id }, { status: dto.status });
      await this.activityLogsService.log(
        {
          adminId,
          action: `User status changed: ${user.status} -> ${dto.status}`,
          entityType: 'user',
          entityId: id,
        },
        manager,
      );
      return { id, status: dto.status };
    });
  }

  async remove(id: number, adminId: number) {
    if (id === adminId) {
      throw new BadRequestException('You cannot delete your own account');
    }
    return this.dataSource.transaction(async (manager) => {
      const user = await manager.findOne(User, {
        where: { id },
        select: { id: true, email: true },
      });
      if (!user) throw new NotFoundException(`User with id ${id} not found`);


      await manager.delete(User, { id });
      await this.activityLogsService.log(
        { adminId, action: `User deleted: ${user.email}`, entityType: 'user', entityId: id },
        manager,
      );
      return { message: 'User deleted' };
    });
  }
}