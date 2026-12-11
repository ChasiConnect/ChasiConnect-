
import type { MigrationInterface, QueryRunner } from 'typeorm';
import bcrypt from 'bcrypt';

export class  SeedRolesAndAdmin1796965116146 implements MigrationInterface {
  name = ' SeedRolesAndAdmin1796965116146';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO "roles" ("name", "description") VALUES
        ('Admin', 'Platform administrator'),
        ('Farmer', 'Creates farming projects'),
        ('Investor', 'Invests in farming projects'),
        ('Landowner', 'Lists land for farming')
      ON CONFLICT ("name") DO NOTHING
    `);

    const email = process.env.SEED_ADMIN_EMAIL;
    const password = process.env.SEED_ADMIN_PASSWORD;
    if (!email || !password) {
      console.warn('SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD not set: admin user not created');
      return;
    }

    const hash = await bcrypt.hash(password, 10);
    await queryRunner.query(
      `INSERT INTO "users" ("role_id", "full_name", "email", "password", "phone", "status")
       SELECT r."id", $1, $2, $3, $4, 'active' FROM "roles" r WHERE r."name" = 'Admin'
       ON CONFLICT ("email") DO NOTHING`,
      [
        process.env.SEED_ADMIN_NAME ?? 'System Admin',
        email,
        hash,
        process.env.SEED_ADMIN_PHONE ?? '01000000000',
      ],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const email = process.env.SEED_ADMIN_EMAIL;
    if (email) {
      await queryRunner.query(`DELETE FROM "users" WHERE "email" = $1`, [email]);
    }
  }

}