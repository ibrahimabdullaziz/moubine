import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "settings" ADD COLUMN "booking_step_minutes" integer DEFAULT 30 NOT NULL;
  ALTER TABLE "settings" ADD COLUMN "booking_buffer_minutes" integer DEFAULT 10 NOT NULL;
  ALTER TABLE "settings" ADD COLUMN "booking_min_notice_hours" integer DEFAULT 12 NOT NULL;
  ALTER TABLE "settings" ADD COLUMN "booking_horizon_days" integer DEFAULT 30 NOT NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "settings" DROP COLUMN "booking_step_minutes";
  ALTER TABLE "settings" DROP COLUMN "booking_buffer_minutes";
  ALTER TABLE "settings" DROP COLUMN "booking_min_notice_hours";
  ALTER TABLE "settings" DROP COLUMN "booking_horizon_days";`)
}
