import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "bookings" ADD COLUMN "is_trial" boolean DEFAULT false;
  ALTER TABLE "bookings" ADD COLUMN "request_key" varchar;
  ALTER TABLE "users" ADD COLUMN "guest" boolean DEFAULT false;
  CREATE UNIQUE INDEX "bookings_request_key_idx" ON "bookings" USING btree ("request_key");

  -- A student has one trial lesson (a cancelled one does not count), and a number has one trial
  -- waiting or confirmed at a time: the database holds both rules under concurrent requests.
  CREATE UNIQUE INDEX "bookings_one_trial_per_student"
    ON "bookings" ("student_id")
    WHERE "is_trial" AND "status" <> 'cancelled';

  CREATE UNIQUE INDEX "bookings_one_live_trial_per_number"
    ON "bookings" ("whatsapp")
    WHERE "is_trial" AND "status" IN ('pending', 'confirmed');`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "bookings_one_live_trial_per_number";
  DROP INDEX "bookings_one_trial_per_student";
  DROP INDEX "bookings_request_key_idx";
  ALTER TABLE "bookings" DROP COLUMN "is_trial";
  ALTER TABLE "bookings" DROP COLUMN "request_key";
  ALTER TABLE "users" DROP COLUMN "guest";`)
}
