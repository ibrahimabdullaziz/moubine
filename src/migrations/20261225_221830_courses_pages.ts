import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "courses_syllabus" ADD COLUMN "glyph" varchar;
  ALTER TABLE "courses" ADD COLUMN "arch_text" varchar;
  ALTER TABLE "_courses_v_version_syllabus" ADD COLUMN "glyph" varchar;
  ALTER TABLE "_courses_v" ADD COLUMN "version_arch_text" varchar;
  ALTER TABLE "subjects_locales" ADD COLUMN "body" jsonb;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "courses_syllabus" DROP COLUMN "glyph";
  ALTER TABLE "courses" DROP COLUMN "arch_text";
  ALTER TABLE "_courses_v_version_syllabus" DROP COLUMN "glyph";
  ALTER TABLE "_courses_v" DROP COLUMN "version_arch_text";
  ALTER TABLE "subjects_locales" DROP COLUMN "body";`)
}
