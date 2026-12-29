import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_private_files_kind" ADD VALUE 'credentialProof';
  CREATE TABLE "teachers_qualifications" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"year" integer NOT NULL,
  	"verified" boolean DEFAULT false,
  	"proof_id" uuid
  );
  
  CREATE TABLE "teachers_qualifications_locales" (
  	"title" varchar NOT NULL,
  	"institution" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "about_method_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "about_for_whom_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "about_not_for_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "about_safeguarding_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "about" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"seo_og_image_id" uuid,
  	"seo_noindex" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "about_locales" (
  	"hero_title" varchar,
  	"hero_lead" varchar,
  	"story_title" varchar,
  	"story_text" varchar,
  	"method_title" varchar,
  	"for_whom_title" varchar,
  	"not_for_title" varchar,
  	"safeguarding_title" varchar,
  	"safeguarding_text" varchar,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" uuid NOT NULL
  );
  
  DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM "teachers_credentials") THEN
      RAISE EXCEPTION 'teachers_credentials has rows: copy them to the new qualifications (they need a year and a proof) before running this migration';
    END IF;
  END $$;
  DROP TABLE "teachers_credentials" CASCADE;
  ALTER TABLE "teachers_qualifications" ADD CONSTRAINT "teachers_qualifications_proof_id_private_files_id_fk" FOREIGN KEY ("proof_id") REFERENCES "public"."private_files"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "teachers_qualifications" ADD CONSTRAINT "teachers_qualifications_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."teachers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "teachers_qualifications_locales" ADD CONSTRAINT "teachers_qualifications_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."teachers_qualifications"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "about_method_items" ADD CONSTRAINT "about_method_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."about"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "about_for_whom_items" ADD CONSTRAINT "about_for_whom_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."about"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "about_not_for_items" ADD CONSTRAINT "about_not_for_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."about"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "about_safeguarding_items" ADD CONSTRAINT "about_safeguarding_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."about"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "about" ADD CONSTRAINT "about_seo_og_image_id_media_id_fk" FOREIGN KEY ("seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "about_locales" ADD CONSTRAINT "about_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."about"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "teachers_qualifications_order_idx" ON "teachers_qualifications" USING btree ("_order");
  CREATE INDEX "teachers_qualifications_parent_id_idx" ON "teachers_qualifications" USING btree ("_parent_id");
  CREATE INDEX "teachers_qualifications_proof_idx" ON "teachers_qualifications" USING btree ("proof_id");
  CREATE UNIQUE INDEX "teachers_qualifications_locales_locale_parent_id_unique" ON "teachers_qualifications_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "teachers_qualifications_locales_parent_id_idx" ON "teachers_qualifications_locales" USING btree ("_parent_id");
  CREATE INDEX "about_method_items_order_idx" ON "about_method_items" USING btree ("_order");
  CREATE INDEX "about_method_items_parent_id_idx" ON "about_method_items" USING btree ("_parent_id");
  CREATE INDEX "about_method_items_locale_idx" ON "about_method_items" USING btree ("_locale");
  CREATE INDEX "about_for_whom_items_order_idx" ON "about_for_whom_items" USING btree ("_order");
  CREATE INDEX "about_for_whom_items_parent_id_idx" ON "about_for_whom_items" USING btree ("_parent_id");
  CREATE INDEX "about_for_whom_items_locale_idx" ON "about_for_whom_items" USING btree ("_locale");
  CREATE INDEX "about_not_for_items_order_idx" ON "about_not_for_items" USING btree ("_order");
  CREATE INDEX "about_not_for_items_parent_id_idx" ON "about_not_for_items" USING btree ("_parent_id");
  CREATE INDEX "about_not_for_items_locale_idx" ON "about_not_for_items" USING btree ("_locale");
  CREATE INDEX "about_safeguarding_items_order_idx" ON "about_safeguarding_items" USING btree ("_order");
  CREATE INDEX "about_safeguarding_items_parent_id_idx" ON "about_safeguarding_items" USING btree ("_parent_id");
  CREATE INDEX "about_safeguarding_items_locale_idx" ON "about_safeguarding_items" USING btree ("_locale");
  CREATE INDEX "about_seo_seo_og_image_idx" ON "about" USING btree ("seo_og_image_id");
  CREATE UNIQUE INDEX "about_locales_locale_parent_id_unique" ON "about_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "about_locales_parent_id_idx" ON "about_locales" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "teachers_credentials" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  DROP TABLE "teachers_qualifications" CASCADE;
  DROP TABLE "teachers_qualifications_locales" CASCADE;
  DROP TABLE "about_method_items" CASCADE;
  DROP TABLE "about_for_whom_items" CASCADE;
  DROP TABLE "about_not_for_items" CASCADE;
  DROP TABLE "about_safeguarding_items" CASCADE;
  DROP TABLE "about" CASCADE;
  DROP TABLE "about_locales" CASCADE;
  ALTER TABLE "private_files" ALTER COLUMN "kind" SET DATA TYPE text;
  ALTER TABLE "private_files" ALTER COLUMN "kind" SET DEFAULT 'receipt'::text;
  DROP TYPE "public"."enum_private_files_kind";
  CREATE TYPE "public"."enum_private_files_kind" AS ENUM('receipt', 'paidFile');
  ALTER TABLE "private_files" ALTER COLUMN "kind" SET DEFAULT 'receipt'::"public"."enum_private_files_kind";
  ALTER TABLE "private_files" ALTER COLUMN "kind" SET DATA TYPE "public"."enum_private_files_kind" USING "kind"::"public"."enum_private_files_kind";
  ALTER TABLE "teachers_credentials" ADD CONSTRAINT "teachers_credentials_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."teachers"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "teachers_credentials_order_idx" ON "teachers_credentials" USING btree ("_order");
  CREATE INDEX "teachers_credentials_parent_id_idx" ON "teachers_credentials" USING btree ("_parent_id");
  CREATE INDEX "teachers_credentials_locale_idx" ON "teachers_credentials" USING btree ("_locale");`)
}
