import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "students" ADD COLUMN "guardian_confirmed_at" timestamp(3) with time zone;
  ALTER TABLE "students" ADD COLUMN "archived" boolean DEFAULT false;
  ALTER TABLE "users" ADD COLUMN "whatsapp_verified" boolean DEFAULT false;
  ALTER TABLE "users" ADD COLUMN "consents_whatsapp_consent_at" timestamp(3) with time zone;
  ALTER TABLE "users" ADD COLUMN "consents_whatsapp_consent_text" varchar;
  ALTER TABLE "users" ADD COLUMN "consents_marketing_consent_at" timestamp(3) with time zone;
  ALTER TABLE "users" ADD COLUMN "consents_marketing_consent_text" varchar;
  ALTER TABLE "users" ADD COLUMN "consents_adult_confirmed_at" timestamp(3) with time zone;
  CREATE INDEX "students_archived_idx" ON "students" USING btree ("archived");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "students_archived_idx";
  ALTER TABLE "students" DROP COLUMN "guardian_confirmed_at";
  ALTER TABLE "students" DROP COLUMN "archived";
  ALTER TABLE "users" DROP COLUMN "whatsapp_verified";
  ALTER TABLE "users" DROP COLUMN "consents_whatsapp_consent_at";
  ALTER TABLE "users" DROP COLUMN "consents_whatsapp_consent_text";
  ALTER TABLE "users" DROP COLUMN "consents_marketing_consent_at";
  ALTER TABLE "users" DROP COLUMN "consents_marketing_consent_text";
  ALTER TABLE "users" DROP COLUMN "consents_adult_confirmed_at";`)
}
