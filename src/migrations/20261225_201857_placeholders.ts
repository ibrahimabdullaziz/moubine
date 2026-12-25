import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "availability_rules" ADD COLUMN "is_placeholder" boolean DEFAULT false;
  ALTER TABLE "courses" ADD COLUMN "is_placeholder" boolean DEFAULT false;
  ALTER TABLE "_courses_v" ADD COLUMN "version_is_placeholder" boolean DEFAULT false;
  ALTER TABLE "subjects" ADD COLUMN "is_placeholder" boolean DEFAULT false;
  ALTER TABLE "teachers" ADD COLUMN "is_placeholder" boolean DEFAULT false;
  ALTER TABLE "posts" ADD COLUMN "is_placeholder" boolean DEFAULT false;
  ALTER TABLE "_posts_v" ADD COLUMN "version_is_placeholder" boolean DEFAULT false;
  ALTER TABLE "faqs" ADD COLUMN "is_placeholder" boolean DEFAULT false;
  ALTER TABLE "packages" ADD COLUMN "is_placeholder" boolean DEFAULT false;
  CREATE INDEX "availability_rules_is_placeholder_idx" ON "availability_rules" USING btree ("is_placeholder");
  CREATE INDEX "courses_is_placeholder_idx" ON "courses" USING btree ("is_placeholder");
  CREATE INDEX "_courses_v_version_version_is_placeholder_idx" ON "_courses_v" USING btree ("version_is_placeholder");
  CREATE INDEX "subjects_is_placeholder_idx" ON "subjects" USING btree ("is_placeholder");
  CREATE INDEX "teachers_is_placeholder_idx" ON "teachers" USING btree ("is_placeholder");
  CREATE INDEX "posts_is_placeholder_idx" ON "posts" USING btree ("is_placeholder");
  CREATE INDEX "_posts_v_version_version_is_placeholder_idx" ON "_posts_v" USING btree ("version_is_placeholder");
  CREATE INDEX "faqs_is_placeholder_idx" ON "faqs" USING btree ("is_placeholder");
  CREATE INDEX "packages_is_placeholder_idx" ON "packages" USING btree ("is_placeholder");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "availability_rules_is_placeholder_idx";
  DROP INDEX "courses_is_placeholder_idx";
  DROP INDEX "_courses_v_version_version_is_placeholder_idx";
  DROP INDEX "subjects_is_placeholder_idx";
  DROP INDEX "teachers_is_placeholder_idx";
  DROP INDEX "posts_is_placeholder_idx";
  DROP INDEX "_posts_v_version_version_is_placeholder_idx";
  DROP INDEX "faqs_is_placeholder_idx";
  DROP INDEX "packages_is_placeholder_idx";
  ALTER TABLE "availability_rules" DROP COLUMN "is_placeholder";
  ALTER TABLE "courses" DROP COLUMN "is_placeholder";
  ALTER TABLE "_courses_v" DROP COLUMN "version_is_placeholder";
  ALTER TABLE "subjects" DROP COLUMN "is_placeholder";
  ALTER TABLE "teachers" DROP COLUMN "is_placeholder";
  ALTER TABLE "posts" DROP COLUMN "is_placeholder";
  ALTER TABLE "_posts_v" DROP COLUMN "version_is_placeholder";
  ALTER TABLE "faqs" DROP COLUMN "is_placeholder";
  ALTER TABLE "packages" DROP COLUMN "is_placeholder";`)
}
