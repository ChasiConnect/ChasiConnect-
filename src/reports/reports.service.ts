import { BadRequestException, Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Report } from './entities/report.entity.js';
import { CreateReportDto } from './dto/create-report.dto.js';
import { ReportQueryDto } from './dto/report-query.dto.js';
import { User } from '../users/entities/user.entity.js';
import { APP_ROLES } from '../common/decorators/roles.decorator.js';
import {UpdateReportStatusDto } from './dto/update-report-status.dto.js'
import { FarmingProjects } from '../farmer/farming_projects/entities/farming_projects.entity.js';




@Injectable()
export class ReportsService {

  constructor(
    @InjectRepository(Report)  private readonly reportRepository: Repository<Report>,
    @InjectRepository(User)    private readonly userRepository: Repository<User>,
    @InjectRepository(FarmingProjects) private readonly projectsRepository: Repository<FarmingProjects>,
  ) {}


  async create(dto: CreateReportDto, reporterId: number) {
    const { reportedUserID , project_id, subject, description } = dto;

    let hasUser = false;
    let hasProject = false;
    if (reportedUserID !== undefined) hasUser = true;
    if (project_id !== undefined) hasProject = true;

    if(hasUser === hasProject) {
      throw new BadRequestException('Report must be about either a user (reportedUserID) or a project (project_id), not both', );
    }

    if(hasUser) {
      if (reportedUserID === reporterId) {
        throw new BadRequestException('You cannot report yourself');
      }

      const exists = await this.userRepository.exists({
        where: { id: reportedUserID },
      });

      if (!exists) {
        throw new NotFoundException( `User with id ${reportedUserID} not found`, );
      }
    }
    if (hasProject && !(await this.projectsRepository.existsBy({ id: project_id! }))) {
      throw new NotFoundException(`Project with id ${project_id} not found`);
    }

    const reportData = this.reportRepository.create({
      reporter: { id: reporterId },
      ...(hasUser && { reported_user: { id: reportedUserID } }),
      ...(hasProject && { project: { id: project_id } }),
      subject,
      description,
      status: 'pending',
    });
    const report = await this.reportRepository.save(reportData);

    return {
      id: report.id,
      reportedUserID: reportedUserID ?? null,
      project_id: project_id ?? null,
      subject: report.subject,
      description: report.description,
      status: report.status,
      created_at: report.created_at,
    };
  }

  async findOne(id: number, userId: number, role: string) {
    const report = await this.reportRepository.findOne({ where: { id }, relations: { reporter: true, reported_user: true, project: true } });
    if (!report) throw new NotFoundException('Report not found');
    if (role !== APP_ROLES.ADMIN && report.reporter.id !== userId) throw new NotFoundException('Report not found');
    return report;
  }

  async remove(id: number) {
    const report = await this.reportRepository.findOneBy({ id });
    if (!report) throw new NotFoundException('Report not found');
    await this.reportRepository.remove(report);
    return { message: 'Report deleted successfully' };
  }


  async findAll({ page, limit, status }: ReportQueryDto, userId: number, role: string) {
    const isAdmin = role === APP_ROLES.ADMIN;

    const [data, total] = await this.reportRepository.findAndCount({
      where: {
        ...(status && { status }),
        ...(!isAdmin && { reporter: { id: userId } }),
      },
      relations: { reporter: true, reported_user: true, project: true },
      select: {
        id: true,
        subject: true,
        description: true,
        status: true,
        admin_note: true,
        created_at: true,
        reporter: { id: true, full_name: true },
        reported_user: { id: true, full_name: true },
        project: { id: true },
      },
      order: { id: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  
  async updateStatus(id: number, dto: UpdateReportStatusDto) {
    const report = await this.reportRepository.findOne({ where: { id },  select: { id: true, status: true } });

    if (!report) {
      throw new NotFoundException(`Report with id ${id} not found`);
    }

    if (report.status === 'resolved' || report.status === 'rejected') {
      throw new ConflictException(`Report is already ${report.status}`);
    }

    await this.reportRepository.update(id, {
      status: dto.status,
      ...(dto.admin_note !== undefined && { admin_note: dto.admin_note }),
    });

    return { id, status: dto.status };
  }

}
