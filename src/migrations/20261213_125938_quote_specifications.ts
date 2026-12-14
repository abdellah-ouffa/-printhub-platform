import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "quote_requests" ADD COLUMN "quantity" numeric;
  ALTER TABLE "quote_requests" ADD COLUMN "preferred_date" varchar;
  ALTER TABLE "quote_requests" ADD CONSTRAINT "quote_requests_quantity_whole" CHECK (
    "quantity" IS NULL OR ("quantity" >= 1 AND "quantity" <= 9007199254740991 AND "quantity" = trunc("quantity"))
  );
  ALTER TABLE "quote_requests" ADD CONSTRAINT "quote_requests_preferred_date_calendar" CHECK (
    "preferred_date" IS NULL OR (
      "preferred_date" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      AND to_char(to_date("preferred_date", 'YYYY-MM-DD'), 'YYYY-MM-DD') = "preferred_date"
    )
  );
  ALTER TABLE "quote_requests" ADD CONSTRAINT "quote_requests_preferred_date_specific" CHECK (
    "preferred_date" IS NULL OR "deadline" IS NOT DISTINCT FROM 'specific'
  );
  ALTER TABLE "quote_requests" ADD CONSTRAINT "quote_requests_specifications_quote_only" CHECK (
    ("quantity" IS NULL AND "preferred_date" IS NULL) OR "kind" = 'quote'
  );`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "quote_requests" DROP CONSTRAINT "quote_requests_specifications_quote_only";
  ALTER TABLE "quote_requests" DROP CONSTRAINT "quote_requests_preferred_date_specific";
  ALTER TABLE "quote_requests" DROP CONSTRAINT "quote_requests_preferred_date_calendar";
  ALTER TABLE "quote_requests" DROP CONSTRAINT "quote_requests_quantity_whole";
  ALTER TABLE "quote_requests" DROP COLUMN "quantity";
  ALTER TABLE "quote_requests" DROP COLUMN "preferred_date";`)
}
