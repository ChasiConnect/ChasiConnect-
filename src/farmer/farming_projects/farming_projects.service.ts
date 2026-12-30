import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { FarmerProfile } from '../farmer_profiles/entities/farmer_profile.entity.js';
import { CreateFarmingProjectDto } from './dto/create-farmer_projects.dto.js';
import { UpdateFarmingProjectDto } from './dto/update-farmer_projects.dto.js';
import { FarmingProjects } from './entities/farming_projects.entity.js';
import { Land } from '../../landowner/lands/entities/land.entity.js';
import { ActivityLogsService } from '../../activity-logs/activity-logs.service.js';
import { Harvest } from '../harvests/entities/harvests.entity.js';
import { QueryFarmingProjectDto } from './dto/query-farming-project.dto.js';
import { paginate } from '../../common/dto/pagination-query.dto.js';

@Injectable()
export class FarmingProjectsService {
  constructor(
    @InjectRepository(FarmingProjects)
    private readonly projectsRepository: Repository<FarmingProjects>,
    @InjectRepository(FarmerProfile)
    private readonly profilesRepository: Repository<FarmerProfile>,
    private readonly dataSource: DataSource,
    private readonly activityLogsService: ActivityLogsService,
  ) {}

  async create(dto: CreateFarmingProjectDto, userId: number) {
    this.ensureDateRange(dto.start_date, dto.end_date);

    const farmerProfile = await this.profilesRepository.findOneBy({ user_id: userId });
    if (!farmerProfile) {
      throw new NotFoundException('Create a farmer profile before creating a project');
    }

    return this.dataSource.transaction(async (manager) => {
      const land = await manager.findOne(Land, {
        where: { id: dto.land_id }, lock: { mode: 'pessimistic_write' },
      });
      if (!land) throw new NotFoundException('Land not found');
      if (land.availability_status !== 'available') {
        throw new ConflictException('Selected land is no longer available');
      }
      land.availability_status = 'reserved';
      await manager.save(land);
      return manager.save(manager.create(FarmingProjects, {
        ...dto, status: 'pending', farmerProfile, land,
      }));
    });
  }

  async findMine(userId: number) {
    const farmerProfile = await this.profilesRepository.findOneBy({ user_id: userId });
    if (!farmerProfile) throw new NotFoundException('Farmer profile not found');

    return this.projectsRepository.find({
      where: { farmerProfile: { id: farmerProfile.id } },
      order: { created_at: 'DESC' },
    });
  }

