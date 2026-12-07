import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_product_families_icon" AS ENUM('promo', 'card', 'leaflet', 'book', 'letter', 'box', 'sticker', 'poster', 'rollup', 'flag', 'panel', 'car', 'window', 'photo', 'gift', 'shirt', 'bag', 'cup', 'sign', 'star');
  CREATE TYPE "public"."enum__product_families_v_version_icon" AS ENUM('promo', 'card', 'leaflet', 'book', 'letter', 'box', 'sticker', 'poster', 'rollup', 'flag', 'panel', 'car', 'window', 'photo', 'gift', 'shirt', 'bag', 'cup', 'sign', 'star');
  ALTER TABLE "product_families" ADD COLUMN "icon" "enum_product_families_icon";
  ALTER TABLE "_product_families_v" ADD COLUMN "version_icon" "enum__product_families_v_version_icon";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "product_families" DROP COLUMN "icon";
  ALTER TABLE "_product_families_v" DROP COLUMN "version_icon";
  DROP TYPE "public"."enum_product_families_icon";
  DROP TYPE "public"."enum__product_families_v_version_icon";`)
}
