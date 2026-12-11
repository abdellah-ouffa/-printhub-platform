import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_quote_requests_kind" AS ENUM('contact', 'quote', 'unclassified');
  ALTER TABLE "quote_requests" ADD COLUMN "kind" "enum_quote_requests_kind" DEFAULT 'unclassified' NOT NULL;
  UPDATE "quote_requests" SET "kind" = 'quote'
  WHERE "category_id" IS NOT NULL
    OR "image_id" IS NOT NULL
    OR btrim(coalesce("dimensions", '')) <> ''
    OR "deadline" IN ('two-weeks', 'one-month', 'specific');
  ALTER TABLE "quote_requests" ALTER COLUMN "kind" DROP DEFAULT;
  ALTER TABLE "quote_requests" ADD COLUMN "classified_by_id" integer;
  ALTER TABLE "quote_requests" ADD COLUMN "classified_at" timestamp(3) with time zone;
  ALTER TABLE "quote_requests" ADD CONSTRAINT "quote_requests_classified_by_id_users_id_fk" FOREIGN KEY ("classified_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "quote_requests_kind_idx" ON "quote_requests" USING btree ("kind");
  CREATE INDEX "quote_requests_classified_by_idx" ON "quote_requests" USING btree ("classified_by_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "quote_requests" DROP CONSTRAINT "quote_requests_classified_by_id_users_id_fk";

  DROP INDEX "quote_requests_kind_idx";
  DROP INDEX "quote_requests_classified_by_idx";
  ALTER TABLE "quote_requests" DROP COLUMN "kind";
  ALTER TABLE "quote_requests" DROP COLUMN "classified_by_id";
  ALTER TABLE "quote_requests" DROP COLUMN "classified_at";
  DROP TYPE "public"."enum_quote_requests_kind";`)
}
