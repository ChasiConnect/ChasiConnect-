import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, OneToMany, OneToOne,
  UpdateDateColumn
} from 'typeorm';
import { Exclude } from 'class-transformer';
import { Role } from '../../roles/entities/roles.entity.js';
import { FarmerProfile } from '../../farmer/farmer_profiles/entities/farmer_profile.entity.js';
import { InvestorProfile } from '../../investor-profiles/entities/investor-profile.entity.js';
import { LandownerProfile } from '../../landowner/landowner-profiles/entities/landowner-profile.entity.js';
import { Report } from '../../reports/entities/report.entity.js';
import { AdminActivityLog } from '../../activity-logs/entities/admin-activity-log.entity.js';
import { FarmingProjects } from '../../farmer/farming_projects/entities/farming_projects.entity.js';
import type { Relation } from 'typeorm';


@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Role, (role) => role.users, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'role_id' })
  role: Relation<Role>;

  @OneToOne(() => FarmerProfile, (profile) => profile.user)
  farmerProfile: Relation<FarmerProfile>;

  @OneToOne(() => InvestorProfile, (profile) => profile.user)
  investorProfile: Relation<InvestorProfile>;

  @OneToOne(() => LandownerProfile, (profile) => profile.user)
  landownerProfile: Relation<LandownerProfile>;

  @OneToMany(() => Report, (report) => report.reporter)
  submittedReports: Report[];

  @OneToMany(() => Report, (report) => report.reported_user)
  reportsAgainst: Report[];

  @OneToMany(() => AdminActivityLog, (log) => log.admin)
  activityLogs: AdminActivityLog[];

  @OneToMany(() => FarmingProjects, (project) => project.approvedBy)
  approvedProjects: FarmingProjects[];

  @Column({ length: 100 })
  full_name: string;

  @Column({ unique: true, length: 150 })
  email: string;

  @Exclude()
  @Column({ length: 255 })
  password: string;

  @Column({ unique: true, length: 20 })
  phone: string;

  @Column({ length: 20, default: 'active' })
  status: string;

  @Column({ type: 'boolean', default: true })
  email_verified: boolean;

  @Column({ type: 'varchar', length: 64, nullable: true, select: false })
  email_verification_token_hash: string | null;

  @Column({ type: 'timestamp', nullable: true, select: false })
  email_verification_expires_at: Date | null;

  @Column({ type: 'varchar', length: 64, nullable: true, select: false })
  reset_password_token_hash: string | null;

  @Column({ type: 'timestamp', nullable: true, select: false })
  reset_password_expires_at: Date | null;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
