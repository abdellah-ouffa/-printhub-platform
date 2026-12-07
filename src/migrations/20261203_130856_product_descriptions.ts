import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "family_items_locales" ADD COLUMN "description" varchar;
  ALTER TABLE "_family_items_v_locales" ADD COLUMN "description" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "family_items_locales" DROP COLUMN "description";
  ALTER TABLE "_family_items_v_locales" DROP COLUMN "description";`)
}
