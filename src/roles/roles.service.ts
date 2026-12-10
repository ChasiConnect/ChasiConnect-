import {
  BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from './entities/roles.entity.js';
import { User } from '../users/entities/user.entity.js';
import { CreateRoleDto } from './dto/create-role.dto.js';
import { UpdateRoleDto } from './dto/update-role.dto.js';
import { APP_ROLES } from '../common/decorators/roles.decorator.js';
import { PaginationQueryDto, paginate, skipTake } from '../common/dto/pagination-query.dto.js';


const CORE_ROLES: string[] = Object.values(APP_ROLES);



@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(Role) private readonly roleRepository: Repository<Role>,
  ) {}

  async create(dto: CreateRoleDto) {
    const exists = await this.roleRepository.findOneBy({ name: dto.name });
    if (exists) throw new ConflictException('Role name already exists');
    return this.roleRepository.save(this.roleRepository.create(dto));
  }

  async findAll(query: PaginationQueryDto) {
    const result = await this.roleRepository.findAndCount({
      order: { id: 'ASC' },
      ...skipTake(query),
    });
    return paginate(result, query.page, query.limit);
  }

  async findOne(id: number) {
    const role = await this.roleRepository.findOneBy({ id });
    if (!role) throw new NotFoundException(`Role with id ${id} not found`);
    return role;
  }

  async update(id: number, dto: UpdateRoleDto) {
    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('Nothing to update');
    }
    const role = await this.findOne(id);

    if (dto.name && dto.name !== role.name) {
      if (CORE_ROLES.includes(role.name)) {
        throw new ForbiddenException('System roles cannot be renamed');
      }
      const taken = await this.roleRepository.findOneBy({ name: dto.name });
      if (taken) throw new ConflictException('Role name already exists');
    }

    Object.assign(role, dto);
    return this.roleRepository.save(role);
  }

  async remove(id: number) {
    const role = await this.findOne(id);
    if (CORE_ROLES.includes(role.name)) {
      throw new ForbiddenException('System roles cannot be deleted');
    }
    const usersCount = await this.roleRepository.manager.count(User, {
      where: { role: { id } },
    });
    if (usersCount > 0) {
      throw new ConflictException(`Role is assigned to ${usersCount} user(s)`);
    }
    await this.roleRepository.delete(id);
    return { message: 'Role deleted' };
  }

}