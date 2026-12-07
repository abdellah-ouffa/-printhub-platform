import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "offers" ADD COLUMN "claims_approved" boolean DEFAULT false;
  ALTER TABLE "offers_locales" ADD COLUMN "conditions" varchar;
  ALTER TABLE "_offers_v" ADD COLUMN "version_claims_approved" boolean DEFAULT false;
  ALTER TABLE "_offers_v_locales" ADD COLUMN "version_conditions" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "offers" DROP COLUMN "claims_approved";
  ALTER TABLE "offers_locales" DROP COLUMN "conditions";
  ALTER TABLE "_offers_v" DROP COLUMN "version_claims_approved";
  ALTER TABLE "_offers_v_locales" DROP COLUMN "version_conditions";`)
}
