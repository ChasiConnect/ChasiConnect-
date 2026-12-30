import type { MigrationInterface, QueryRunner } from 'typeorm';
import { TableForeignKey } from 'typeorm';

export class AlignSchemaWithEntities1798700000000 implements MigrationInterface {
  name = 'AlignSchemaWithEntities1798700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasColumn('users', 'email_verified'))) {
      await queryRunner.query(
        `ALTER TABLE "users" ADD "email_verified" boolean NOT NULL DEFAULT true`,
      );
    }
    if (!(await queryRunner.hasColumn('users', 'email_verification_token_hash'))) {
      await queryRunner.query(
        `ALTER TABLE "users" ADD "email_verification_token_hash" character varying(64)`,
      );
    }
    if (!(await queryRunner.hasColumn('users', 'email_verification_expires_at'))) {
      await queryRunner.query(
        `ALTER TABLE "users" ADD "email_verification_expires_at" TIMESTAMP`,
      );
    }
    if (!(await queryRunner.hasColumn('users', 'reset_password_token_hash'))) {
      await queryRunner.query(
        `ALTER TABLE "users" ADD "reset_password_token_hash" character varying(64)`,
      );
    }
    if (!(await queryRunner.hasColumn('users', 'reset_password_expires_at'))) {
      await queryRunner.query(
        `ALTER TABLE "users" ADD "reset_password_expires_at" TIMESTAMP`,
      );
    }
    if (!(await queryRunner.hasColumn('farming_projects', 'land_id'))) {
      await queryRunner.query(
        `ALTER TABLE "farming_projects" ADD "land_id" integer`,
      );
    }
    if (!(await queryRunner.hasColumn('farming_projects', 'approved_by'))) {
      await queryRunner.query(
        `ALTER TABLE "farming_projects" ADD "approved_by" integer`,
      );
    }

    await this.ensureForeignKey(queryRunner, 'farming_projects', 'land_id', 'lands');
    await this.ensureForeignKey(queryRunner, 'farming_projects', 'approved_by', 'users');

    const projects = await queryRunner.getTable('farming_projects');
    const farmerForeignKey = projects?.foreignKeys.find(
      (foreignKey) => foreignKey.columnNames.includes('farmer_id'),
    );
    if (farmerForeignKey && farmerForeignKey.onDelete?.toUpperCase() !== 'RESTRICT') {
      await queryRunner.dropForeignKey('farming_projects', farmerForeignKey);
    }
    const refreshedProjects = await queryRunner.getTable('farming_projects');
    if (!refreshedProjects?.foreignKeys.some(
      (foreignKey) => foreignKey.columnNames.includes('farmer_id') &&
        foreignKey.referencedTableName === 'farmer_profiles' &&
        foreignKey.onDelete?.toUpperCase() === 'RESTRICT',
    )) {
      await queryRunner.createForeignKey(
        'farming_projects',
        new TableForeignKey({
          name: 'FK_farming_projects_farmer_profile_restrict',
          columnNames: ['farmer_id'],
          referencedTableName: 'farmer_profiles',
          referencedColumnNames: ['id'],
          onDelete: 'RESTRICT',
        }),
      );
    }
  }

  public async down(): Promise<void> {
    throw new Error(
      'This schema alignment migration is forward-only. Create a new migration to reverse it safely.',
    );
  }

  private async ensureForeignKey(
    queryRunner: QueryRunner,
    tableName: string,
    columnName: string,
    referencedTableName: string,
  ): Promise<void> {
    const table = await queryRunner.getTable(tableName);
    const existing = table?.foreignKeys.find(
      (foreignKey) => foreignKey.columnNames.includes(columnName) &&
        foreignKey.referencedTableName === referencedTableName,
    );
    if (existing?.onDelete?.toUpperCase() === 'RESTRICT') return;
    if (existing) await queryRunner.dropForeignKey(tableName, existing);

    await queryRunner.createForeignKey(
      tableName,
      new TableForeignKey({
        name: `FK_${tableName}_${columnName}_${referencedTableName}`,
        columnNames: [columnName],
        referencedTableName,
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
      }),
    );
  }

}
