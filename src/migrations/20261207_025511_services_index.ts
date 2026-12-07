import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_services_projects" AS ENUM('shop', 'event', 'brand', 'promote', 'gift');
  CREATE TYPE "public"."enum__services_v_version_projects" AS ENUM('shop', 'event', 'brand', 'promote', 'gift');
  CREATE TABLE "services_projects" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_services_projects",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "services_highlights" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"category_id" integer
  );
  
  CREATE TABLE "services_highlights_locales" (
  	"label" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "_services_v_version_projects" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__services_v_version_projects",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_services_v_version_highlights" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"category_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_services_v_version_highlights_locales" (
  	"label" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  ALTER TABLE "homepage" DROP CONSTRAINT "homepage_services_image_id_media_id_fk";
  
  ALTER TABLE "_homepage_v" DROP CONSTRAINT "_homepage_v_version_services_image_id_media_id_fk";
  
  DROP INDEX "homepage_services_services_image_idx";
  DROP INDEX "_homepage_v_version_services_version_services_image_idx";
  ALTER TABLE "services" ADD COLUMN "second_image_id" integer;
  ALTER TABLE "_services_v" ADD COLUMN "version_second_image_id" integer;
  ALTER TABLE "services_projects" ADD CONSTRAINT "services_projects_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "services_highlights" ADD CONSTRAINT "services_highlights_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "services_highlights" ADD CONSTRAINT "services_highlights_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "services_highlights_locales" ADD CONSTRAINT "services_highlights_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."services_highlights"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_services_v_version_projects" ADD CONSTRAINT "_services_v_version_projects_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_services_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_services_v_version_highlights" ADD CONSTRAINT "_services_v_version_highlights_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_services_v_version_highlights" ADD CONSTRAINT "_services_v_version_highlights_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_services_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_services_v_version_highlights_locales" ADD CONSTRAINT "_services_v_version_highlights_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_services_v_version_highlights"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "services_projects_order_idx" ON "services_projects" USING btree ("order");
  CREATE INDEX "services_projects_parent_idx" ON "services_projects" USING btree ("parent_id");
  CREATE INDEX "services_highlights_order_idx" ON "services_highlights" USING btree ("_order");
  CREATE INDEX "services_highlights_parent_id_idx" ON "services_highlights" USING btree ("_parent_id");
  CREATE INDEX "services_highlights_category_idx" ON "services_highlights" USING btree ("category_id");
  CREATE UNIQUE INDEX "services_highlights_locales_locale_parent_id_unique" ON "services_highlights_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "services_highlights_locales_parent_id_idx" ON "services_highlights_locales" USING btree ("_parent_id");
  CREATE INDEX "_services_v_version_projects_order_idx" ON "_services_v_version_projects" USING btree ("order");
  CREATE INDEX "_services_v_version_projects_parent_idx" ON "_services_v_version_projects" USING btree ("parent_id");
  CREATE INDEX "_services_v_version_highlights_order_idx" ON "_services_v_version_highlights" USING btree ("_order");
  CREATE INDEX "_services_v_version_highlights_parent_id_idx" ON "_services_v_version_highlights" USING btree ("_parent_id");
  CREATE INDEX "_services_v_version_highlights_category_idx" ON "_services_v_version_highlights" USING btree ("category_id");
  CREATE UNIQUE INDEX "_services_v_version_highlights_locales_locale_parent_id_uniq" ON "_services_v_version_highlights_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_services_v_version_highlights_locales_parent_id_idx" ON "_services_v_version_highlights_locales" USING btree ("_parent_id");
  ALTER TABLE "services" ADD CONSTRAINT "services_second_image_id_media_id_fk" FOREIGN KEY ("second_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_services_v" ADD CONSTRAINT "_services_v_version_second_image_id_media_id_fk" FOREIGN KEY ("version_second_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "services_second_image_idx" ON "services" USING btree ("second_image_id");
  CREATE INDEX "_services_v_version_version_second_image_idx" ON "_services_v" USING btree ("version_second_image_id");
  ALTER TABLE "homepage" DROP COLUMN "services_image_id";
  ALTER TABLE "_homepage_v" DROP COLUMN "version_services_image_id";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "services_projects" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "services_highlights" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "services_highlights_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_services_v_version_projects" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_services_v_version_highlights" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_services_v_version_highlights_locales" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "services_projects" CASCADE;
  DROP TABLE "services_highlights" CASCADE;
  DROP TABLE "services_highlights_locales" CASCADE;
  DROP TABLE "_services_v_version_projects" CASCADE;
  DROP TABLE "_services_v_version_highlights" CASCADE;
  DROP TABLE "_services_v_version_highlights_locales" CASCADE;
  ALTER TABLE "services" DROP CONSTRAINT "services_second_image_id_media_id_fk";
  
  ALTER TABLE "_services_v" DROP CONSTRAINT "_services_v_version_second_image_id_media_id_fk";
  
  DROP INDEX "services_second_image_idx";
  DROP INDEX "_services_v_version_version_second_image_idx";
  ALTER TABLE "homepage" ADD COLUMN "services_image_id" integer;
  ALTER TABLE "_homepage_v" ADD COLUMN "version_services_image_id" integer;
  ALTER TABLE "homepage" ADD CONSTRAINT "homepage_services_image_id_media_id_fk" FOREIGN KEY ("services_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_homepage_v" ADD CONSTRAINT "_homepage_v_version_services_image_id_media_id_fk" FOREIGN KEY ("version_services_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "homepage_services_services_image_idx" ON "homepage" USING btree ("services_image_id");
  CREATE INDEX "_homepage_v_version_services_version_services_image_idx" ON "_homepage_v" USING btree ("version_services_image_id");
  ALTER TABLE "services" DROP COLUMN "second_image_id";
  ALTER TABLE "_services_v" DROP COLUMN "version_second_image_id";
  DROP TYPE "public"."enum_services_projects";
  DROP TYPE "public"."enum__services_v_version_projects";`)
}
