import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_coupons_kind" AS ENUM('percent', 'fixed');
  CREATE TABLE "coupons" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"code" varchar NOT NULL,
  	"kind" "enum_coupons_kind" DEFAULT 'percent' NOT NULL,
  	"discount_value" integer NOT NULL,
  	"starts_at" timestamp(3) with time zone,
  	"ends_at" timestamp(3) with time zone,
  	"max_uses" integer,
  	"once_per_account" boolean DEFAULT true,
  	"active" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "pricing_included_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "pricing_not_included_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "pricing" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"seo_og_image_id" uuid,
  	"seo_noindex" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "pricing_locales" (
  	"hero_title" varchar,
  	"hero_lead" varchar,
  	"trial_title" varchar,
  	"trial_text" varchar,
  	"included_title" varchar,
  	"not_included_title" varchar,
  	"policy_title" varchar,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" uuid NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "coupons_id" uuid;
  ALTER TABLE "settings" ADD COLUMN "pricing_family_discount_enabled" boolean DEFAULT false;
  ALTER TABLE "settings" ADD COLUMN "pricing_family_discount_percent" integer DEFAULT 10;
  ALTER TABLE "settings" ADD COLUMN "pricing_family_discount_from" integer DEFAULT 2;
  ALTER TABLE "settings" ADD COLUMN "pricing_coupons_enabled" boolean DEFAULT false;
  ALTER TABLE "pricing_included_items" ADD CONSTRAINT "pricing_included_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pricing"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pricing_not_included_items" ADD CONSTRAINT "pricing_not_included_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pricing"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pricing" ADD CONSTRAINT "pricing_seo_og_image_id_media_id_fk" FOREIGN KEY ("seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pricing_locales" ADD CONSTRAINT "pricing_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pricing"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "coupons_code_idx" ON "coupons" USING btree ("code");
  CREATE INDEX "coupons_updated_at_idx" ON "coupons" USING btree ("updated_at");
  CREATE INDEX "coupons_created_at_idx" ON "coupons" USING btree ("created_at");
  CREATE INDEX "pricing_included_items_order_idx" ON "pricing_included_items" USING btree ("_order");
  CREATE INDEX "pricing_included_items_parent_id_idx" ON "pricing_included_items" USING btree ("_parent_id");
  CREATE INDEX "pricing_included_items_locale_idx" ON "pricing_included_items" USING btree ("_locale");
  CREATE INDEX "pricing_not_included_items_order_idx" ON "pricing_not_included_items" USING btree ("_order");
  CREATE INDEX "pricing_not_included_items_parent_id_idx" ON "pricing_not_included_items" USING btree ("_parent_id");
  CREATE INDEX "pricing_not_included_items_locale_idx" ON "pricing_not_included_items" USING btree ("_locale");
  CREATE INDEX "pricing_seo_seo_og_image_idx" ON "pricing" USING btree ("seo_og_image_id");
  CREATE UNIQUE INDEX "pricing_locales_locale_parent_id_unique" ON "pricing_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "pricing_locales_parent_id_idx" ON "pricing_locales" USING btree ("_parent_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_coupons_fk" FOREIGN KEY ("coupons_id") REFERENCES "public"."coupons"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_coupons_id_idx" ON "payload_locked_documents_rels" USING btree ("coupons_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "coupons" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pricing_included_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pricing_not_included_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pricing" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pricing_locales" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "coupons" CASCADE;
  DROP TABLE "pricing_included_items" CASCADE;
  DROP TABLE "pricing_not_included_items" CASCADE;
  DROP TABLE "pricing" CASCADE;
  DROP TABLE "pricing_locales" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_coupons_fk";
  
  DROP INDEX "payload_locked_documents_rels_coupons_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "coupons_id";
  ALTER TABLE "settings" DROP COLUMN "pricing_family_discount_enabled";
  ALTER TABLE "settings" DROP COLUMN "pricing_family_discount_percent";
  ALTER TABLE "settings" DROP COLUMN "pricing_family_discount_from";
  ALTER TABLE "settings" DROP COLUMN "pricing_coupons_enabled";
  DROP TYPE "public"."enum_coupons_kind";`)
}
