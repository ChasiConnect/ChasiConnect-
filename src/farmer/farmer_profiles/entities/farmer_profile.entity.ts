import {
    Column,
    CreateDateColumn,
    Entity,
    OneToMany,
    OneToOne,
    JoinColumn,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
    type Relation,
} from 'typeorm';
import { FarmingProjects } from '../../farming_projects/entities/farming_projects.entity.js';
import { User } from '../../../users/entities/user.entity.js';
import { HiringRequest } from '../../../landowner/hiring-requests/entities/hiring-request.entity.js';

@Entity('farmer_profiles')
export class FarmerProfile{
    [x: string]: any;
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ unique: true })
    user_id: number;

    @OneToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
    @JoinColumn({ name: 'user_id' })
    user: Relation<User>;

    @Column()
    experience_years: number;
    @Column({
        type:'varchar',
        length: 100
    })
    specialization: string;
    @Column({
        type: 'text',
        nullable: true
    })
    bio: string;
    @Column({
        type: 'text'
    })
    address: string;
    @Column({
        type: 'varchar',
        length: 100,
        default: 'pending'
    })   
    verification_status: string;
    @CreateDateColumn()
    created_at: Date;
    @UpdateDateColumn()
    updated_at: Date;

    @OneToMany(()=>FarmingProjects,(farmingProjects)=>farmingProjects.farmerProfile,{eager: true})
    farmingProjects: FarmingProjects[];

    @OneToMany(() => HiringRequest, (request) => request.farmerProfile)
    hiringRequests: HiringRequest[];
}
