import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityLogsService } from './activity-logs.service.js';
import { AdminActivityLog } from './entities/admin-activity-log.entity.js';
import { ActivityLogsController } from './activity-logs.controller.js';

@Module({
    imports: [TypeOrmModule.forFeature([AdminActivityLog])],
    controllers: [ActivityLogsController],
    providers: [ActivityLogsService],
    exports: [ActivityLogsService],
})
export class ActivityLogsModule { }
