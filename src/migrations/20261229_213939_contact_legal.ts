import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_contact_messages_language" AS ENUM('fr', 'ar', 'en');
  CREATE TYPE "public"."enum_contact_messages_email_status" AS ENUM('pending', 'sent', 'failed', 'notConfigured');
  CREATE TABLE "contact_messages" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"name" varchar NOT NULL,
  	"email" varchar NOT NULL,
  	"message" varchar NOT NULL,
  	"language" "enum_contact_messages_language" NOT NULL,
  	"email_status" "enum_contact_messages_email_status" DEFAULT 'pending' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "legal_legal_notice_sections" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "legal_terms_sections" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "legal_privacy_sections" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "legal" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"legal_notice_version" integer DEFAULT 1,
  	"legal_notice_updated_on" timestamp(3) with time zone,
  	"legal_notice_seo_og_image_id" uuid,
  	"legal_notice_seo_noindex" boolean DEFAULT false,
  	"terms_version" integer DEFAULT 1,
  	"terms_updated_on" timestamp(3) with time zone,
  	"terms_seo_og_image_id" uuid,
  	"terms_seo_noindex" boolean DEFAULT false,
  	"privacy_version" integer DEFAULT 1,
  	"privacy_updated_on" timestamp(3) with time zone,
  	"privacy_seo_og_image_id" uuid,
  	"privacy_seo_noindex" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "legal_locales" (
  	"legal_notice_title" varchar,
  	"legal_notice_seo_title" varchar,
  	"legal_notice_seo_description" varchar,
  	"terms_title" varchar,
  	"terms_seo_title" varchar,
  	"terms_seo_description" varchar,
  	"privacy_title" varchar,
  	"privacy_seo_title" varchar,
  	"privacy_seo_description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" uuid NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "contact_messages_id" uuid;
  ALTER TABLE "settings_locales" ADD COLUMN "reply_time" varchar;
  ALTER TABLE "legal_legal_notice_sections" ADD CONSTRAINT "legal_legal_notice_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."legal"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "legal_terms_sections" ADD CONSTRAINT "legal_terms_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."legal"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "legal_privacy_sections" ADD CONSTRAINT "legal_privacy_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."legal"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "legal" ADD CONSTRAINT "legal_legal_notice_seo_og_image_id_media_id_fk" FOREIGN KEY ("legal_notice_seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "legal" ADD CONSTRAINT "legal_terms_seo_og_image_id_media_id_fk" FOREIGN KEY ("terms_seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "legal" ADD CONSTRAINT "legal_privacy_seo_og_image_id_media_id_fk" FOREIGN KEY ("privacy_seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "legal_locales" ADD CONSTRAINT "legal_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."legal"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "contact_messages_email_idx" ON "contact_messages" USING btree ("email");
  CREATE INDEX "contact_messages_email_status_idx" ON "contact_messages" USING btree ("email_status");
  CREATE INDEX "contact_messages_updated_at_idx" ON "contact_messages" USING btree ("updated_at");
  CREATE INDEX "contact_messages_created_at_idx" ON "contact_messages" USING btree ("created_at");
  CREATE INDEX "legal_legal_notice_sections_order_idx" ON "legal_legal_notice_sections" USING btree ("_order");
  CREATE INDEX "legal_legal_notice_sections_parent_id_idx" ON "legal_legal_notice_sections" USING btree ("_parent_id");
  CREATE INDEX "legal_legal_notice_sections_locale_idx" ON "legal_legal_notice_sections" USING btree ("_locale");
  CREATE INDEX "legal_terms_sections_order_idx" ON "legal_terms_sections" USING btree ("_order");
  CREATE INDEX "legal_terms_sections_parent_id_idx" ON "legal_terms_sections" USING btree ("_parent_id");
  CREATE INDEX "legal_terms_sections_locale_idx" ON "legal_terms_sections" USING btree ("_locale");
  CREATE INDEX "legal_privacy_sections_order_idx" ON "legal_privacy_sections" USING btree ("_order");
  CREATE INDEX "legal_privacy_sections_parent_id_idx" ON "legal_privacy_sections" USING btree ("_parent_id");
  CREATE INDEX "legal_privacy_sections_locale_idx" ON "legal_privacy_sections" USING btree ("_locale");
  CREATE INDEX "legal_legal_notice_seo_legal_notice_seo_og_image_idx" ON "legal" USING btree ("legal_notice_seo_og_image_id");
  CREATE INDEX "legal_terms_seo_terms_seo_og_image_idx" ON "legal" USING btree ("terms_seo_og_image_id");
  CREATE INDEX "legal_privacy_seo_privacy_seo_og_image_idx" ON "legal" USING btree ("privacy_seo_og_image_id");
  CREATE UNIQUE INDEX "legal_locales_locale_parent_id_unique" ON "legal_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "legal_locales_parent_id_idx" ON "legal_locales" USING btree ("_parent_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_contact_messages_fk" FOREIGN KEY ("contact_messages_id") REFERENCES "public"."contact_messages"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_contact_messages_id_idx" ON "payload_locked_documents_rels" USING btree ("contact_messages_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "contact_messages" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "legal_legal_notice_sections" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "legal_terms_sections" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "legal_privacy_sections" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "legal" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "legal_locales" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "contact_messages" CASCADE;
  DROP TABLE "legal_legal_notice_sections" CASCADE;
  DROP TABLE "legal_terms_sections" CASCADE;
  DROP TABLE "legal_privacy_sections" CASCADE;
  DROP TABLE "legal" CASCADE;
  DROP TABLE "legal_locales" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_contact_messages_fk";
  
  DROP INDEX "payload_locked_documents_rels_contact_messages_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "contact_messages_id";
  ALTER TABLE "settings_locales" DROP COLUMN "reply_time";
  DROP TYPE "public"."enum_contact_messages_language";
  DROP TYPE "public"."enum_contact_messages_email_status";`)
}
