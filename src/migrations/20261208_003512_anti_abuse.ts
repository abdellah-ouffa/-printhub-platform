import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "customers" DROP COLUMN "login_attempts";
  ALTER TABLE "customers" DROP COLUMN "lock_until";
  ALTER TABLE "users" DROP COLUMN "login_attempts";
  ALTER TABLE "users" DROP COLUMN "lock_until";
  CREATE TABLE "security_rate_limits" (
  	"bucket" varchar(160) PRIMARY KEY NOT NULL,
  	"window_start" timestamp(3) with time zone NOT NULL,
  	"current_hits" integer NOT NULL,
  	"previous_hits" integer NOT NULL,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  CREATE INDEX "security_rate_limits_expires_at_idx" ON "security_rate_limits" USING btree ("expires_at");
  CREATE TABLE "security_form_tokens" (
  	"token_id" varchar(64) PRIMARY KEY NOT NULL,
  	"request_key" varchar(64),
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  CREATE INDEX "security_form_tokens_expires_at_idx" ON "security_form_tokens" USING btree ("expires_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "security_form_tokens";
  DROP TABLE "security_rate_limits";
   ALTER TABLE "customers" ADD COLUMN "login_attempts" numeric DEFAULT 0;
  ALTER TABLE "customers" ADD COLUMN "lock_until" timestamp(3) with time zone;
  ALTER TABLE "users" ADD COLUMN "login_attempts" numeric DEFAULT 0;
  ALTER TABLE "users" ADD COLUMN "lock_until" timestamp(3) with time zone;`)
}
