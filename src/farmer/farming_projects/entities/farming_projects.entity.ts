import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn, type Relation } from "typeorm";
import {FarmerProfile} from "../../farmer_profiles/entities/farmer_profile.entity.js";
import { Harvest } from "../../harvests/entities/harvests.entity.js";
import { ProjectUpdates } from "../../project_updates/entities/project_update.entity.js";
import { Land } from '../../../landowner/lands/entities/land.entity.js';
import { User } from '../../../users/entities/user.entity.js';
import { Investment } from '../../../investments/entities/investment.entity.js';
import { Report } from '../../../reports/entities/report.entity.js';

@Entity('farming_projects')
export class FarmingProjects{
    @PrimaryGeneratedColumn()
    id:number;
    @Column({
        nullable: true,
        type:'varchar',
        length: 150
    })
    title:string;
    @Column({
        type:'varchar',
        length: 100
    })
    crop_name:string;
    @Column({
        type:'varchar',
        length: 100
    })
    description:string;
    @Column({
        type:'decimal',
        precision: 12,
        scale: 2
    })
    required_funding:number;
    @Column({
        type:'date'
    })
    start_date:Date;
    @Column({
        type:'date'
        
    })
    end_date:Date;

    @Column({ type: 'varchar',
         length: 20,
          default: 'open' })
  status: string;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

 @OneToMany(
  () => Harvest,
  (harvest) => harvest.project,
)
harvests: Relation<Harvest[]>;



@OneToMany(
  () => ProjectUpdates,
  (projectUpdate) => projectUpdate.project,
)
projectUpdates: Relation<ProjectUpdates[]>;

  @OneToMany(() => Investment, (investment) => investment.project)
  investments: Relation<Investment[]>;

  @OneToMany(() => Report, (report) => report.project)
  reports: Relation<Report[]>;

  @Column({ name: 'land_id', type: 'int', nullable: true })
  land_id: number | null;

  @ManyToOne(() => Land, (land) => land.farmingProjects, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'land_id' })
  land: Relation<Land> | null;

  @Column({ name: 'approved_by', type: 'int', nullable: true })
  approved_by: number | null;

  @ManyToOne(() => User, (user) => user.approvedProjects, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'approved_by' })
  approvedBy: Relation<User> | null;

  @ManyToOne(()=>FarmerProfile
,(farmerProfile)=>farmerProfile.farmingProjects,{nullable:false,onDelete:'RESTRICT'})
@JoinColumn({name:'farmer_id',referencedColumnName:'id'}  )
farmerProfile: Relation<FarmerProfile>;

  


}
