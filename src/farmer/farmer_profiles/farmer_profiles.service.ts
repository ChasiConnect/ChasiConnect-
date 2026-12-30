import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateFarmerProfileDto } from './dto/create-farmer_profile.dto.js';
import { FarmerProfile } from './entities/farmer_profile.entity.js';
import { UpdateFarmerProfileDto } from './dto/update-farmer_profile.dto.js';
import { ActivityLogsService } from '../../activity-logs/activity-logs.service.js';
import { PaginationQueryDto, paginate } from '../../common/dto/pagination-query.dto.js';
import { DataSource } from 'typeorm';

@Injectable()
export class FarmerProfilesService {
  constructor(
    @InjectRepository(FarmerProfile)
    private readonly farmerProfileRepository: Repository<FarmerProfile>,
    private readonly activityLogs: ActivityLogsService,
    private readonly dataSource: DataSource,
  ) {}

  create(createDto: CreateFarmerProfileDto, userId: number) {
    const profile = this.farmerProfileRepository.create({
      ...createDto,
      user_id: userId,
    });

    return this.farmerProfileRepository.save(profile);
  }

  async findByUserId(userId: number) {
    const profile = await this.farmerProfileRepository.findOneBy({
      user_id: userId,
    });

    if (!profile) {
      throw new NotFoundException('Farmer profile not found');
    }

    return profile;
  }



  async updateProfile(dto: UpdateFarmerProfileDto, userId: number, id: number) {
    const profile=await this.farmerProfileRepository.findOne(
      {
        where: {
          user_id: userId, id,
        },
      }
    )
    if (!profile){
      throw new NotFoundException('Farmer profile not found');
    }else{}
    Object.assign(profile,dto);
    return this.farmerProfileRepository.save(profile);

  }

  async findAll(query: PaginationQueryDto) {
    const [data, total] = await this.farmerProfileRepository.findAndCount({
      relations: { user: true },
      order: { id: 'DESC' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });
    return paginate([data, total], query.page, query.limit);
  }
  async findOne(id: number) { const row = await this.farmerProfileRepository.findOne({ where: { id }, relations: { user: true } }); if (!row) throw new NotFoundException('Farmer profile not found'); return row; }
  async verify(id: number, status: 'verified' | 'rejected', adminId: number) {
    const profile = await this.findOne(id);
    if (!['verified', 'rejected'].includes(status)) throw new ConflictException('Status must be verified or rejected');
    return this.dataSource.transaction(async (manager) => {
      profile.verification_status = status;
      await manager.save(profile);
      await this.activityLogs.log({ adminId, action: `Farmer ${status}`, entityType: 'farmer_profile', entityId: id }, manager);
      return profile;
    });
  }



}
