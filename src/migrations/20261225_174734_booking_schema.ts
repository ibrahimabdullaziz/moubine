import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_bookings_status" AS ENUM('pending', 'confirmed', 'attended', 'no_show', 'cancelled');
  CREATE TYPE "public"."enum_bookings_source" AS ENUM('web', 'whatsapp', 'admin');
  CREATE TYPE "public"."enum_bookings_attendance" AS ENUM('present', 'late', 'absent');
  CREATE TYPE "public"."enum_sessions_kind" AS ENUM('individual', 'pair', 'group', 'trial');
  CREATE TYPE "public"."enum_sessions_status" AS ENUM('held', 'scheduled', 'completed', 'expired', 'cancelled');
  CREATE TYPE "public"."enum_availability_rules_weekday" AS ENUM('mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun');
  CREATE TYPE "public"."enum_availability_exceptions_type" AS ENUM('off', 'extra');
  CREATE TYPE "public"."enum_cohorts_schedule_weekday" AS ENUM('mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun');
  CREATE TYPE "public"."enum_cohorts_status" AS ENUM('planned', 'open', 'full', 'finished', 'cancelled');
  CREATE TYPE "public"."enum_message_log_channel" AS ENUM('whatsapp', 'email');
  CREATE TYPE "public"."enum_message_log_status" AS ENUM('due', 'opened', 'sent', 'failed');
  CREATE TYPE "public"."enum_orders_currency" AS ENUM('EUR');
  CREATE TYPE "public"."enum_orders_status" AS ENUM('awaiting_payment', 'under_review', 'paid', 'cancelled', 'refunded');
  CREATE TYPE "public"."enum_orders_provider" AS ENUM('manual');
  CREATE TYPE "public"."enum_credit_ledger_reason" AS ENUM('purchase', 'booking', 'cancel_refund', 'expiry', 'adjustment', 'order_refund');
  CREATE TYPE "public"."enum_credit_lots_status" AS ENUM('active', 'expired', 'refunded');
  CREATE TYPE "public"."enum_students_level" AS ENUM('beginner', 'intermediate', 'advanced');
  CREATE TYPE "public"."enum_students_teacher_gender_preference" AS ENUM('none', 'male', 'female');
  CREATE TYPE "public"."enum_student_letters_status" AS ENUM('learning', 'mastered');
  CREATE TABLE "bookings" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"number" varchar,
  	"session_id" uuid NOT NULL,
  	"student_id" uuid NOT NULL,
  	"status" "enum_bookings_status" DEFAULT 'pending' NOT NULL,
  	"source" "enum_bookings_source" DEFAULT 'web' NOT NULL,
  	"attendance" "enum_bookings_attendance",
  	"whatsapp" varchar NOT NULL,
  	"credit_lot_id" uuid,
  	"cancelled_at" timestamp(3) with time zone,
  	"cancel_reason" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "sessions" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"teacher_id" uuid NOT NULL,
  	"kind" "enum_sessions_kind" DEFAULT 'individual' NOT NULL,
  	"status" "enum_sessions_status" DEFAULT 'scheduled' NOT NULL,
  	"course_id" uuid,
  	"cohort_id" uuid,
  	"starts_at" timestamp(3) with time zone NOT NULL,
  	"ends_at" timestamp(3) with time zone NOT NULL,
  	"blocked_until" timestamp(3) with time zone NOT NULL,
  	"hold_expires_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "availability_rules" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"teacher_id" uuid NOT NULL,
  	"weekday" "enum_availability_rules_weekday" NOT NULL,
  	"start_time" varchar NOT NULL,
  	"end_time" varchar NOT NULL,
  	"valid_from" varchar,
  	"valid_to" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "availability_exceptions" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"teacher_id" uuid NOT NULL,
  	"date" varchar NOT NULL,
  	"type" "enum_availability_exceptions_type" DEFAULT 'off' NOT NULL,
  	"start_time" varchar,
  	"end_time" varchar,
  	"reason" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "cohorts_schedule" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"weekday" "enum_cohorts_schedule_weekday" NOT NULL,
  	"start_time" varchar NOT NULL,
  	"minutes" integer DEFAULT 60 NOT NULL
  );
  
  CREATE TABLE "cohorts" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"course_id" uuid NOT NULL,
  	"teacher_id" uuid NOT NULL,
  	"capacity" integer NOT NULL,
  	"start_date" varchar NOT NULL,
  	"status" "enum_cohorts_status" DEFAULT 'planned' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "cohorts_locales" (
  	"title" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" uuid NOT NULL
  );
  
  CREATE TABLE "message_log" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"booking_id" uuid,
  	"order_id" uuid,
  	"student_id" uuid,
  	"template" varchar NOT NULL,
  	"channel" "enum_message_log_channel" DEFAULT 'whatsapp' NOT NULL,
  	"status" "enum_message_log_status" DEFAULT 'due' NOT NULL,
  	"due_at" timestamp(3) with time zone,
  	"opened_at" timestamp(3) with time zone,
  	"opened_by_id" uuid,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "orders" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"number" varchar,
  	"account_id" uuid NOT NULL,
  	"student_id" uuid,
  	"package_id" uuid,
  	"amount_cents" integer NOT NULL,
  	"currency" "enum_orders_currency" DEFAULT 'EUR' NOT NULL,
  	"status" "enum_orders_status" DEFAULT 'awaiting_payment' NOT NULL,
  	"provider" "enum_orders_provider" DEFAULT 'manual' NOT NULL,
  	"proof_received_at" timestamp(3) with time zone,
  	"proof_id" uuid,
  	"paid_at" timestamp(3) with time zone,
  	"confirmed_by_id" uuid,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "credit_ledger" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"student_id" uuid NOT NULL,
  	"lot_id" uuid,
  	"booking_id" uuid,
  	"delta_minutes" integer NOT NULL,
  	"reason" "enum_credit_ledger_reason" NOT NULL,
  	"created_by_id" uuid,
  	"note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "credit_lots" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"student_id" uuid NOT NULL,
  	"order_id" uuid,
  	"minutes" integer NOT NULL,
  	"expires_at" timestamp(3) with time zone NOT NULL,
  	"status" "enum_credit_lots_status" DEFAULT 'active' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "students" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"account_id" uuid NOT NULL,
  	"display_name" varchar NOT NULL,
  	"is_child" boolean DEFAULT false,
  	"birth_year" integer,
  	"level" "enum_students_level",
  	"teacher_gender_preference" "enum_students_teacher_gender_preference" DEFAULT 'none',
  	"notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "student_letters" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"student_id" uuid NOT NULL,
  	"letter_id" uuid NOT NULL,
  	"status" "enum_student_letters_status" DEFAULT 'learning' NOT NULL,
  	"mastered_at" timestamp(3) with time zone,
  	"marked_by_id" uuid,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "session_notes" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"session_id" uuid NOT NULL,
  	"student_id" uuid NOT NULL,
  	"covered" varchar,
  	"homework" varchar,
  	"next_goal" varchar,
  	"private_note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "bookings_id" uuid;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "sessions_id" uuid;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "availability_rules_id" uuid;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "availability_exceptions_id" uuid;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "cohorts_id" uuid;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "message_log_id" uuid;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "orders_id" uuid;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "credit_ledger_id" uuid;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "credit_lots_id" uuid;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "students_id" uuid;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "student_letters_id" uuid;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "session_notes_id" uuid;
  ALTER TABLE "bookings" ADD CONSTRAINT "bookings_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "bookings" ADD CONSTRAINT "bookings_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "bookings" ADD CONSTRAINT "bookings_credit_lot_id_credit_lots_id_fk" FOREIGN KEY ("credit_lot_id") REFERENCES "public"."credit_lots"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sessions" ADD CONSTRAINT "sessions_teacher_id_teachers_id_fk" FOREIGN KEY ("teacher_id") REFERENCES "public"."teachers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sessions" ADD CONSTRAINT "sessions_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sessions" ADD CONSTRAINT "sessions_cohort_id_cohorts_id_fk" FOREIGN KEY ("cohort_id") REFERENCES "public"."cohorts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "availability_rules" ADD CONSTRAINT "availability_rules_teacher_id_teachers_id_fk" FOREIGN KEY ("teacher_id") REFERENCES "public"."teachers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "availability_exceptions" ADD CONSTRAINT "availability_exceptions_teacher_id_teachers_id_fk" FOREIGN KEY ("teacher_id") REFERENCES "public"."teachers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cohorts_schedule" ADD CONSTRAINT "cohorts_schedule_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."cohorts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cohorts" ADD CONSTRAINT "cohorts_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cohorts" ADD CONSTRAINT "cohorts_teacher_id_teachers_id_fk" FOREIGN KEY ("teacher_id") REFERENCES "public"."teachers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cohorts_locales" ADD CONSTRAINT "cohorts_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."cohorts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "message_log" ADD CONSTRAINT "message_log_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "message_log" ADD CONSTRAINT "message_log_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "message_log" ADD CONSTRAINT "message_log_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "message_log" ADD CONSTRAINT "message_log_opened_by_id_users_id_fk" FOREIGN KEY ("opened_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "orders" ADD CONSTRAINT "orders_account_id_users_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "orders" ADD CONSTRAINT "orders_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "orders" ADD CONSTRAINT "orders_package_id_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."packages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "orders" ADD CONSTRAINT "orders_proof_id_private_files_id_fk" FOREIGN KEY ("proof_id") REFERENCES "public"."private_files"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "orders" ADD CONSTRAINT "orders_confirmed_by_id_users_id_fk" FOREIGN KEY ("confirmed_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "credit_ledger" ADD CONSTRAINT "credit_ledger_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "credit_ledger" ADD CONSTRAINT "credit_ledger_lot_id_credit_lots_id_fk" FOREIGN KEY ("lot_id") REFERENCES "public"."credit_lots"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "credit_ledger" ADD CONSTRAINT "credit_ledger_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "credit_ledger" ADD CONSTRAINT "credit_ledger_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "credit_lots" ADD CONSTRAINT "credit_lots_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "credit_lots" ADD CONSTRAINT "credit_lots_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "students" ADD CONSTRAINT "students_account_id_users_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "student_letters" ADD CONSTRAINT "student_letters_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "student_letters" ADD CONSTRAINT "student_letters_letter_id_letters_id_fk" FOREIGN KEY ("letter_id") REFERENCES "public"."letters"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "student_letters" ADD CONSTRAINT "student_letters_marked_by_id_users_id_fk" FOREIGN KEY ("marked_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "session_notes" ADD CONSTRAINT "session_notes_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "session_notes" ADD CONSTRAINT "session_notes_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE set null ON UPDATE no action;
  CREATE UNIQUE INDEX "bookings_number_idx" ON "bookings" USING btree ("number");
  CREATE INDEX "bookings_session_idx" ON "bookings" USING btree ("session_id");
  CREATE INDEX "bookings_student_idx" ON "bookings" USING btree ("student_id");
  CREATE INDEX "bookings_credit_lot_idx" ON "bookings" USING btree ("credit_lot_id");
  CREATE INDEX "bookings_updated_at_idx" ON "bookings" USING btree ("updated_at");
  CREATE INDEX "bookings_created_at_idx" ON "bookings" USING btree ("created_at");
  CREATE INDEX "student_status_idx" ON "bookings" USING btree ("student_id","status");
  CREATE INDEX "sessions_teacher_idx" ON "sessions" USING btree ("teacher_id");
  CREATE INDEX "sessions_status_idx" ON "sessions" USING btree ("status");
  CREATE INDEX "sessions_course_idx" ON "sessions" USING btree ("course_id");
  CREATE INDEX "sessions_cohort_idx" ON "sessions" USING btree ("cohort_id");
  CREATE INDEX "sessions_updated_at_idx" ON "sessions" USING btree ("updated_at");
  CREATE INDEX "sessions_created_at_idx" ON "sessions" USING btree ("created_at");
  CREATE INDEX "teacher_startsAt_idx" ON "sessions" USING btree ("teacher_id","starts_at");
  CREATE INDEX "status_holdExpiresAt_idx" ON "sessions" USING btree ("status","hold_expires_at");
  CREATE INDEX "availability_rules_teacher_idx" ON "availability_rules" USING btree ("teacher_id");
  CREATE INDEX "availability_rules_updated_at_idx" ON "availability_rules" USING btree ("updated_at");
  CREATE INDEX "availability_rules_created_at_idx" ON "availability_rules" USING btree ("created_at");
  CREATE INDEX "teacher_weekday_idx" ON "availability_rules" USING btree ("teacher_id","weekday");
  CREATE INDEX "availability_exceptions_teacher_idx" ON "availability_exceptions" USING btree ("teacher_id");
  CREATE INDEX "availability_exceptions_updated_at_idx" ON "availability_exceptions" USING btree ("updated_at");
  CREATE INDEX "availability_exceptions_created_at_idx" ON "availability_exceptions" USING btree ("created_at");
  CREATE INDEX "teacher_date_idx" ON "availability_exceptions" USING btree ("teacher_id","date");
  CREATE INDEX "cohorts_schedule_order_idx" ON "cohorts_schedule" USING btree ("_order");
  CREATE INDEX "cohorts_schedule_parent_id_idx" ON "cohorts_schedule" USING btree ("_parent_id");
  CREATE INDEX "cohorts_course_idx" ON "cohorts" USING btree ("course_id");
  CREATE INDEX "cohorts_teacher_idx" ON "cohorts" USING btree ("teacher_id");
  CREATE INDEX "cohorts_updated_at_idx" ON "cohorts" USING btree ("updated_at");
  CREATE INDEX "cohorts_created_at_idx" ON "cohorts" USING btree ("created_at");
  CREATE UNIQUE INDEX "cohorts_locales_locale_parent_id_unique" ON "cohorts_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "cohorts_locales_parent_id_idx" ON "cohorts_locales" USING btree ("_parent_id");
  CREATE INDEX "message_log_booking_idx" ON "message_log" USING btree ("booking_id");
  CREATE INDEX "message_log_order_idx" ON "message_log" USING btree ("order_id");
  CREATE INDEX "message_log_student_idx" ON "message_log" USING btree ("student_id");
  CREATE INDEX "message_log_opened_by_idx" ON "message_log" USING btree ("opened_by_id");
  CREATE INDEX "message_log_updated_at_idx" ON "message_log" USING btree ("updated_at");
  CREATE INDEX "message_log_created_at_idx" ON "message_log" USING btree ("created_at");
  CREATE INDEX "status_dueAt_idx" ON "message_log" USING btree ("status","due_at");
  CREATE UNIQUE INDEX "orders_number_idx" ON "orders" USING btree ("number");
  CREATE INDEX "orders_account_idx" ON "orders" USING btree ("account_id");
  CREATE INDEX "orders_student_idx" ON "orders" USING btree ("student_id");
  CREATE INDEX "orders_package_idx" ON "orders" USING btree ("package_id");
  CREATE INDEX "orders_proof_idx" ON "orders" USING btree ("proof_id");
  CREATE INDEX "orders_confirmed_by_idx" ON "orders" USING btree ("confirmed_by_id");
  CREATE INDEX "orders_updated_at_idx" ON "orders" USING btree ("updated_at");
  CREATE INDEX "orders_created_at_idx" ON "orders" USING btree ("created_at");
  CREATE INDEX "account_status_idx" ON "orders" USING btree ("account_id","status");
  CREATE INDEX "credit_ledger_student_idx" ON "credit_ledger" USING btree ("student_id");
  CREATE INDEX "credit_ledger_lot_idx" ON "credit_ledger" USING btree ("lot_id");
  CREATE INDEX "credit_ledger_booking_idx" ON "credit_ledger" USING btree ("booking_id");
  CREATE INDEX "credit_ledger_created_by_idx" ON "credit_ledger" USING btree ("created_by_id");
  CREATE INDEX "credit_ledger_updated_at_idx" ON "credit_ledger" USING btree ("updated_at");
  CREATE INDEX "credit_ledger_created_at_idx" ON "credit_ledger" USING btree ("created_at");
  CREATE INDEX "student_createdAt_idx" ON "credit_ledger" USING btree ("student_id","created_at");
  CREATE INDEX "credit_lots_student_idx" ON "credit_lots" USING btree ("student_id");
  CREATE INDEX "credit_lots_order_idx" ON "credit_lots" USING btree ("order_id");
  CREATE INDEX "credit_lots_updated_at_idx" ON "credit_lots" USING btree ("updated_at");
  CREATE INDEX "credit_lots_created_at_idx" ON "credit_lots" USING btree ("created_at");
  CREATE INDEX "student_status_expiresAt_idx" ON "credit_lots" USING btree ("student_id","status","expires_at");
  CREATE INDEX "students_account_idx" ON "students" USING btree ("account_id");
  CREATE INDEX "students_updated_at_idx" ON "students" USING btree ("updated_at");
  CREATE INDEX "students_created_at_idx" ON "students" USING btree ("created_at");
  CREATE INDEX "student_letters_student_idx" ON "student_letters" USING btree ("student_id");
  CREATE INDEX "student_letters_letter_idx" ON "student_letters" USING btree ("letter_id");
  CREATE INDEX "student_letters_marked_by_idx" ON "student_letters" USING btree ("marked_by_id");
  CREATE INDEX "student_letters_updated_at_idx" ON "student_letters" USING btree ("updated_at");
  CREATE INDEX "student_letters_created_at_idx" ON "student_letters" USING btree ("created_at");
  CREATE INDEX "session_notes_session_idx" ON "session_notes" USING btree ("session_id");
  CREATE INDEX "session_notes_student_idx" ON "session_notes" USING btree ("student_id");
  CREATE INDEX "session_notes_updated_at_idx" ON "session_notes" USING btree ("updated_at");
  CREATE INDEX "session_notes_created_at_idx" ON "session_notes" USING btree ("created_at");
  CREATE UNIQUE INDEX "session_student_idx" ON "session_notes" USING btree ("session_id","student_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_bookings_fk" FOREIGN KEY ("bookings_id") REFERENCES "public"."bookings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_sessions_fk" FOREIGN KEY ("sessions_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_availability_rules_fk" FOREIGN KEY ("availability_rules_id") REFERENCES "public"."availability_rules"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_availability_exceptions_fk" FOREIGN KEY ("availability_exceptions_id") REFERENCES "public"."availability_exceptions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_cohorts_fk" FOREIGN KEY ("cohorts_id") REFERENCES "public"."cohorts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_message_log_fk" FOREIGN KEY ("message_log_id") REFERENCES "public"."message_log"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_orders_fk" FOREIGN KEY ("orders_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_credit_ledger_fk" FOREIGN KEY ("credit_ledger_id") REFERENCES "public"."credit_ledger"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_credit_lots_fk" FOREIGN KEY ("credit_lots_id") REFERENCES "public"."credit_lots"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_students_fk" FOREIGN KEY ("students_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_student_letters_fk" FOREIGN KEY ("student_letters_id") REFERENCES "public"."student_letters"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_session_notes_fk" FOREIGN KEY ("session_notes_id") REFERENCES "public"."session_notes"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_bookings_id_idx" ON "payload_locked_documents_rels" USING btree ("bookings_id");
  CREATE INDEX "payload_locked_documents_rels_sessions_id_idx" ON "payload_locked_documents_rels" USING btree ("sessions_id");
  CREATE INDEX "payload_locked_documents_rels_availability_rules_id_idx" ON "payload_locked_documents_rels" USING btree ("availability_rules_id");
  CREATE INDEX "payload_locked_documents_rels_availability_exceptions_id_idx" ON "payload_locked_documents_rels" USING btree ("availability_exceptions_id");
  CREATE INDEX "payload_locked_documents_rels_cohorts_id_idx" ON "payload_locked_documents_rels" USING btree ("cohorts_id");
  CREATE INDEX "payload_locked_documents_rels_message_log_id_idx" ON "payload_locked_documents_rels" USING btree ("message_log_id");
  CREATE INDEX "payload_locked_documents_rels_orders_id_idx" ON "payload_locked_documents_rels" USING btree ("orders_id");
  CREATE INDEX "payload_locked_documents_rels_credit_ledger_id_idx" ON "payload_locked_documents_rels" USING btree ("credit_ledger_id");
  CREATE INDEX "payload_locked_documents_rels_credit_lots_id_idx" ON "payload_locked_documents_rels" USING btree ("credit_lots_id");
  CREATE INDEX "payload_locked_documents_rels_students_id_idx" ON "payload_locked_documents_rels" USING btree ("students_id");
  CREATE INDEX "payload_locked_documents_rels_student_letters_id_idx" ON "payload_locked_documents_rels" USING btree ("student_letters_id");
  CREATE INDEX "payload_locked_documents_rels_session_notes_id_idx" ON "payload_locked_documents_rels" USING btree ("session_notes_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "bookings" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "sessions" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "availability_rules" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "availability_exceptions" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "cohorts_schedule" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "cohorts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "cohorts_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "message_log" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "orders" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "credit_ledger" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "credit_lots" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "students" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "student_letters" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "session_notes" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "bookings" CASCADE;
  DROP TABLE "sessions" CASCADE;
  DROP TABLE "availability_rules" CASCADE;
  DROP TABLE "availability_exceptions" CASCADE;
  DROP TABLE "cohorts_schedule" CASCADE;
  DROP TABLE "cohorts" CASCADE;
  DROP TABLE "cohorts_locales" CASCADE;
  DROP TABLE "message_log" CASCADE;
  DROP TABLE "orders" CASCADE;
  DROP TABLE "credit_ledger" CASCADE;
  DROP TABLE "credit_lots" CASCADE;
  DROP TABLE "students" CASCADE;
  DROP TABLE "student_letters" CASCADE;
  DROP TABLE "session_notes" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_bookings_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_sessions_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_availability_rules_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_availability_exceptions_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_cohorts_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_message_log_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_orders_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_credit_ledger_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_credit_lots_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_students_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_student_letters_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_session_notes_fk";
  
  DROP INDEX IF EXISTS "payload_locked_documents_rels_bookings_id_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_sessions_id_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_availability_rules_id_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_availability_exceptions_id_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_cohorts_id_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_message_log_id_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_orders_id_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_credit_ledger_id_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_credit_lots_id_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_students_id_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_student_letters_id_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_session_notes_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "bookings_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "sessions_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "availability_rules_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "availability_exceptions_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "cohorts_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "message_log_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "orders_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "credit_ledger_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "credit_lots_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "students_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "student_letters_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "session_notes_id";
  DROP TYPE "public"."enum_bookings_status";
  DROP TYPE "public"."enum_bookings_source";
  DROP TYPE "public"."enum_bookings_attendance";
  DROP TYPE "public"."enum_sessions_kind";
  DROP TYPE "public"."enum_sessions_status";
  DROP TYPE "public"."enum_availability_rules_weekday";
  DROP TYPE "public"."enum_availability_exceptions_type";
  DROP TYPE "public"."enum_cohorts_schedule_weekday";
  DROP TYPE "public"."enum_cohorts_status";
  DROP TYPE "public"."enum_message_log_channel";
  DROP TYPE "public"."enum_message_log_status";
  DROP TYPE "public"."enum_orders_currency";
  DROP TYPE "public"."enum_orders_status";
  DROP TYPE "public"."enum_orders_provider";
  DROP TYPE "public"."enum_credit_ledger_reason";
  DROP TYPE "public"."enum_credit_lots_status";
  DROP TYPE "public"."enum_students_level";
  DROP TYPE "public"."enum_students_teacher_gender_preference";
  DROP TYPE "public"."enum_student_letters_status";`)
}
