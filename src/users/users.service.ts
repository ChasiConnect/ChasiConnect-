import {
  BadRequestException, ConflictException, Injectable, NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { User } from './entities/user.entity.js';
import { UserQueryDto } from './dto/user-query.dto.js';
import { UpdateUserStatusDto } from './dto/update-user-status.dto.js';
import { ActivityLogsService } from '../activity-logs/activity-logs.service.js';
import { RegisterDto } from '../auth/dto/register.dto.js';
import * as bcrypt from 'bcrypt';



@Injectable()
export class UsersService {

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly dataSource: DataSource,
    private readonly activityLogsService: ActivityLogsService,
  ) { }



  async findAll({ page, limit, role, status }: UserQueryDto) {
    const [data, total] = await this.userRepository.findAndCount({
      where: {
        ...(status && { status }),
        ...(role && { role: { name: role } }),
      },
      relations: { role: true },
      select: {
        id: true,
        full_name: true,
        email: true,
        phone: true,
        status: true,
        created_at: true,
        updated_at: true,
        role: { id: true, name: true },
      },
      order: { id: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }



  async updateStatus(id: number, dto: UpdateUserStatusDto, adminId: number) {
    if(id === adminId) {
      throw new BadRequestException('You cannot change your own status');
    }

    return this.dataSource.transaction( async (manager) => {
      const user = await manager.findOne(User, {
        where: { id },
        select: { id: true, status: true },
      });

      if(!user) {
        throw new NotFoundException(`User with id ${id} not found`);
      }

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

  async findOne(id: number) {
    const user = await this.userRepository.findOne({ where: { id }, relations: { role: true } });
    if (!user) throw new NotFoundException('User not found');
    const { password: _password, ...safe } = user;
    return safe;
  }

  async create(dto: RegisterDto) {
    const role = await this.dataSource.getRepository('roles').findOneBy({ name: dto.role }) as any;
    if (!role) throw new NotFoundException('Role not found');
    const user = this.userRepository.create({ ...dto, password: await bcrypt.hash(dto.password, 10), role });
    return this.userRepository.save(user);
  }

  async update(id: number, dto: Partial<RegisterDto>, requesterId: number) {
    if (id !== requesterId) throw new BadRequestException('You can only update your own account');
    const user = await this.userRepository.findOneBy({ id });
    if (!user) throw new NotFoundException('User not found');
    if (dto.full_name !== undefined) user.full_name = dto.full_name;
    if (dto.phone !== undefined) user.phone = dto.phone;
    if (dto.password) user.password = await bcrypt.hash(dto.password, 10);
    return this.userRepository.save(user);
  }

  async remove(id: number) {
    const user = await this.userRepository.findOneBy({ id });
    if (!user) throw new NotFoundException('User not found');
    try { await this.userRepository.remove(user); }
    catch { throw new ConflictException('User has related records and cannot be deleted'); }
    return { message: 'User deleted successfully' };
  }

}
