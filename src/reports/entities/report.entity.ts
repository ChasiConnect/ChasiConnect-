
import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, type Relation,
} from 'typeorm';
import { User } from '../../users/entities/user.entity.js';
import { FarmingProjects } from '../../farmer/farming_projects/entities/farming_projects.entity.js';
import { OneToMany } from 'typeorm';



@Entity('reports')
export class Report {

    @PrimaryGeneratedColumn()
    id: number;

    @ManyToOne(() => User, (user) => user.submittedReports, { nullable: false, onDelete: 'RESTRICT' })
    @JoinColumn({ name: 'reporter_id' })
    reporter: Relation<User>;

    @ManyToOne(() => User, (user) => user.reportsAgainst, { nullable: true, onDelete: 'RESTRICT' })
    @JoinColumn({ name: 'reported_user_id' })
    reported_user: Relation<User> | null;

    @ManyToOne(() => FarmingProjects, (project) => project.reports, { nullable: true, onDelete: 'RESTRICT' })
    @JoinColumn({ name: 'project_id' })
    project: Relation<FarmingProjects> | null;

    @Column({ length: 150 })
    subject: string;

    @Column({ type: 'text' })
    description: string;

    @Column({ length: 30, default: 'pending' })
    status: string;

    @Column({ type: 'text', nullable: true })
    admin_note: string | null;

    @CreateDateColumn()
    created_at: Date;
}
