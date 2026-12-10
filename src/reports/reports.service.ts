import {
  BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsSelect, Repository } from 'typeorm';
import { Report } from './entities/report.entity.js';
import { CreateReportDto } from './dto/create-report.dto.js';
import { UpdateReportDto } from './dto/update-report.dto.js';
import { ReportQueryDto } from './dto/report-query.dto.js';
import { UpdateReportStatusDto } from './dto/update-report-status.dto.js';
import { User } from '../users/entities/user.entity.js';
import { APP_ROLES } from '../common/decorators/roles.decorator.js';
import { paginate, skipTake } from '../common/dto/pagination-query.dto.js';



const REPORT_SELECT: FindOptionsSelect<Report> = {
  id: true,
  subject: true,
  description: true,
  status: true,
  admin_note: true,
  created_at: true,
  reporter: { id: true, full_name: true },
  reported_user: { id: true, full_name: true },
  project: { id: true },
};



@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Report) private readonly reportRepository: Repository<Report>,
    @InjectRepository(User) private readonly userRepository: Repository<User>,
  ) {}





    async create(dto: CreateReportDto, reporterId: number) {
    const { reportedUserID, project_id, subject, description } = dto;

    const hasUser = reportedUserID !== undefined;
    const hasProject = project_id !== undefined;

    if (hasUser === hasProject) {
      throw new BadRequestException(
        'Report must be about either a user (reportedUserID) or a project (project_id), not both',
      );
    }

    if (hasUser) {
      if (reportedUserID === reporterId) {
        throw new BadRequestException('You cannot report yourself');
      }
      const exists = await this.userRepository.exists({
        where: { id: reportedUserID },
      });
      if (!exists) {
        throw new NotFoundException(`User with id ${reportedUserID} not found`);
      }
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


  

  async findAll(query: ReportQueryDto, userId: number, role: string) {
    const { status, page, limit } = query;
    const isAdmin = role === APP_ROLES.ADMIN;

    const result = await this.reportRepository.findAndCount({
      where: {
        ...(status && { status }),
        ...(!isAdmin && { reporter: { id: userId } }),
      },
      relations: { reporter: true, reported_user: true, project: true },
      select: REPORT_SELECT,
      order: { id: 'DESC' },
      ...skipTake(query),
    });
    return paginate(result, page, limit);
  }



  async findOne(id: number, userId: number, role: string) {
    const report = await this.reportRepository.findOne({
      where: { id },
      relations: { reporter: true, reported_user: true, project: true },
      select: REPORT_SELECT,
    });
    if (!report) throw new NotFoundException(`Report with id ${id} not found`);
    if (role !== APP_ROLES.ADMIN && report.reporter.id !== userId) {
      throw new ForbiddenException('You can only view your own reports');
    }
    return report;
  }



  async update(id: number, dto: UpdateReportDto, userId: number, role: string) {
    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('Nothing to update');
    }
    const report = await this.reportRepository.findOne({
      where: { id },
      relations: { reporter: true },
      select: { id: true, status: true, reporter: { id: true } },
    });
    if (!report) throw new NotFoundException(`Report with id ${id} not found`);
    if (report.reporter.id !== userId) {
      throw new ForbiddenException('You can only edit your own reports');
    }
    if (report.status !== 'pending') {
      throw new ConflictException('Only pending reports can be edited');
    }
    await this.reportRepository.update(id, dto);
    return this.findOne(id, userId, role);
  }



  async updateStatus(id: number, dto: UpdateReportStatusDto) {
    const report = await this.reportRepository.findOne({
      where: { id },
      select: { id: true, status: true },
    });
    if (!report) throw new NotFoundException(`Report with id ${id} not found`);
    if (report.status === 'resolved' || report.status === 'rejected') {
      throw new ConflictException(`Report is already ${report.status}`);
    }
    await this.reportRepository.update(id, {
      status: dto.status,
      ...(dto.admin_note !== undefined && { admin_note: dto.admin_note }),
    });
    return { id, status: dto.status };
  }


  
  async remove(id: number, userId: number, role: string) {
    const report = await this.reportRepository.findOne({
      where: { id },
      relations: { reporter: true },
      select: { id: true, status: true, reporter: { id: true } },
    });
    if (!report) throw new NotFoundException(`Report with id ${id} not found`);

    if (role !== APP_ROLES.ADMIN) {
      if (report.reporter.id !== userId) {
        throw new ForbiddenException('You can only delete your own reports');
      }
      if (report.status !== 'pending') {
        throw new ConflictException('Only pending reports can be deleted');
      }
    }
    await this.reportRepository.delete(id);
    return { message: 'Report deleted' };

  }
}