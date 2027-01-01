import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_audit_log_action" ADD VALUE 'settings.transfer_changed';
  ALTER TYPE "public"."enum_audit_log_action" ADD VALUE 'order.paid';
  ALTER TYPE "public"."enum_audit_log_action" ADD VALUE 'order.refunded';
  ALTER TABLE "orders" ADD COLUMN "package_name" varchar;
  ALTER TABLE "orders" ADD COLUMN "minutes" integer;
  ALTER TABLE "orders" ADD COLUMN "validity_days" integer;
  ALTER TABLE "orders" ADD COLUMN "list_price_cents" integer;
  ALTER TABLE "orders" ADD COLUMN "discount_cents" integer DEFAULT 0;
  ALTER TABLE "orders" ADD COLUMN "proof_received_by_id" uuid;
  ALTER TABLE "orders" ADD COLUMN "transaction_ref" varchar;
  ALTER TABLE "orders" ADD COLUMN "receipt_number" varchar;
  ALTER TABLE "orders" ADD COLUMN "cancelled_at" timestamp(3) with time zone;
  ALTER TABLE "orders" ADD COLUMN "refunded_at" timestamp(3) with time zone;
  ALTER TABLE "orders" ADD COLUMN "refunded_cents" integer;
  ALTER TABLE "orders" ADD COLUMN "refund_reason" varchar;
  ALTER TABLE "orders" ADD CONSTRAINT "orders_proof_received_by_id_users_id_fk" FOREIGN KEY ("proof_received_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "orders_proof_received_by_idx" ON "orders" USING btree ("proof_received_by_id");
  CREATE UNIQUE INDEX "orders_receipt_number_idx" ON "orders" USING btree ("receipt_number");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "orders" DROP CONSTRAINT "orders_proof_received_by_id_users_id_fk";
  
  ALTER TABLE "audit_log" ALTER COLUMN "action" SET DATA TYPE text;
  DROP TYPE "public"."enum_audit_log_action";
  CREATE TYPE "public"."enum_audit_log_action" AS ENUM('user.role_changed', 'credit.adjusted');
  ALTER TABLE "audit_log" ALTER COLUMN "action" SET DATA TYPE "public"."enum_audit_log_action" USING "action"::"public"."enum_audit_log_action";
  DROP INDEX "orders_proof_received_by_idx";
  DROP INDEX "orders_receipt_number_idx";
  ALTER TABLE "orders" DROP COLUMN "package_name";
  ALTER TABLE "orders" DROP COLUMN "minutes";
  ALTER TABLE "orders" DROP COLUMN "validity_days";
  ALTER TABLE "orders" DROP COLUMN "list_price_cents";
  ALTER TABLE "orders" DROP COLUMN "discount_cents";
  ALTER TABLE "orders" DROP COLUMN "proof_received_by_id";
  ALTER TABLE "orders" DROP COLUMN "transaction_ref";
  ALTER TABLE "orders" DROP COLUMN "receipt_number";
  ALTER TABLE "orders" DROP COLUMN "cancelled_at";
  ALTER TABLE "orders" DROP COLUMN "refunded_at";
  ALTER TABLE "orders" DROP COLUMN "refunded_cents";
  ALTER TABLE "orders" DROP COLUMN "refund_reason";`)
}
