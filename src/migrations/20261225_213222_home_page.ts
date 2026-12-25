import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_home_whatsapp_chat_from" AS ENUM('institute', 'visitor');
  CREATE TABLE "home_lesson_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "home_whatsapp_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "home_whatsapp_chat" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"from" "enum_home_whatsapp_chat_from" DEFAULT 'institute' NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "home" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"teacher_teacher_id" uuid,
  	"seo_og_image_id" uuid,
  	"seo_noindex" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "home_locales" (
  	"hero_title" varchar,
  	"hero_lead" varchar,
  	"start_title" varchar,
  	"lesson_title" varchar,
  	"lesson_text" varchar,
  	"lesson_word" varchar,
  	"lesson_mark" varchar,
  	"lesson_gloss" varchar,
  	"lesson_note" varchar,
  	"lesson_you" varchar,
  	"whatsapp_title" varchar,
  	"whatsapp_text" varchar,
  	"whatsapp_call" varchar,
  	"whatsapp_call_time" varchar,
  	"courses_title" varchar,
  	"courses_text" varchar,
  	"teacher_title" varchar,
  	"teacher_text" varchar,
  	"teacher_ask" varchar,
  	"teacher_ask_message" varchar,
  	"progress_title" varchar,
  	"progress_text" varchar,
  	"pricing_title" varchar,
  	"pricing_text" varchar,
  	"testimonials_title" varchar,
  	"faq_title" varchar,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" uuid NOT NULL
  );
  
  CREATE TABLE "home_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"courses_id" uuid,
  	"faqs_id" uuid
  );
  
  ALTER TABLE "courses_locales" ADD COLUMN "for_whom" varchar;
  ALTER TABLE "_courses_v_locales" ADD COLUMN "version_for_whom" varchar;
  ALTER TABLE "subjects" ADD COLUMN "arch_word" varchar;
  ALTER TABLE "subjects_locales" ADD COLUMN "card_link" varchar;
  ALTER TABLE "packages_locales" ADD COLUMN "tagline" varchar;
  ALTER TABLE "home_lesson_steps" ADD CONSTRAINT "home_lesson_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_whatsapp_steps" ADD CONSTRAINT "home_whatsapp_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_whatsapp_chat" ADD CONSTRAINT "home_whatsapp_chat_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home" ADD CONSTRAINT "home_teacher_teacher_id_teachers_id_fk" FOREIGN KEY ("teacher_teacher_id") REFERENCES "public"."teachers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home" ADD CONSTRAINT "home_seo_og_image_id_media_id_fk" FOREIGN KEY ("seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_locales" ADD CONSTRAINT "home_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_rels" ADD CONSTRAINT "home_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."home"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_rels" ADD CONSTRAINT "home_rels_courses_fk" FOREIGN KEY ("courses_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_rels" ADD CONSTRAINT "home_rels_faqs_fk" FOREIGN KEY ("faqs_id") REFERENCES "public"."faqs"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "home_lesson_steps_order_idx" ON "home_lesson_steps" USING btree ("_order");
  CREATE INDEX "home_lesson_steps_parent_id_idx" ON "home_lesson_steps" USING btree ("_parent_id");
  CREATE INDEX "home_lesson_steps_locale_idx" ON "home_lesson_steps" USING btree ("_locale");
  CREATE INDEX "home_whatsapp_steps_order_idx" ON "home_whatsapp_steps" USING btree ("_order");
  CREATE INDEX "home_whatsapp_steps_parent_id_idx" ON "home_whatsapp_steps" USING btree ("_parent_id");
  CREATE INDEX "home_whatsapp_steps_locale_idx" ON "home_whatsapp_steps" USING btree ("_locale");
  CREATE INDEX "home_whatsapp_chat_order_idx" ON "home_whatsapp_chat" USING btree ("_order");
  CREATE INDEX "home_whatsapp_chat_parent_id_idx" ON "home_whatsapp_chat" USING btree ("_parent_id");
  CREATE INDEX "home_whatsapp_chat_locale_idx" ON "home_whatsapp_chat" USING btree ("_locale");
  CREATE INDEX "home_teacher_teacher_teacher_idx" ON "home" USING btree ("teacher_teacher_id");
  CREATE INDEX "home_seo_seo_og_image_idx" ON "home" USING btree ("seo_og_image_id");
  CREATE UNIQUE INDEX "home_locales_locale_parent_id_unique" ON "home_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "home_locales_parent_id_idx" ON "home_locales" USING btree ("_parent_id");
  CREATE INDEX "home_rels_order_idx" ON "home_rels" USING btree ("order");
  CREATE INDEX "home_rels_parent_idx" ON "home_rels" USING btree ("parent_id");
  CREATE INDEX "home_rels_path_idx" ON "home_rels" USING btree ("path");
  CREATE INDEX "home_rels_courses_id_idx" ON "home_rels" USING btree ("courses_id");
  CREATE INDEX "home_rels_faqs_id_idx" ON "home_rels" USING btree ("faqs_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "home_lesson_steps" CASCADE;
  DROP TABLE "home_whatsapp_steps" CASCADE;
  DROP TABLE "home_whatsapp_chat" CASCADE;
  DROP TABLE "home" CASCADE;
  DROP TABLE "home_locales" CASCADE;
  DROP TABLE "home_rels" CASCADE;
  ALTER TABLE "courses_locales" DROP COLUMN "for_whom";
  ALTER TABLE "_courses_v_locales" DROP COLUMN "version_for_whom";
  ALTER TABLE "subjects" DROP COLUMN "arch_word";
  ALTER TABLE "subjects_locales" DROP COLUMN "card_link";
  ALTER TABLE "packages_locales" DROP COLUMN "tagline";
  DROP TYPE "public"."enum_home_whatsapp_chat_from";`)
}