  async findAll(query: QueryFarmingProjectDto, role?: string) {
    const queryBuilder = this.projectsRepository.createQueryBuilder('project');
    if (role === 'Investor') {
      if (query.status && !['approved', 'active'].includes(query.status)) {
        return paginate([[], 0], query.page, query.limit);
      }
      queryBuilder.andWhere('project.status IN (:...investableStatuses)', {
        investableStatuses: query.status ? [query.status] : ['approved', 'active'],
      });
    } else if (query.status) {
      queryBuilder.andWhere('project.status = :status', { status: query.status });
    }
    if (query.search?.trim()) {
      const term = `%${query.search.trim()}%`;
      queryBuilder.andWhere(
        '(project.title ILIKE :term OR project.crop_name ILIKE :term OR project.description ILIKE :term)',
        { term },
      );
    }
    const [data, total] = await queryBuilder
      .orderBy('project.created_at', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();
    return paginate([data, total], query.page, query.limit);
  }

  async harvestSummary(id: number) {
    if (!(await this.projectsRepository.existsBy({ id }))) throw new NotFoundException('Farming project not found');
    const rows = await this.dataSource.getRepository(Harvest).find({ where: { project: { id } } });
    return { project_id: id, total_quantity: rows.reduce((n, r) => n + Number(r.quantity), 0), total_sold_quantity: rows.reduce((n, r) => n + Number(r.sold_quantity), 0), total_value: rows.reduce((n, r) => n + Number(r.sold_quantity) * Number(r.selling_price_per_unit), 0), records: rows.length };
  }

  async findOne(id: number) {
    const project = await this.projectsRepository.findOne({ where: { id }, relations: { investments: true } });
    if (!project) throw new NotFoundException('Farming project not found');
    const fundedAmount = (project.investments ?? []).filter((item) => item.status !== 'cancelled').reduce((sum, item) => sum + Number(item.amount), 0);
    return { ...project, funded_amount: fundedAmount, funding_percentage: project.required_funding > 0 ? Math.min(100, fundedAmount / Number(project.required_funding) * 100) : 0 };
  }

  async update(id: number, dto: UpdateFarmingProjectDto, userId: number) {
    const project = await this.findOwnedProject(id, userId);
    if (project.status !== 'pending') {
      throw new ForbiddenException('Only pending projects can be edited');
    }

    const startDate = dto.start_date ?? project.start_date.toISOString().slice(0, 10);
    const endDate = dto.end_date ?? project.end_date.toISOString().slice(0, 10);
    this.ensureDateRange(startDate, endDate);

    Object.assign(project, dto);
    return this.projectsRepository.save(project);
  }

  async remove(id: number, userId: number) {
    const project = await this.findOwnedProject(id, userId);
    if (project.status !== 'pending') {
      throw new ForbiddenException('Only pending projects can be deleted');
    }

    await this.dataSource.transaction(async (manager) => {
      const investments = await manager.query('SELECT count(*)::int AS count FROM investments WHERE project_id = $1', [id]);
      const updates = await manager.query('SELECT count(*)::int AS count FROM project_updates WHERE project_id = $1', [id]);
      const harvests = await manager.query('SELECT count(*)::int AS count FROM harvests WHERE project_id = $1', [id]);
      const reports = await manager.query('SELECT count(*)::int AS count FROM reports WHERE project_id = $1', [id]);
      if ([investments, updates, harvests, reports].some((rows) => Number(rows[0].count) > 0)) {
        throw new ConflictException('Project has related records and cannot be deleted');
      }
      await manager.remove(project);
      if (project.land_id !== null) {
        await manager.update(Land, { id: project.land_id }, { availability_status: 'available' });
      }
    });
    return { message: 'Farming project deleted successfully' };
  }

  async review(id: number, adminId: number, decision: 'approved' | 'rejected') {
    return this.dataSource.transaction(async (manager) => {
      const project = await manager.findOne(FarmingProjects, {
        where: { id }, relations: { land: true }, lock: { mode: 'pessimistic_write' },
      });
      if (!project) throw new NotFoundException('Farming project not found');
      if (project.status !== 'pending') throw new ConflictException('Only pending projects can be reviewed');
      if (!project.land) throw new ConflictException('This legacy project has no linked land; select and link a land before approving it');
      project.status = decision;
      project.approved_by = adminId;
      if (decision === 'rejected') project.land.availability_status = 'available';
      await manager.save(project);
      if (decision === 'rejected') await manager.save(project.land);
      await this.activityLogsService.log({ adminId, action: `Project ${decision}`, entityType: 'project', entityId: id }, manager);
      return project;
    });
  }

  async assignLand(id: number, landId: number, adminId: number) {
    return this.dataSource.transaction(async (manager) => {
      const project = await manager.findOne(FarmingProjects, { where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!project) throw new NotFoundException('Farming project not found');
      if (project.status !== 'pending') throw new ConflictException('Land can only be assigned to a pending project');
      if (project.land_id !== null) throw new ConflictException('Project already has a land assigned');
      const land = await manager.findOne(Land, { where: { id: landId }, lock: { mode: 'pessimistic_write' } });
      if (!land) throw new NotFoundException('Land not found');
      if (land.availability_status !== 'available') throw new ConflictException('Selected land is not available');
      land.availability_status = 'reserved';
      project.land = land;
      project.land_id = land.id;
      await manager.save(land);
      await manager.save(project);
      await this.activityLogsService.log({ adminId, action: 'Land assigned to legacy project', entityType: 'project', entityId: id }, manager);
      return project;
    });
  }

  private async findOwnedProject(id: number, userId: number) {
    const project = await this.projectsRepository.findOne({
      where: { id },
      relations: { farmerProfile: true },
    });
    if (!project) throw new NotFoundException('Farming project not found');
    if (project.farmerProfile.user_id !== userId) {
      throw new ForbiddenException('You do not own this farming project');
    }
    return project;
  }

  private ensureDateRange(startDate: string, endDate: string) {
    if (new Date(startDate).getTime() > new Date(endDate).getTime()) {
      throw new BadRequestException('start_date must be before or equal to end_date');
    }
  }
}
