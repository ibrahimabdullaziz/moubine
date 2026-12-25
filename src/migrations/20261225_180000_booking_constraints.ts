import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'

/**
 * What the booking and money rules rest on, written by hand: Payload cannot declare these.
 * Payload's generated migrations do not know about them, so they never drop them; the test
 * tests/int/booking.test.ts reads every name below from the database to catch a table that was
 * dropped and created again.
 *
 * - One teacher never has two sessions whose [startsAt, blockedUntil) overlap, among the
 *   statuses that hold time (`SESSION_HOLDS_TIME` in src/domain/booking/status.ts).
 * - One live booking per student and session; one ledger line per booking and reason.
 * - The ledger is append-only, even for SQL run by hand.
 * - Booking and order numbers come from one sequence.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE EXTENSION IF NOT EXISTS btree_gist;

  CREATE SEQUENCE IF NOT EXISTS "public_number_seq" AS bigint START 1;

  ALTER TABLE "sessions"
    ADD CONSTRAINT "sessions_time_order"
    CHECK ("ends_at" > "starts_at" AND "blocked_until" >= "ends_at");

  ALTER TABLE "sessions"
    ADD CONSTRAINT "sessions_no_teacher_overlap"
    EXCLUDE USING gist (
      "teacher_id" WITH =,
      tstzrange("starts_at", "blocked_until", '[)') WITH &&
    ) WHERE ("status" IN ('held', 'scheduled', 'completed'));

  CREATE UNIQUE INDEX "bookings_one_per_student"
    ON "bookings" ("session_id", "student_id")
    WHERE "status" <> 'cancelled';

  CREATE UNIQUE INDEX "student_letter_once"
    ON "student_letters" ("student_id", "letter_id");

  CREATE UNIQUE INDEX "ledger_once_per_booking_reason"
    ON "credit_ledger" ("booking_id", "reason")
    WHERE "booking_id" IS NOT NULL;

  ALTER TABLE "credit_ledger"
    ADD CONSTRAINT "credit_ledger_delta_not_zero" CHECK ("delta_minutes" <> 0);

  ALTER TABLE "credit_lots"
    ADD CONSTRAINT "credit_lots_minutes_positive" CHECK ("minutes" > 0);

  ALTER TABLE "orders"
    ADD CONSTRAINT "orders_amount_not_negative" CHECK ("amount_cents" >= 0);

  CREATE FUNCTION "credit_ledger_refuse_change"() RETURNS trigger
    LANGUAGE plpgsql AS $$
    BEGIN
      RAISE EXCEPTION 'credit_ledger is append-only: add a correcting line instead';
    END;
    $$;

  CREATE TRIGGER "credit_ledger_append_only"
    BEFORE UPDATE OR DELETE ON "credit_ledger"
    FOR EACH ROW EXECUTE FUNCTION "credit_ledger_refuse_change"();
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  // btree_gist stays: other objects may use it, and it holds no data.
  await db.execute(sql`
  DROP TRIGGER IF EXISTS "credit_ledger_append_only" ON "credit_ledger";
  DROP FUNCTION IF EXISTS "credit_ledger_refuse_change"();
  ALTER TABLE "orders" DROP CONSTRAINT IF EXISTS "orders_amount_not_negative";
  ALTER TABLE "credit_lots" DROP CONSTRAINT IF EXISTS "credit_lots_minutes_positive";
  ALTER TABLE "credit_ledger" DROP CONSTRAINT IF EXISTS "credit_ledger_delta_not_zero";
  DROP INDEX IF EXISTS "ledger_once_per_booking_reason";
  DROP INDEX IF EXISTS "student_letter_once";
  DROP INDEX IF EXISTS "bookings_one_per_student";
  ALTER TABLE "sessions" DROP CONSTRAINT IF EXISTS "sessions_no_teacher_overlap";
  ALTER TABLE "sessions" DROP CONSTRAINT IF EXISTS "sessions_time_order";
  DROP SEQUENCE IF EXISTS "public_number_seq";
  `)
}
