import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TABLE "notification_worker_heartbeats" (
  	"worker_id" uuid PRIMARY KEY NOT NULL,
  	"mode" varchar(10) NOT NULL CHECK ("mode" IN ('smtp', 'catcher')),
  	"started_at" timestamp(3) with time zone NOT NULL,
  	"seen_at" timestamp(3) with time zone NOT NULL CHECK ("seen_at" >= "started_at")
  );
  CREATE INDEX "notification_worker_heartbeats_seen_at_idx" ON "notification_worker_heartbeats" USING btree ("seen_at");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP TABLE "notification_worker_heartbeats";`)
}
