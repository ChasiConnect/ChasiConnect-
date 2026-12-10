import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { AdminActivityLog } from './entities/admin-activity-log.entity.js';
import { PaginationQueryDto, paginate, skipTake } from '../common/dto/pagination-query.dto.js';

export type LogInput = {
  adminId: number;
  action: string;
  entityType: string;
  entityId: number;
};

@Injectable()
export class ActivityLogsService {
  constructor(
    @InjectRepository(AdminActivityLog)
    private readonly logRepository: Repository<AdminActivityLog>,
  ) {}

  log(input: LogInput, manager?: EntityManager) {
    const repo = manager
      ? manager.getRepository(AdminActivityLog)
      : this.logRepository;

    const entry = repo.create({
      admin: { id: input.adminId },
      action: input.action,
      entity_type: input.entityType,
      entity_id: input.entityId,
    });

    return repo.save(entry);
  }

  async findAll(query: PaginationQueryDto) {
    const result = await this.logRepository.findAndCount({
      relations: { admin: true },
      select: {
        id: true,
        action: true,
        entity_type: true,
        entity_id: true,
        created_at: true,
        admin: { id: true, full_name: true },
      },
      order: { id: 'DESC' },
      ...skipTake(query),
    });
    return paginate(result, query.page, query.limit);
  }
}