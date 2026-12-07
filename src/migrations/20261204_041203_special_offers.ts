import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_offers_startsat_tz" AS ENUM('Africa/Casablanca');
  CREATE TYPE "public"."enum_offers_endsat_tz" AS ENUM('Africa/Casablanca');
  CREATE TYPE "public"."enum_offers_visibility" AS ENUM('visible', 'hidden', 'archived');
  CREATE TYPE "public"."enum_offers_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__offers_v_version_startsat_tz" AS ENUM('Africa/Casablanca');
  CREATE TYPE "public"."enum__offers_v_version_endsat_tz" AS ENUM('Africa/Casablanca');
  CREATE TYPE "public"."enum__offers_v_version_visibility" AS ENUM('visible', 'hidden', 'archived');
  CREATE TYPE "public"."enum__offers_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__offers_v_published_locale" AS ENUM('fr', 'ar', 'en');
  ALTER TYPE "public"."enum_homepage_sections_section" ADD VALUE 'offers' BEFORE 'clients';
  ALTER TYPE "public"."enum__homepage_v_version_sections_section" ADD VALUE 'offers' BEFORE 'clients';
  CREATE TABLE "offers" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_order" varchar,
  	"image_id" integer,
  	"starts_at" timestamp(3) with time zone,
  	"startsat_tz" "enum_offers_startsat_tz" DEFAULT 'Africa/Casablanca',
  	"ends_at" timestamp(3) with time zone,
  	"endsat_tz" "enum_offers_endsat_tz" DEFAULT 'Africa/Casablanca',
  	"visibility" "enum_offers_visibility" DEFAULT 'visible',
  	"is_demo" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_offers_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "offers_locales" (
  	"title" varchar,
  	"badge" varchar,
  	"description" varchar,
  	"price" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "offers_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer,
  	"services_id" integer
  );
  
  CREATE TABLE "_offers_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version__order" varchar,
  	"version_image_id" integer,
  	"version_starts_at" timestamp(3) with time zone,
  	"version_startsat_tz" "enum__offers_v_version_startsat_tz" DEFAULT 'Africa/Casablanca',
  	"version_ends_at" timestamp(3) with time zone,
  	"version_endsat_tz" "enum__offers_v_version_endsat_tz" DEFAULT 'Africa/Casablanca',
  	"version_visibility" "enum__offers_v_version_visibility" DEFAULT 'visible',
  	"version_is_demo" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__offers_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__offers_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_offers_v_locales" (
  	"version_title" varchar,
  	"version_badge" varchar,
  	"version_description" varchar,
  	"version_price" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_offers_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer,
  	"services_id" integer
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "offers_id" integer;
  ALTER TABLE "homepage_locales" ADD COLUMN "offers_kicker" varchar;
  ALTER TABLE "homepage_locales" ADD COLUMN "offers_title" varchar;
  ALTER TABLE "homepage_locales" ADD COLUMN "offers_accent" varchar;
  ALTER TABLE "homepage_locales" ADD COLUMN "offers_intro" varchar;
  ALTER TABLE "_homepage_v_locales" ADD COLUMN "version_offers_kicker" varchar;
  ALTER TABLE "_homepage_v_locales" ADD COLUMN "version_offers_title" varchar;
  ALTER TABLE "_homepage_v_locales" ADD COLUMN "version_offers_accent" varchar;
  ALTER TABLE "_homepage_v_locales" ADD COLUMN "version_offers_intro" varchar;
  ALTER TABLE "offers" ADD CONSTRAINT "offers_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "offers_locales" ADD CONSTRAINT "offers_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."offers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "offers_rels" ADD CONSTRAINT "offers_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."offers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "offers_rels" ADD CONSTRAINT "offers_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "offers_rels" ADD CONSTRAINT "offers_rels_services_fk" FOREIGN KEY ("services_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_offers_v" ADD CONSTRAINT "_offers_v_parent_id_offers_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."offers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_offers_v" ADD CONSTRAINT "_offers_v_version_image_id_media_id_fk" FOREIGN KEY ("version_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_offers_v_locales" ADD CONSTRAINT "_offers_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_offers_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_offers_v_rels" ADD CONSTRAINT "_offers_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_offers_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_offers_v_rels" ADD CONSTRAINT "_offers_v_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_offers_v_rels" ADD CONSTRAINT "_offers_v_rels_services_fk" FOREIGN KEY ("services_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "offers__order_idx" ON "offers" USING btree ("_order");
  CREATE INDEX "offers_image_idx" ON "offers" USING btree ("image_id");
  CREATE INDEX "offers_starts_at_idx" ON "offers" USING btree ("starts_at");
  CREATE INDEX "offers_ends_at_idx" ON "offers" USING btree ("ends_at");
  CREATE INDEX "offers_visibility_idx" ON "offers" USING btree ("visibility");
  CREATE INDEX "offers_is_demo_idx" ON "offers" USING btree ("is_demo");
  CREATE INDEX "offers_updated_at_idx" ON "offers" USING btree ("updated_at");
  CREATE INDEX "offers_created_at_idx" ON "offers" USING btree ("created_at");
  CREATE INDEX "offers__status_idx" ON "offers" USING btree ("_status");
  CREATE UNIQUE INDEX "offers_locales_locale_parent_id_unique" ON "offers_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "offers_locales_parent_id_idx" ON "offers_locales" USING btree ("_parent_id");
  CREATE INDEX "offers_rels_order_idx" ON "offers_rels" USING btree ("order");
  CREATE INDEX "offers_rels_parent_idx" ON "offers_rels" USING btree ("parent_id");
  CREATE INDEX "offers_rels_path_idx" ON "offers_rels" USING btree ("path");
  CREATE INDEX "offers_rels_categories_id_idx" ON "offers_rels" USING btree ("categories_id");
  CREATE INDEX "offers_rels_services_id_idx" ON "offers_rels" USING btree ("services_id");
  CREATE INDEX "_offers_v_parent_idx" ON "_offers_v" USING btree ("parent_id");
  CREATE INDEX "_offers_v_version_version__order_idx" ON "_offers_v" USING btree ("version__order");
  CREATE INDEX "_offers_v_version_version_image_idx" ON "_offers_v" USING btree ("version_image_id");
  CREATE INDEX "_offers_v_version_version_starts_at_idx" ON "_offers_v" USING btree ("version_starts_at");
  CREATE INDEX "_offers_v_version_version_ends_at_idx" ON "_offers_v" USING btree ("version_ends_at");
  CREATE INDEX "_offers_v_version_version_visibility_idx" ON "_offers_v" USING btree ("version_visibility");
  CREATE INDEX "_offers_v_version_version_is_demo_idx" ON "_offers_v" USING btree ("version_is_demo");
  CREATE INDEX "_offers_v_version_version_updated_at_idx" ON "_offers_v" USING btree ("version_updated_at");
  CREATE INDEX "_offers_v_version_version_created_at_idx" ON "_offers_v" USING btree ("version_created_at");
  CREATE INDEX "_offers_v_version_version__status_idx" ON "_offers_v" USING btree ("version__status");
  CREATE INDEX "_offers_v_created_at_idx" ON "_offers_v" USING btree ("created_at");
  CREATE INDEX "_offers_v_updated_at_idx" ON "_offers_v" USING btree ("updated_at");
  CREATE INDEX "_offers_v_snapshot_idx" ON "_offers_v" USING btree ("snapshot");
  CREATE INDEX "_offers_v_published_locale_idx" ON "_offers_v" USING btree ("published_locale");
  CREATE INDEX "_offers_v_latest_idx" ON "_offers_v" USING btree ("latest");
  CREATE UNIQUE INDEX "_offers_v_locales_locale_parent_id_unique" ON "_offers_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_offers_v_locales_parent_id_idx" ON "_offers_v_locales" USING btree ("_parent_id");
  CREATE INDEX "_offers_v_rels_order_idx" ON "_offers_v_rels" USING btree ("order");
  CREATE INDEX "_offers_v_rels_parent_idx" ON "_offers_v_rels" USING btree ("parent_id");
  CREATE INDEX "_offers_v_rels_path_idx" ON "_offers_v_rels" USING btree ("path");
  CREATE INDEX "_offers_v_rels_categories_id_idx" ON "_offers_v_rels" USING btree ("categories_id");
  CREATE INDEX "_offers_v_rels_services_id_idx" ON "_offers_v_rels" USING btree ("services_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_offers_fk" FOREIGN KEY ("offers_id") REFERENCES "public"."offers"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_offers_id_idx" ON "payload_locked_documents_rels" USING btree ("offers_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "offers" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "offers_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "offers_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_offers_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_offers_v_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_offers_v_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "offers" CASCADE;
  DROP TABLE "offers_locales" CASCADE;
  DROP TABLE "offers_rels" CASCADE;
  DROP TABLE "_offers_v" CASCADE;
  DROP TABLE "_offers_v_locales" CASCADE;
  DROP TABLE "_offers_v_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_offers_fk";
  
  ALTER TABLE "homepage_sections" ALTER COLUMN "section" SET DATA TYPE text;
  DROP TYPE "public"."enum_homepage_sections_section";
  CREATE TYPE "public"."enum_homepage_sections_section" AS ENUM('campaigns', 'services', 'catalogue', 'clients', 'method', 'news', 'quote', 'contact');
  ALTER TABLE "homepage_sections" ALTER COLUMN "section" SET DATA TYPE "public"."enum_homepage_sections_section" USING "section"::"public"."enum_homepage_sections_section";
  ALTER TABLE "_homepage_v_version_sections" ALTER COLUMN "section" SET DATA TYPE text;
  DROP TYPE "public"."enum__homepage_v_version_sections_section";
  CREATE TYPE "public"."enum__homepage_v_version_sections_section" AS ENUM('campaigns', 'services', 'catalogue', 'clients', 'method', 'news', 'quote', 'contact');
  ALTER TABLE "_homepage_v_version_sections" ALTER COLUMN "section" SET DATA TYPE "public"."enum__homepage_v_version_sections_section" USING "section"::"public"."enum__homepage_v_version_sections_section";
  DROP INDEX "payload_locked_documents_rels_offers_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "offers_id";
  ALTER TABLE "homepage_locales" DROP COLUMN "offers_kicker";
  ALTER TABLE "homepage_locales" DROP COLUMN "offers_title";
  ALTER TABLE "homepage_locales" DROP COLUMN "offers_accent";
  ALTER TABLE "homepage_locales" DROP COLUMN "offers_intro";
  ALTER TABLE "_homepage_v_locales" DROP COLUMN "version_offers_kicker";
  ALTER TABLE "_homepage_v_locales" DROP COLUMN "version_offers_title";
  ALTER TABLE "_homepage_v_locales" DROP COLUMN "version_offers_accent";
  ALTER TABLE "_homepage_v_locales" DROP COLUMN "version_offers_intro";
  DROP TYPE "public"."enum_offers_startsat_tz";
  DROP TYPE "public"."enum_offers_endsat_tz";
  DROP TYPE "public"."enum_offers_visibility";
  DROP TYPE "public"."enum_offers_status";
  DROP TYPE "public"."enum__offers_v_version_startsat_tz";
  DROP TYPE "public"."enum__offers_v_version_endsat_tz";
  DROP TYPE "public"."enum__offers_v_version_visibility";
  DROP TYPE "public"."enum__offers_v_version_status";
  DROP TYPE "public"."enum__offers_v_published_locale";`)
}
