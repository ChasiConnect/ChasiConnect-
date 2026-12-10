import {
  Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('audit_logs')
@Index(['entity', 'entity_id'])
export class AuditLog {
  @PrimaryGeneratedColumn()
  id: number;

  // No FK on purpose: audit rows must survive when a user is deleted.
  @Column({ type: 'int', nullable: true })
  user_id: number | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  user_role: string | null;

  @Column({ type: 'varchar', length: 10 })
  action: string; // CREATE | UPDATE | DELETE

  @Column({ type: 'varchar', length: 50 })
  entity: string;

  @Column({ type: 'int', nullable: true })
  entity_id: number | null;

  @Column({ type: 'jsonb', nullable: true })
  old_values: Record<string, unknown> | null;

  @Column({ type: 'jsonb', nullable: true })
  new_values: Record<string, unknown> | null;

  @Column({ type: 'varchar', length: 45, nullable: true })
  ip_address: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  request_id: string | null;

  @CreateDateColumn()
  created_at: Date;
  
}