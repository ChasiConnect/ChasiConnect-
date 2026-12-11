import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1796964771550 implements MigrationInterface {
    name = 'InitialSchema1796964771550'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "roles" ("id" SERIAL NOT NULL, "name" character varying(50) NOT NULL, "description" text, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_648e3f5447f725579d7d4ffdfb7" UNIQUE ("name"), CONSTRAINT "PK_c1433d71a4838793a49dcad46ab" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "users" ("id" SERIAL NOT NULL, "full_name" character varying(100) NOT NULL, "email" character varying(150) NOT NULL, "password" character varying(255) NOT NULL, "phone" character varying(20) NOT NULL, "status" character varying(20) NOT NULL DEFAULT 'active', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "role_id" integer NOT NULL, CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "UQ_a000cca60bcf04454e727699490" UNIQUE ("phone"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "activity_log" ("id" SERIAL NOT NULL, "action" character varying(100) NOT NULL, "entity_type" character varying(50) NOT NULL, "entity_id" integer NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "admin_id" integer NOT NULL, CONSTRAINT "PK_067d761e2956b77b14e534fd6f1" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "audit_logs" ("id" SERIAL NOT NULL, "user_id" integer, "user_role" character varying(30), "action" character varying(10) NOT NULL, "entity" character varying(50) NOT NULL, "entity_id" integer, "old_values" jsonb, "new_values" jsonb, "ip_address" character varying(45), "request_id" character varying(64), "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_1bb179d048bbc581caa3b013439" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_82edbc5f8a1821ff01b8b9c865" ON "audit_logs"  ("entity", "entity_id") `);
        await queryRunner.query(`CREATE TABLE "investor_profiles" ("id" SERIAL NOT NULL, "user_id" integer NOT NULL, "address" text NOT NULL, "occupation" character varying(100), "investment_interest" character varying(150), "bio" text, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_5fa0a2653945c4b236f9785198d" UNIQUE ("user_id"), CONSTRAINT "REL_5fa0a2653945c4b236f9785198" UNIQUE ("user_id"), CONSTRAINT "PK_154d889a096b3948f856b4ca53f" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "farmer_profiles" ("id" SERIAL NOT NULL, "user_id" integer NOT NULL, "experience_years" integer NOT NULL, "specialization" character varying(100) NOT NULL, "bio" text, "address" text NOT NULL, "verification_status" character varying(100) NOT NULL DEFAULT 'unverified', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_77f5f5145225ffcaa3583fb0ee1" UNIQUE ("user_id"), CONSTRAINT "PK_4718a4781e7bd8b1f701b9a3cc1" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "harvests" ("id" SERIAL NOT NULL, "quantity" numeric(12,2) NOT NULL, "unit" character varying(30) NOT NULL, "sold_quantity" numeric(12,2) NOT NULL, "selling_price_per_unit" numeric(12,2) NOT NULL, "harvest_date" date NOT NULL, "description" text, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "project_id" integer NOT NULL, CONSTRAINT "PK_fb748ae28bc0000875b1949a0a6" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "project_updates" ("id" SERIAL NOT NULL, "progress_percentage" numeric(5,2) NOT NULL, "milestone" character varying(150) NOT NULL, "description" text NOT NULL, "expense_amount" numeric(12,2) NOT NULL, "update_date" TIMESTAMP NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "project_id" integer NOT NULL, CONSTRAINT "PK_2093d4d18851bc0f6ec8b1197e7" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "farming_projects" ("id" SERIAL NOT NULL, "title" character varying(150), "crop_name" character varying(100) NOT NULL, "description" character varying(100) NOT NULL, "required_funding" numeric(12,2) NOT NULL, "start_date" date NOT NULL, "end_date" date NOT NULL, "status" character varying(20) NOT NULL DEFAULT 'open', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "farmer_id" integer NOT NULL, CONSTRAINT "PK_b238a3716f710d1cbac534fb7b7" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "investment_transactions" ("id" SERIAL NOT NULL, "investment_id" integer NOT NULL, "transaction_reference" character varying(100) NOT NULL, "amount" numeric(12,2) NOT NULL, "payment_method" character varying(50) NOT NULL, "payment_status" character varying(30) NOT NULL, "transaction_date" TIMESTAMP NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_119fcde0e32b8322859de5ffef3" UNIQUE ("transaction_reference"), CONSTRAINT "PK_4f1f10cd2594cd595d676d7e136" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "investments" ("id" SERIAL NOT NULL, "investor_id" integer NOT NULL, "project_id" integer NOT NULL, "amount" numeric(12,2) NOT NULL, "status" character varying(30) NOT NULL, "invested_at" TIMESTAMP NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_a1263853f1a4fb8b849c1c9aff4" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "investment_returns" ("id" SERIAL NOT NULL, "investment_id" integer NOT NULL, "return_amount" numeric(12,2) NOT NULL, "return_type" character varying(30) NOT NULL, "status" character varying(30) NOT NULL, "paid_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_f2422ec3727ccb5903dde86c782" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "reports" ("id" SERIAL NOT NULL, "subject" character varying(150) NOT NULL, "description" text NOT NULL, "status" character varying(30) NOT NULL DEFAULT 'pending', "admin_note" text, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "reporter_id" integer NOT NULL, "reported_user_id" integer, "project_id" integer, CONSTRAINT "PK_d9013193989303580053c0b5ef6" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "landowner_profiles" ("id" SERIAL NOT NULL, "user_id" integer NOT NULL, "address" text NOT NULL, "occupation" character varying(100), "bio" text, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_7ce2f0331898c2c0b336939eae4" UNIQUE ("user_id"), CONSTRAINT "REL_7ce2f0331898c2c0b336939eae" UNIQUE ("user_id"), CONSTRAINT "PK_001a8963d281a9d2de6b9342054" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "land_images" ("id" SERIAL NOT NULL, "land_id" integer NOT NULL, "image_url" character varying(255) NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_5cda0cd2655dc5da86c5b597bd0" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "lands" ("id" SERIAL NOT NULL, "landowner_id" integer NOT NULL, "land_name" character varying(150) NOT NULL, "location" character varying(200) NOT NULL, "land_size" numeric(10,2) NOT NULL, "size_unit" character varying(20) NOT NULL, "soil_type" character varying(100) NOT NULL, "rental_price" numeric(10,2) NOT NULL, "description" text, "availability_status" character varying(30) NOT NULL DEFAULT 'available', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_29044b2cdb131e1fe1a4976ba62" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "hiring_requests" ("id" SERIAL NOT NULL, "farmer_id" integer NOT NULL, "land_id" integer NOT NULL, "job_title" character varying(150) NOT NULL, "description" text NOT NULL, "proposed_salary" numeric(12,2) NOT NULL, "status" character varying(20) NOT NULL DEFAULT 'pending', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_3b8c333952627d2725bb85feba1" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "users" ADD CONSTRAINT "FK_a2cecd1a3531c0b041e29ba46e1" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "activity_log" ADD CONSTRAINT "FK_c366f199832adc3ea0b63ac3311" FOREIGN KEY ("admin_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "investor_profiles" ADD CONSTRAINT "FK_5fa0a2653945c4b236f9785198d" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "harvests" ADD CONSTRAINT "FK_7381cd29b2491a3c77cf4a3fa04" FOREIGN KEY ("project_id") REFERENCES "farming_projects"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "project_updates" ADD CONSTRAINT "FK_80cfd62a1d7c871fa100645f427" FOREIGN KEY ("project_id") REFERENCES "farming_projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "farming_projects" ADD CONSTRAINT "FK_8816e51fc35172dd1adf8690634" FOREIGN KEY ("farmer_id") REFERENCES "farmer_profiles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "investment_transactions" ADD CONSTRAINT "FK_cd0f9b7c4f2f7bf061132a1a0b5" FOREIGN KEY ("investment_id") REFERENCES "investments"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "investments" ADD CONSTRAINT "FK_02d307ca195a2c6e98012389076" FOREIGN KEY ("investor_id") REFERENCES "investor_profiles"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "investments" ADD CONSTRAINT "FK_91e144522806498f9c16493fe5d" FOREIGN KEY ("project_id") REFERENCES "farming_projects"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "investment_returns" ADD CONSTRAINT "FK_bec5bfc778c2f121dfc185bba49" FOREIGN KEY ("investment_id") REFERENCES "investments"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "reports" ADD CONSTRAINT "FK_9459b9bf907a3807ef7143d2ead" FOREIGN KEY ("reporter_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "reports" ADD CONSTRAINT "FK_a9197bd0a7e06bb92648d9efed2" FOREIGN KEY ("reported_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "reports" ADD CONSTRAINT "FK_bbe3b065e71d60f9d51ad236225" FOREIGN KEY ("project_id") REFERENCES "farming_projects"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "landowner_profiles" ADD CONSTRAINT "FK_7ce2f0331898c2c0b336939eae4" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "land_images" ADD CONSTRAINT "FK_e478a6c6a115d02bd8f9c528816" FOREIGN KEY ("land_id") REFERENCES "lands"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "lands" ADD CONSTRAINT "FK_cfb151107e1b5906fe21787252d" FOREIGN KEY ("landowner_id") REFERENCES "landowner_profiles"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "hiring_requests" ADD CONSTRAINT "FK_3f5fbc74870fbe9787b9af1a086" FOREIGN KEY ("farmer_id") REFERENCES "farmer_profiles"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "hiring_requests" ADD CONSTRAINT "FK_7561965cb46f9d09cf8daea48a3" FOREIGN KEY ("land_id") REFERENCES "lands"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "hiring_requests" DROP CONSTRAINT "FK_7561965cb46f9d09cf8daea48a3"`);
        await queryRunner.query(`ALTER TABLE "hiring_requests" DROP CONSTRAINT "FK_3f5fbc74870fbe9787b9af1a086"`);
        await queryRunner.query(`ALTER TABLE "lands" DROP CONSTRAINT "FK_cfb151107e1b5906fe21787252d"`);
        await queryRunner.query(`ALTER TABLE "land_images" DROP CONSTRAINT "FK_e478a6c6a115d02bd8f9c528816"`);
        await queryRunner.query(`ALTER TABLE "landowner_profiles" DROP CONSTRAINT "FK_7ce2f0331898c2c0b336939eae4"`);
        await queryRunner.query(`ALTER TABLE "reports" DROP CONSTRAINT "FK_bbe3b065e71d60f9d51ad236225"`);
        await queryRunner.query(`ALTER TABLE "reports" DROP CONSTRAINT "FK_a9197bd0a7e06bb92648d9efed2"`);
        await queryRunner.query(`ALTER TABLE "reports" DROP CONSTRAINT "FK_9459b9bf907a3807ef7143d2ead"`);
        await queryRunner.query(`ALTER TABLE "investment_returns" DROP CONSTRAINT "FK_bec5bfc778c2f121dfc185bba49"`);
        await queryRunner.query(`ALTER TABLE "investments" DROP CONSTRAINT "FK_91e144522806498f9c16493fe5d"`);
        await queryRunner.query(`ALTER TABLE "investments" DROP CONSTRAINT "FK_02d307ca195a2c6e98012389076"`);
        await queryRunner.query(`ALTER TABLE "investment_transactions" DROP CONSTRAINT "FK_cd0f9b7c4f2f7bf061132a1a0b5"`);
        await queryRunner.query(`ALTER TABLE "farming_projects" DROP CONSTRAINT "FK_8816e51fc35172dd1adf8690634"`);
        await queryRunner.query(`ALTER TABLE "project_updates" DROP CONSTRAINT "FK_80cfd62a1d7c871fa100645f427"`);
        await queryRunner.query(`ALTER TABLE "harvests" DROP CONSTRAINT "FK_7381cd29b2491a3c77cf4a3fa04"`);
        await queryRunner.query(`ALTER TABLE "investor_profiles" DROP CONSTRAINT "FK_5fa0a2653945c4b236f9785198d"`);
        await queryRunner.query(`ALTER TABLE "activity_log" DROP CONSTRAINT "FK_c366f199832adc3ea0b63ac3311"`);
        await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "FK_a2cecd1a3531c0b041e29ba46e1"`);
        await queryRunner.query(`DROP TABLE "hiring_requests"`);
        await queryRunner.query(`DROP TABLE "lands"`);
        await queryRunner.query(`DROP TABLE "land_images"`);
        await queryRunner.query(`DROP TABLE "landowner_profiles"`);
        await queryRunner.query(`DROP TABLE "reports"`);
        await queryRunner.query(`DROP TABLE "investment_returns"`);
        await queryRunner.query(`DROP TABLE "investments"`);
        await queryRunner.query(`DROP TABLE "investment_transactions"`);
        await queryRunner.query(`DROP TABLE "farming_projects"`);
        await queryRunner.query(`DROP TABLE "project_updates"`);
        await queryRunner.query(`DROP TABLE "harvests"`);
        await queryRunner.query(`DROP TABLE "farmer_profiles"`);
        await queryRunner.query(`DROP TABLE "investor_profiles"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_82edbc5f8a1821ff01b8b9c865"`);
        await queryRunner.query(`DROP TABLE "audit_logs"`);
        await queryRunner.query(`DROP TABLE "activity_log"`);
        await queryRunner.query(`DROP TABLE "users"`);
        await queryRunner.query(`DROP TABLE "roles"`);
    }

}
