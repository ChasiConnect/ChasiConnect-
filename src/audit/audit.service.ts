import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from './entities/audit-log.entity.js';
import { AuditQueryDto } from './dto/audit-query.dto.js';
import { paginate, skipTake } from '../common/dto/pagination-query.dto.js';

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private readonly auditRepository: Repository<AuditLog>,
  ) {}

  record(data: Partial<AuditLog>) {
    return this.auditRepository.save(this.auditRepository.create(data));
  }

  async findAll(query: AuditQueryDto) {
    const { action, entity, user_id, page, limit } = query;
    const result = await this.auditRepository.findAndCount({
      where: {
        ...(action && { action }),
        ...(entity && { entity }),
        ...(user_id !== undefined && { user_id }),
      },
      order: { id: 'DESC' },
      ...skipTake(query),
    });
    return paginate(result, page, limit);
  }
}