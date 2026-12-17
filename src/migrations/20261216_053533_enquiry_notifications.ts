import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_notification_settings_locale" AS ENUM('fr', 'ar', 'en');
  CREATE TABLE "notification_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"enabled" boolean DEFAULT false,
  	"locale" "enum_notification_settings_locale" DEFAULT 'fr' NOT NULL,
  	"quote_recipients" varchar,
  	"contact_recipients" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  CREATE TABLE "notification_events" (
  	"id" bigserial PRIMARY KEY NOT NULL,
  	"event_key" varchar(120) NOT NULL UNIQUE,
  	"quote_request_id" integer REFERENCES "public"."quote_requests"("id") ON DELETE SET NULL,
  	"kind" varchar(20) NOT NULL CHECK ("kind" IN ('contact', 'quote')),
  	"routing" varchar(20) NOT NULL CHECK ("routing" IN ('routed', 'disabled', 'unrouted')),
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  CREATE INDEX "notification_events_quote_request_idx" ON "notification_events" USING btree ("quote_request_id");
  CREATE TABLE "notification_deliveries" (
  	"id" bigserial PRIMARY KEY NOT NULL,
  	"event_id" bigint NOT NULL REFERENCES "public"."notification_events"("id") ON DELETE CASCADE,
  	"recipient" varchar(254) NOT NULL,
  	"status" varchar(20) NOT NULL CHECK ("status" IN ('queued', 'processing', 'sending', 'accepted', 'retry', 'failed', 'blocked', 'held', 'cancelled')),
  	"attempts" integer DEFAULT 0 NOT NULL CHECK ("attempts" >= 0),
  	"quota_waits" integer DEFAULT 0 NOT NULL CHECK ("quota_waits" >= 0),
  	"next_attempt_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"lease_owner" uuid,
  	"lease_expires_at" timestamp(3) with time zone,
  	"last_error" varchar(40),
  	"message_id" varchar(200),
  	"accepted_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	CONSTRAINT "notification_deliveries_event_recipient_unique" UNIQUE ("event_id", "recipient"),
  	CONSTRAINT "notification_deliveries_lease_check" CHECK (("status" IN ('processing', 'sending')) = ("lease_owner" IS NOT NULL AND "lease_expires_at" IS NOT NULL))
  );
  CREATE INDEX "notification_deliveries_due_idx" ON "notification_deliveries" USING btree ("next_attempt_at", "id") WHERE "status" IN ('queued', 'retry');
  CREATE INDEX "notification_deliveries_lease_idx" ON "notification_deliveries" USING btree ("lease_expires_at") WHERE "status" IN ('processing', 'sending');
  CREATE TABLE "notification_audit" (
  	"id" bigserial PRIMARY KEY NOT NULL,
  	"event_id" bigint NOT NULL REFERENCES "public"."notification_events"("id") ON DELETE CASCADE,
  	"user_id" integer REFERENCES "public"."users"("id") ON DELETE SET NULL,
  	"action" varchar(40) NOT NULL,
  	"affected" integer NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  CREATE INDEX "notification_audit_event_idx" ON "notification_audit" USING btree ("event_id");
  CREATE TABLE "mail_budget_reservations" (
  	"id" bigserial PRIMARY KEY NOT NULL,
  	"reserved_at" timestamp(3) with time zone NOT NULL,
  	"purpose" varchar(40) NOT NULL
  );
  CREATE INDEX "mail_budget_reservations_reserved_at_idx" ON "mail_budget_reservations" USING btree ("reserved_at");
  CREATE TABLE "mail_provider_holds" (
  	"id" bigserial PRIMARY KEY NOT NULL,
  	"held_from" timestamp(3) with time zone NOT NULL,
  	"held_until" timestamp(3) with time zone NOT NULL CHECK ("held_until" > "held_from"),
  	"reason" varchar(40) NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  CREATE INDEX "mail_provider_holds_held_until_idx" ON "mail_provider_holds" USING btree ("held_until");
  `)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "mail_provider_holds";
  DROP TABLE "mail_budget_reservations";
  DROP TABLE "notification_audit";
  DROP TABLE "notification_deliveries";
  DROP TABLE "notification_events";
  DROP TABLE "notification_settings" CASCADE;
  DROP TYPE "public"."enum_notification_settings_locale";`)
}
