import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_product_families_visibility" AS ENUM('visible', 'hidden', 'archived');
  CREATE TYPE "public"."enum_product_families_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__product_families_v_version_visibility" AS ENUM('visible', 'hidden', 'archived');
  CREATE TYPE "public"."enum__product_families_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__product_families_v_published_locale" AS ENUM('fr', 'ar', 'en');
  CREATE TABLE "family_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer
  );
  
  CREATE TABLE "family_items_locales" (
  	"label" varchar,
  	"badge" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "family_groups" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "family_groups_locales" (
  	"title" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "product_families" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_order" varchar,
  	"image_id" integer,
  	"visibility" "enum_product_families_visibility" DEFAULT 'visible',
  	"is_demo" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_product_families_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "product_families_locales" (
  	"title" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "product_families_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer,
  	"services_id" integer
  );
  
  CREATE TABLE "_family_items_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_family_items_v_locales" (
  	"label" varchar,
  	"badge" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_family_groups_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_family_groups_v_locales" (
  	"title" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_product_families_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version__order" varchar,
  	"version_image_id" integer,
  	"version_visibility" "enum__product_families_v_version_visibility" DEFAULT 'visible',
  	"version_is_demo" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__product_families_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__product_families_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_product_families_v_locales" (
  	"version_title" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_product_families_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer,
  	"services_id" integer
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "product_families_id" integer;
  ALTER TABLE "family_items" ADD CONSTRAINT "family_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "family_items" ADD CONSTRAINT "family_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."family_groups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "family_items_locales" ADD CONSTRAINT "family_items_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."family_items"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "family_groups" ADD CONSTRAINT "family_groups_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."product_families"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "family_groups_locales" ADD CONSTRAINT "family_groups_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."family_groups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "product_families" ADD CONSTRAINT "product_families_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "product_families_locales" ADD CONSTRAINT "product_families_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."product_families"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "product_families_rels" ADD CONSTRAINT "product_families_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."product_families"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "product_families_rels" ADD CONSTRAINT "product_families_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "product_families_rels" ADD CONSTRAINT "product_families_rels_services_fk" FOREIGN KEY ("services_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_family_items_v" ADD CONSTRAINT "_family_items_v_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_family_items_v" ADD CONSTRAINT "_family_items_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_family_groups_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_family_items_v_locales" ADD CONSTRAINT "_family_items_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_family_items_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_family_groups_v" ADD CONSTRAINT "_family_groups_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_product_families_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_family_groups_v_locales" ADD CONSTRAINT "_family_groups_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_family_groups_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_product_families_v" ADD CONSTRAINT "_product_families_v_parent_id_product_families_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."product_families"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_product_families_v" ADD CONSTRAINT "_product_families_v_version_image_id_media_id_fk" FOREIGN KEY ("version_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_product_families_v_locales" ADD CONSTRAINT "_product_families_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_product_families_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_product_families_v_rels" ADD CONSTRAINT "_product_families_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_product_families_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_product_families_v_rels" ADD CONSTRAINT "_product_families_v_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_product_families_v_rels" ADD CONSTRAINT "_product_families_v_rels_services_fk" FOREIGN KEY ("services_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "family_items_order_idx" ON "family_items" USING btree ("_order");
  CREATE INDEX "family_items_parent_id_idx" ON "family_items" USING btree ("_parent_id");
  CREATE INDEX "family_items_image_idx" ON "family_items" USING btree ("image_id");
  CREATE UNIQUE INDEX "family_items_locales_locale_parent_id_unique" ON "family_items_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "family_items_locales_parent_id_idx" ON "family_items_locales" USING btree ("_parent_id");
  CREATE INDEX "family_groups_order_idx" ON "family_groups" USING btree ("_order");
  CREATE INDEX "family_groups_parent_id_idx" ON "family_groups" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "family_groups_locales_locale_parent_id_unique" ON "family_groups_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "family_groups_locales_parent_id_idx" ON "family_groups_locales" USING btree ("_parent_id");
  CREATE INDEX "product_families__order_idx" ON "product_families" USING btree ("_order");
  CREATE INDEX "product_families_image_idx" ON "product_families" USING btree ("image_id");
  CREATE INDEX "product_families_visibility_idx" ON "product_families" USING btree ("visibility");
  CREATE INDEX "product_families_is_demo_idx" ON "product_families" USING btree ("is_demo");
  CREATE INDEX "product_families_updated_at_idx" ON "product_families" USING btree ("updated_at");
  CREATE INDEX "product_families_created_at_idx" ON "product_families" USING btree ("created_at");
  CREATE INDEX "product_families__status_idx" ON "product_families" USING btree ("_status");
  CREATE UNIQUE INDEX "product_families_locales_locale_parent_id_unique" ON "product_families_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "product_families_locales_parent_id_idx" ON "product_families_locales" USING btree ("_parent_id");
  CREATE INDEX "product_families_rels_order_idx" ON "product_families_rels" USING btree ("order");
  CREATE INDEX "product_families_rels_parent_idx" ON "product_families_rels" USING btree ("parent_id");
  CREATE INDEX "product_families_rels_path_idx" ON "product_families_rels" USING btree ("path");
  CREATE INDEX "product_families_rels_categories_id_idx" ON "product_families_rels" USING btree ("categories_id");
  CREATE INDEX "product_families_rels_services_id_idx" ON "product_families_rels" USING btree ("services_id");
  CREATE INDEX "_family_items_v_order_idx" ON "_family_items_v" USING btree ("_order");
  CREATE INDEX "_family_items_v_parent_id_idx" ON "_family_items_v" USING btree ("_parent_id");
  CREATE INDEX "_family_items_v_image_idx" ON "_family_items_v" USING btree ("image_id");
  CREATE UNIQUE INDEX "_family_items_v_locales_locale_parent_id_unique" ON "_family_items_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_family_items_v_locales_parent_id_idx" ON "_family_items_v_locales" USING btree ("_parent_id");
  CREATE INDEX "_family_groups_v_order_idx" ON "_family_groups_v" USING btree ("_order");
  CREATE INDEX "_family_groups_v_parent_id_idx" ON "_family_groups_v" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_family_groups_v_locales_locale_parent_id_unique" ON "_family_groups_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_family_groups_v_locales_parent_id_idx" ON "_family_groups_v_locales" USING btree ("_parent_id");
  CREATE INDEX "_product_families_v_parent_idx" ON "_product_families_v" USING btree ("parent_id");
  CREATE INDEX "_product_families_v_version_version__order_idx" ON "_product_families_v" USING btree ("version__order");
  CREATE INDEX "_product_families_v_version_version_image_idx" ON "_product_families_v" USING btree ("version_image_id");
  CREATE INDEX "_product_families_v_version_version_visibility_idx" ON "_product_families_v" USING btree ("version_visibility");
  CREATE INDEX "_product_families_v_version_version_is_demo_idx" ON "_product_families_v" USING btree ("version_is_demo");
  CREATE INDEX "_product_families_v_version_version_updated_at_idx" ON "_product_families_v" USING btree ("version_updated_at");
  CREATE INDEX "_product_families_v_version_version_created_at_idx" ON "_product_families_v" USING btree ("version_created_at");
  CREATE INDEX "_product_families_v_version_version__status_idx" ON "_product_families_v" USING btree ("version__status");
  CREATE INDEX "_product_families_v_created_at_idx" ON "_product_families_v" USING btree ("created_at");
  CREATE INDEX "_product_families_v_updated_at_idx" ON "_product_families_v" USING btree ("updated_at");
  CREATE INDEX "_product_families_v_snapshot_idx" ON "_product_families_v" USING btree ("snapshot");
  CREATE INDEX "_product_families_v_published_locale_idx" ON "_product_families_v" USING btree ("published_locale");
  CREATE INDEX "_product_families_v_latest_idx" ON "_product_families_v" USING btree ("latest");
  CREATE UNIQUE INDEX "_product_families_v_locales_locale_parent_id_unique" ON "_product_families_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_product_families_v_locales_parent_id_idx" ON "_product_families_v_locales" USING btree ("_parent_id");
  CREATE INDEX "_product_families_v_rels_order_idx" ON "_product_families_v_rels" USING btree ("order");
  CREATE INDEX "_product_families_v_rels_parent_idx" ON "_product_families_v_rels" USING btree ("parent_id");
  CREATE INDEX "_product_families_v_rels_path_idx" ON "_product_families_v_rels" USING btree ("path");
  CREATE INDEX "_product_families_v_rels_categories_id_idx" ON "_product_families_v_rels" USING btree ("categories_id");
  CREATE INDEX "_product_families_v_rels_services_id_idx" ON "_product_families_v_rels" USING btree ("services_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_product_families_fk" FOREIGN KEY ("product_families_id") REFERENCES "public"."product_families"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_product_families_id_idx" ON "payload_locked_documents_rels" USING btree ("product_families_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "family_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "family_items_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "family_groups" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "family_groups_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "product_families" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "product_families_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "product_families_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_family_items_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_family_items_v_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_family_groups_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_family_groups_v_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_product_families_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_product_families_v_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_product_families_v_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "family_items" CASCADE;
  DROP TABLE "family_items_locales" CASCADE;
  DROP TABLE "family_groups" CASCADE;
  DROP TABLE "family_groups_locales" CASCADE;
  DROP TABLE "product_families" CASCADE;
  DROP TABLE "product_families_locales" CASCADE;
  DROP TABLE "product_families_rels" CASCADE;
  DROP TABLE "_family_items_v" CASCADE;
  DROP TABLE "_family_items_v_locales" CASCADE;
  DROP TABLE "_family_groups_v" CASCADE;
  DROP TABLE "_family_groups_v_locales" CASCADE;
  DROP TABLE "_product_families_v" CASCADE;
  DROP TABLE "_product_families_v_locales" CASCADE;
  DROP TABLE "_product_families_v_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_product_families_fk";
  
  DROP INDEX "payload_locked_documents_rels_product_families_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "product_families_id";
  DROP TYPE "public"."enum_product_families_visibility";
  DROP TYPE "public"."enum_product_families_status";
  DROP TYPE "public"."enum__product_families_v_version_visibility";
  DROP TYPE "public"."enum__product_families_v_version_status";
  DROP TYPE "public"."enum__product_families_v_published_locale";`)
}
