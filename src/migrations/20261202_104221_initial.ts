import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."_locales" AS ENUM('fr', 'ar', 'en');
  CREATE TYPE "public"."enum_categories_visibility" AS ENUM('visible', 'hidden', 'archived');
  CREATE TYPE "public"."enum_categories_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__categories_v_version_visibility" AS ENUM('visible', 'hidden', 'archived');
  CREATE TYPE "public"."enum__categories_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__categories_v_published_locale" AS ENUM('fr', 'ar', 'en');
  CREATE TYPE "public"."enum_services_visibility" AS ENUM('visible', 'hidden', 'archived');
  CREATE TYPE "public"."enum_services_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__services_v_version_visibility" AS ENUM('visible', 'hidden', 'archived');
  CREATE TYPE "public"."enum__services_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__services_v_published_locale" AS ENUM('fr', 'ar', 'en');
  CREATE TYPE "public"."enum_articles_visibility" AS ENUM('visible', 'hidden', 'archived');
  CREATE TYPE "public"."enum_articles_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__articles_v_version_visibility" AS ENUM('visible', 'hidden', 'archived');
  CREATE TYPE "public"."enum__articles_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__articles_v_published_locale" AS ENUM('fr', 'ar', 'en');
  CREATE TYPE "public"."enum_campaigns_type" AS ENUM('collection', 'service', 'news', 'promotion');
  CREATE TYPE "public"."enum_campaigns_destination_kind" AS ENUM('quote', 'catalogue', 'page');
  CREATE TYPE "public"."enum_campaigns_startsat_tz" AS ENUM('Africa/Casablanca');
  CREATE TYPE "public"."enum_campaigns_endsat_tz" AS ENUM('Africa/Casablanca');
  CREATE TYPE "public"."enum_campaigns_visibility" AS ENUM('visible', 'hidden', 'archived');
  CREATE TYPE "public"."enum_campaigns_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__campaigns_v_version_type" AS ENUM('collection', 'service', 'news', 'promotion');
  CREATE TYPE "public"."enum__campaigns_v_version_destination_kind" AS ENUM('quote', 'catalogue', 'page');
  CREATE TYPE "public"."enum__campaigns_v_version_startsat_tz" AS ENUM('Africa/Casablanca');
  CREATE TYPE "public"."enum__campaigns_v_version_endsat_tz" AS ENUM('Africa/Casablanca');
  CREATE TYPE "public"."enum__campaigns_v_version_visibility" AS ENUM('visible', 'hidden', 'archived');
  CREATE TYPE "public"."enum__campaigns_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__campaigns_v_published_locale" AS ENUM('fr', 'ar', 'en');
  CREATE TYPE "public"."enum_announcements_startsat_tz" AS ENUM('Africa/Casablanca');
  CREATE TYPE "public"."enum_announcements_endsat_tz" AS ENUM('Africa/Casablanca');
  CREATE TYPE "public"."enum_announcements_visibility" AS ENUM('visible', 'hidden', 'archived');
  CREATE TYPE "public"."enum_announcements_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__announcements_v_version_startsat_tz" AS ENUM('Africa/Casablanca');
  CREATE TYPE "public"."enum__announcements_v_version_endsat_tz" AS ENUM('Africa/Casablanca');
  CREATE TYPE "public"."enum__announcements_v_version_visibility" AS ENUM('visible', 'hidden', 'archived');
  CREATE TYPE "public"."enum__announcements_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__announcements_v_published_locale" AS ENUM('fr', 'ar', 'en');
  CREATE TYPE "public"."enum_client_references_visibility" AS ENUM('visible', 'hidden', 'archived');
  CREATE TYPE "public"."enum_client_references_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__client_references_v_version_visibility" AS ENUM('visible', 'hidden', 'archived');
  CREATE TYPE "public"."enum__client_references_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__client_references_v_published_locale" AS ENUM('fr', 'ar', 'en');
  CREATE TYPE "public"."enum_quote_requests_deadline" AS ENUM('flexible', 'two-weeks', 'one-month', 'specific');
  CREATE TYPE "public"."enum_quote_requests_locale" AS ENUM('fr', 'ar', 'en');
  CREATE TYPE "public"."enum_quote_requests_status" AS ENUM('new', 'in-progress', 'quoted', 'won', 'closed');
  CREATE TYPE "public"."enum_reviews_locale" AS ENUM('fr', 'ar', 'en');
  CREATE TYPE "public"."enum_reviews_moderation" AS ENUM('pending', 'approved', 'rejected');
  CREATE TYPE "public"."enum_newsletter_subscribers_locale" AS ENUM('fr', 'ar', 'en');
  CREATE TYPE "public"."enum_users_role" AS ENUM('admin', 'editor', 'sales');
  CREATE TYPE "public"."enum_homepage_sections_section" AS ENUM('campaigns', 'services', 'catalogue', 'clients', 'method', 'news', 'quote', 'contact');
  CREATE TYPE "public"."enum_homepage_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__homepage_v_version_sections_section" AS ENUM('campaigns', 'services', 'catalogue', 'clients', 'method', 'news', 'quote', 'contact');
  CREATE TYPE "public"."enum__homepage_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__homepage_v_published_locale" AS ENUM('fr', 'ar', 'en');
  CREATE TYPE "public"."enum_business_settings_social_links_network" AS ENUM('facebook', 'instagram', 'youtube');
  CREATE TABLE "categories_gallery" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer
  );
  
  CREATE TABLE "categories_gallery_locales" (
  	"caption" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "categories" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_order" varchar,
  	"service_id" integer,
  	"visibility" "enum_categories_visibility" DEFAULT 'visible',
  	"is_demo" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_categories_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "categories_locales" (
  	"title" varchar,
  	"slug" varchar,
  	"summary" varchar,
  	"body" jsonb,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_categories_v_version_gallery" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_categories_v_version_gallery_locales" (
  	"caption" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_categories_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version__order" varchar,
  	"version_service_id" integer,
  	"version_visibility" "enum__categories_v_version_visibility" DEFAULT 'visible',
  	"version_is_demo" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__categories_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__categories_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_categories_v_locales" (
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_summary" varchar,
  	"version_body" jsonb,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "services" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_order" varchar,
  	"image_id" integer,
  	"visibility" "enum_services_visibility" DEFAULT 'visible',
  	"is_demo" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_services_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "services_locales" (
  	"title" varchar,
  	"slug" varchar,
  	"summary" varchar,
  	"body" jsonb,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_services_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version__order" varchar,
  	"version_image_id" integer,
  	"version_visibility" "enum__services_v_version_visibility" DEFAULT 'visible',
  	"version_is_demo" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__services_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__services_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_services_v_locales" (
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_summary" varchar,
  	"version_body" jsonb,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "articles" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"cover_id" integer,
  	"published_at" timestamp(3) with time zone,
  	"visibility" "enum_articles_visibility" DEFAULT 'visible',
  	"is_demo" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_articles_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "articles_locales" (
  	"title" varchar,
  	"slug" varchar,
  	"excerpt" varchar,
  	"body" jsonb,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_articles_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_cover_id" integer,
  	"version_published_at" timestamp(3) with time zone,
  	"version_visibility" "enum__articles_v_version_visibility" DEFAULT 'visible',
  	"version_is_demo" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__articles_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__articles_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_articles_v_locales" (
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_excerpt" varchar,
  	"version_body" jsonb,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "campaigns" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_order" varchar,
  	"type" "enum_campaigns_type" DEFAULT 'collection',
  	"destination_kind" "enum_campaigns_destination_kind" DEFAULT 'quote',
  	"image_id" integer,
  	"mobile_image_id" integer,
  	"rtl_image_id" integer,
  	"offer_conditions_approved" boolean DEFAULT false,
  	"starts_at" timestamp(3) with time zone,
  	"startsat_tz" "enum_campaigns_startsat_tz" DEFAULT 'Africa/Casablanca',
  	"ends_at" timestamp(3) with time zone,
  	"endsat_tz" "enum_campaigns_endsat_tz" DEFAULT 'Africa/Casablanca',
  	"visibility" "enum_campaigns_visibility" DEFAULT 'visible',
  	"is_demo" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_campaigns_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "campaigns_locales" (
  	"title" varchar,
  	"short_label" varchar,
  	"kicker" varchar,
  	"description" varchar,
  	"cta_label" varchar,
  	"offer_conditions" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "campaigns_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer,
  	"services_id" integer,
  	"articles_id" integer
  );
  
  CREATE TABLE "_campaigns_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version__order" varchar,
  	"version_type" "enum__campaigns_v_version_type" DEFAULT 'collection',
  	"version_destination_kind" "enum__campaigns_v_version_destination_kind" DEFAULT 'quote',
  	"version_image_id" integer,
  	"version_mobile_image_id" integer,
  	"version_rtl_image_id" integer,
  	"version_offer_conditions_approved" boolean DEFAULT false,
  	"version_starts_at" timestamp(3) with time zone,
  	"version_startsat_tz" "enum__campaigns_v_version_startsat_tz" DEFAULT 'Africa/Casablanca',
  	"version_ends_at" timestamp(3) with time zone,
  	"version_endsat_tz" "enum__campaigns_v_version_endsat_tz" DEFAULT 'Africa/Casablanca',
  	"version_visibility" "enum__campaigns_v_version_visibility" DEFAULT 'visible',
  	"version_is_demo" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__campaigns_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__campaigns_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_campaigns_v_locales" (
  	"version_title" varchar,
  	"version_short_label" varchar,
  	"version_kicker" varchar,
  	"version_description" varchar,
  	"version_cta_label" varchar,
  	"version_offer_conditions" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_campaigns_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer,
  	"services_id" integer,
  	"articles_id" integer
  );
  
  CREATE TABLE "announcements" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_order" varchar,
  	"article_id" integer,
  	"starts_at" timestamp(3) with time zone,
  	"startsat_tz" "enum_announcements_startsat_tz" DEFAULT 'Africa/Casablanca',
  	"ends_at" timestamp(3) with time zone,
  	"endsat_tz" "enum_announcements_endsat_tz" DEFAULT 'Africa/Casablanca',
  	"visibility" "enum_announcements_visibility" DEFAULT 'visible',
  	"is_demo" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_announcements_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "announcements_locales" (
  	"message" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_announcements_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version__order" varchar,
  	"version_article_id" integer,
  	"version_starts_at" timestamp(3) with time zone,
  	"version_startsat_tz" "enum__announcements_v_version_startsat_tz" DEFAULT 'Africa/Casablanca',
  	"version_ends_at" timestamp(3) with time zone,
  	"version_endsat_tz" "enum__announcements_v_version_endsat_tz" DEFAULT 'Africa/Casablanca',
  	"version_visibility" "enum__announcements_v_version_visibility" DEFAULT 'visible',
  	"version_is_demo" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__announcements_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__announcements_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_announcements_v_locales" (
  	"version_message" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "client_references" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_order" varchar,
  	"company_name" varchar,
  	"logo_id" integer,
  	"featured" boolean DEFAULT false,
  	"optical_scale" numeric DEFAULT 1,
  	"website" varchar,
  	"publication_approval_approved" boolean DEFAULT false,
  	"publication_approval_evidence" varchar,
  	"internal_notes" varchar,
  	"visibility" "enum_client_references_visibility" DEFAULT 'visible',
  	"is_demo" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_client_references_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "client_references_locales" (
  	"accessible_label" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_client_references_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version__order" varchar,
  	"version_company_name" varchar,
  	"version_logo_id" integer,
  	"version_featured" boolean DEFAULT false,
  	"version_optical_scale" numeric DEFAULT 1,
  	"version_website" varchar,
  	"version_publication_approval_approved" boolean DEFAULT false,
  	"version_publication_approval_evidence" varchar,
  	"version_internal_notes" varchar,
  	"version_visibility" "enum__client_references_v_version_visibility" DEFAULT 'visible',
  	"version_is_demo" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__client_references_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__client_references_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_client_references_v_locales" (
  	"version_accessible_label" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"review_notes" varchar,
  	"is_demo" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric,
  	"sizes_thumb_url" varchar,
  	"sizes_thumb_width" numeric,
  	"sizes_thumb_height" numeric,
  	"sizes_thumb_mime_type" varchar,
  	"sizes_thumb_filesize" numeric,
  	"sizes_thumb_filename" varchar,
  	"sizes_small_url" varchar,
  	"sizes_small_width" numeric,
  	"sizes_small_height" numeric,
  	"sizes_small_mime_type" varchar,
  	"sizes_small_filesize" numeric,
  	"sizes_small_filename" varchar,
  	"sizes_medium_url" varchar,
  	"sizes_medium_width" numeric,
  	"sizes_medium_height" numeric,
  	"sizes_medium_mime_type" varchar,
  	"sizes_medium_filesize" numeric,
  	"sizes_medium_filename" varchar,
  	"sizes_large_url" varchar,
  	"sizes_large_width" numeric,
  	"sizes_large_height" numeric,
  	"sizes_large_mime_type" varchar,
  	"sizes_large_filesize" numeric,
  	"sizes_large_filename" varchar,
  	"sizes_wide_url" varchar,
  	"sizes_wide_width" numeric,
  	"sizes_wide_height" numeric,
  	"sizes_wide_mime_type" varchar,
  	"sizes_wide_filesize" numeric,
  	"sizes_wide_filename" varchar
  );
  
  CREATE TABLE "media_locales" (
  	"alt" varchar NOT NULL,
  	"caption" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "quote_requests_history" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"status" varchar NOT NULL,
  	"changed_at" timestamp(3) with time zone NOT NULL,
  	"changed_by_id" integer
  );
  
  CREATE TABLE "quote_requests" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"reference" varchar NOT NULL,
  	"submission_key" varchar NOT NULL,
  	"name" varchar NOT NULL,
  	"contact" varchar NOT NULL,
  	"service_id" integer,
  	"category_id" integer,
  	"image_id" integer,
  	"dimensions" varchar,
  	"deadline" "enum_quote_requests_deadline",
  	"locale" "enum_quote_requests_locale",
  	"message" varchar,
  	"status" "enum_quote_requests_status" DEFAULT 'new' NOT NULL,
  	"assigned_to_id" integer,
  	"internal_notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "enquiry_artwork" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"quote_id" integer NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric
  );
  
  CREATE TABLE "reviews" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"rating" numeric NOT NULL,
  	"comment" varchar NOT NULL,
  	"locale" "enum_reviews_locale" NOT NULL,
  	"moderation" "enum_reviews_moderation" DEFAULT 'pending' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "newsletter_subscribers" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"email" varchar NOT NULL,
  	"locale" "enum_newsletter_subscribers_locale" NOT NULL,
  	"consented_at" timestamp(3) with time zone NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"role" "enum_users_role" DEFAULT 'editor' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer,
  	"services_id" integer,
  	"articles_id" integer,
  	"campaigns_id" integer,
  	"announcements_id" integer,
  	"client_references_id" integer,
  	"media_id" integer,
  	"quote_requests_id" integer,
  	"enquiry_artwork_id" integer,
  	"reviews_id" integer,
  	"newsletter_subscribers_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "homepage_sections" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"section" "enum_homepage_sections_section",
  	"enabled" boolean DEFAULT true
  );
  
  CREATE TABLE "homepage_method_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "homepage_method_steps_locales" (
  	"title" varchar,
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "homepage_method_commitments" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "homepage_method_commitments_locales" (
  	"title" varchar,
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "homepage" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"hero_desktop_image_id" integer,
  	"hero_desktop_image_rtl_id" integer,
  	"hero_mobile_image_id" integer,
  	"hero_mobile_image_rtl_id" integer,
  	"services_image_id" integer,
  	"method_image_id" integer,
  	"_status" "enum_homepage_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "homepage_locales" (
  	"hero_kicker" varchar,
  	"hero_title" varchar,
  	"hero_accent" varchar,
  	"hero_intro" varchar,
  	"hero_title_end" varchar,
  	"hero_note" varchar,
  	"services_kicker" varchar,
  	"services_title" varchar,
  	"services_accent" varchar,
  	"services_intro" varchar,
  	"services_title_end" varchar,
  	"catalogue_kicker" varchar,
  	"catalogue_title" varchar,
  	"catalogue_accent" varchar,
  	"catalogue_intro" varchar,
  	"catalogue_note" varchar,
  	"clients_kicker" varchar,
  	"clients_title" varchar,
  	"clients_accent" varchar,
  	"clients_intro" varchar,
  	"method_kicker" varchar,
  	"method_title" varchar,
  	"method_accent" varchar,
  	"method_intro" varchar,
  	"method_title_end" varchar,
  	"news_kicker" varchar,
  	"news_title" varchar,
  	"news_accent" varchar,
  	"news_intro" varchar,
  	"quote_kicker" varchar,
  	"quote_title" varchar,
  	"quote_accent" varchar,
  	"quote_intro" varchar,
  	"contact_kicker" varchar,
  	"contact_title" varchar,
  	"contact_accent" varchar,
  	"contact_intro" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "homepage_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer
  );
  
  CREATE TABLE "_homepage_v_version_sections" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"section" "enum__homepage_v_version_sections_section",
  	"enabled" boolean DEFAULT true,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_homepage_v_version_method_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_homepage_v_version_method_steps_locales" (
  	"title" varchar,
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_homepage_v_version_method_commitments" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_homepage_v_version_method_commitments_locales" (
  	"title" varchar,
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_homepage_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_hero_desktop_image_id" integer,
  	"version_hero_desktop_image_rtl_id" integer,
  	"version_hero_mobile_image_id" integer,
  	"version_hero_mobile_image_rtl_id" integer,
  	"version_services_image_id" integer,
  	"version_method_image_id" integer,
  	"version__status" "enum__homepage_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__homepage_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_homepage_v_locales" (
  	"version_hero_kicker" varchar,
  	"version_hero_title" varchar,
  	"version_hero_accent" varchar,
  	"version_hero_intro" varchar,
  	"version_hero_title_end" varchar,
  	"version_hero_note" varchar,
  	"version_services_kicker" varchar,
  	"version_services_title" varchar,
  	"version_services_accent" varchar,
  	"version_services_intro" varchar,
  	"version_services_title_end" varchar,
  	"version_catalogue_kicker" varchar,
  	"version_catalogue_title" varchar,
  	"version_catalogue_accent" varchar,
  	"version_catalogue_intro" varchar,
  	"version_catalogue_note" varchar,
  	"version_clients_kicker" varchar,
  	"version_clients_title" varchar,
  	"version_clients_accent" varchar,
  	"version_clients_intro" varchar,
  	"version_method_kicker" varchar,
  	"version_method_title" varchar,
  	"version_method_accent" varchar,
  	"version_method_intro" varchar,
  	"version_method_title_end" varchar,
  	"version_news_kicker" varchar,
  	"version_news_title" varchar,
  	"version_news_accent" varchar,
  	"version_news_intro" varchar,
  	"version_quote_kicker" varchar,
  	"version_quote_title" varchar,
  	"version_quote_accent" varchar,
  	"version_quote_intro" varchar,
  	"version_contact_kicker" varchar,
  	"version_contact_title" varchar,
  	"version_contact_accent" varchar,
  	"version_contact_intro" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_homepage_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer
  );
  
  CREATE TABLE "business_settings_phones" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"number" varchar NOT NULL
  );
  
  CREATE TABLE "business_settings_phones_locales" (
  	"label" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "business_settings_social_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"network" "enum_business_settings_social_links_network" NOT NULL,
  	"url" varchar NOT NULL
  );
  
  CREATE TABLE "business_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"email" varchar NOT NULL,
  	"latitude" numeric,
  	"longitude" numeric,
  	"directions_url" varchar,
  	"place_url" varchar,
  	"map_image_id" integer,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "business_settings_locales" (
  	"tagline" varchar,
  	"address" varchar NOT NULL,
  	"opening_hours" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "publication_state" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"revision" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "categories_gallery" ADD CONSTRAINT "categories_gallery_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "categories_gallery" ADD CONSTRAINT "categories_gallery_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "categories_gallery_locales" ADD CONSTRAINT "categories_gallery_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."categories_gallery"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "categories" ADD CONSTRAINT "categories_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "categories_locales" ADD CONSTRAINT "categories_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_categories_v_version_gallery" ADD CONSTRAINT "_categories_v_version_gallery_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_categories_v_version_gallery" ADD CONSTRAINT "_categories_v_version_gallery_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_categories_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_categories_v_version_gallery_locales" ADD CONSTRAINT "_categories_v_version_gallery_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_categories_v_version_gallery"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_categories_v" ADD CONSTRAINT "_categories_v_parent_id_categories_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_categories_v" ADD CONSTRAINT "_categories_v_version_service_id_services_id_fk" FOREIGN KEY ("version_service_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_categories_v_locales" ADD CONSTRAINT "_categories_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_categories_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "services" ADD CONSTRAINT "services_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "services_locales" ADD CONSTRAINT "services_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_services_v" ADD CONSTRAINT "_services_v_parent_id_services_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_services_v" ADD CONSTRAINT "_services_v_version_image_id_media_id_fk" FOREIGN KEY ("version_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_services_v_locales" ADD CONSTRAINT "_services_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_services_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "articles" ADD CONSTRAINT "articles_cover_id_media_id_fk" FOREIGN KEY ("cover_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "articles_locales" ADD CONSTRAINT "articles_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_articles_v" ADD CONSTRAINT "_articles_v_parent_id_articles_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."articles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_articles_v" ADD CONSTRAINT "_articles_v_version_cover_id_media_id_fk" FOREIGN KEY ("version_cover_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_articles_v_locales" ADD CONSTRAINT "_articles_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_articles_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_mobile_image_id_media_id_fk" FOREIGN KEY ("mobile_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_rtl_image_id_media_id_fk" FOREIGN KEY ("rtl_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "campaigns_locales" ADD CONSTRAINT "campaigns_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "campaigns_rels" ADD CONSTRAINT "campaigns_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "campaigns_rels" ADD CONSTRAINT "campaigns_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "campaigns_rels" ADD CONSTRAINT "campaigns_rels_services_fk" FOREIGN KEY ("services_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "campaigns_rels" ADD CONSTRAINT "campaigns_rels_articles_fk" FOREIGN KEY ("articles_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_campaigns_v" ADD CONSTRAINT "_campaigns_v_parent_id_campaigns_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."campaigns"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_campaigns_v" ADD CONSTRAINT "_campaigns_v_version_image_id_media_id_fk" FOREIGN KEY ("version_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_campaigns_v" ADD CONSTRAINT "_campaigns_v_version_mobile_image_id_media_id_fk" FOREIGN KEY ("version_mobile_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_campaigns_v" ADD CONSTRAINT "_campaigns_v_version_rtl_image_id_media_id_fk" FOREIGN KEY ("version_rtl_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_campaigns_v_locales" ADD CONSTRAINT "_campaigns_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_campaigns_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_campaigns_v_rels" ADD CONSTRAINT "_campaigns_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_campaigns_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_campaigns_v_rels" ADD CONSTRAINT "_campaigns_v_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_campaigns_v_rels" ADD CONSTRAINT "_campaigns_v_rels_services_fk" FOREIGN KEY ("services_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_campaigns_v_rels" ADD CONSTRAINT "_campaigns_v_rels_articles_fk" FOREIGN KEY ("articles_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "announcements" ADD CONSTRAINT "announcements_article_id_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."articles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "announcements_locales" ADD CONSTRAINT "announcements_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."announcements"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_announcements_v" ADD CONSTRAINT "_announcements_v_parent_id_announcements_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."announcements"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_announcements_v" ADD CONSTRAINT "_announcements_v_version_article_id_articles_id_fk" FOREIGN KEY ("version_article_id") REFERENCES "public"."articles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_announcements_v_locales" ADD CONSTRAINT "_announcements_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_announcements_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "client_references" ADD CONSTRAINT "client_references_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "client_references_locales" ADD CONSTRAINT "client_references_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."client_references"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_client_references_v" ADD CONSTRAINT "_client_references_v_parent_id_client_references_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."client_references"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_client_references_v" ADD CONSTRAINT "_client_references_v_version_logo_id_media_id_fk" FOREIGN KEY ("version_logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_client_references_v_locales" ADD CONSTRAINT "_client_references_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_client_references_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "media_locales" ADD CONSTRAINT "media_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "quote_requests_history" ADD CONSTRAINT "quote_requests_history_changed_by_id_users_id_fk" FOREIGN KEY ("changed_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "quote_requests_history" ADD CONSTRAINT "quote_requests_history_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."quote_requests"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "quote_requests" ADD CONSTRAINT "quote_requests_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "quote_requests" ADD CONSTRAINT "quote_requests_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "quote_requests" ADD CONSTRAINT "quote_requests_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "quote_requests" ADD CONSTRAINT "quote_requests_assigned_to_id_users_id_fk" FOREIGN KEY ("assigned_to_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "enquiry_artwork" ADD CONSTRAINT "enquiry_artwork_quote_id_quote_requests_id_fk" FOREIGN KEY ("quote_id") REFERENCES "public"."quote_requests"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_services_fk" FOREIGN KEY ("services_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_articles_fk" FOREIGN KEY ("articles_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_campaigns_fk" FOREIGN KEY ("campaigns_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_announcements_fk" FOREIGN KEY ("announcements_id") REFERENCES "public"."announcements"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_client_references_fk" FOREIGN KEY ("client_references_id") REFERENCES "public"."client_references"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_quote_requests_fk" FOREIGN KEY ("quote_requests_id") REFERENCES "public"."quote_requests"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_enquiry_artwork_fk" FOREIGN KEY ("enquiry_artwork_id") REFERENCES "public"."enquiry_artwork"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_reviews_fk" FOREIGN KEY ("reviews_id") REFERENCES "public"."reviews"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_newsletter_subscribers_fk" FOREIGN KEY ("newsletter_subscribers_id") REFERENCES "public"."newsletter_subscribers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "homepage_sections" ADD CONSTRAINT "homepage_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."homepage"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "homepage_method_steps" ADD CONSTRAINT "homepage_method_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."homepage"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "homepage_method_steps_locales" ADD CONSTRAINT "homepage_method_steps_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."homepage_method_steps"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "homepage_method_commitments" ADD CONSTRAINT "homepage_method_commitments_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."homepage"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "homepage_method_commitments_locales" ADD CONSTRAINT "homepage_method_commitments_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."homepage_method_commitments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "homepage" ADD CONSTRAINT "homepage_hero_desktop_image_id_media_id_fk" FOREIGN KEY ("hero_desktop_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "homepage" ADD CONSTRAINT "homepage_hero_desktop_image_rtl_id_media_id_fk" FOREIGN KEY ("hero_desktop_image_rtl_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "homepage" ADD CONSTRAINT "homepage_hero_mobile_image_id_media_id_fk" FOREIGN KEY ("hero_mobile_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "homepage" ADD CONSTRAINT "homepage_hero_mobile_image_rtl_id_media_id_fk" FOREIGN KEY ("hero_mobile_image_rtl_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "homepage" ADD CONSTRAINT "homepage_services_image_id_media_id_fk" FOREIGN KEY ("services_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "homepage" ADD CONSTRAINT "homepage_method_image_id_media_id_fk" FOREIGN KEY ("method_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "homepage_locales" ADD CONSTRAINT "homepage_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."homepage"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "homepage_rels" ADD CONSTRAINT "homepage_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."homepage"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "homepage_rels" ADD CONSTRAINT "homepage_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_homepage_v_version_sections" ADD CONSTRAINT "_homepage_v_version_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_homepage_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_homepage_v_version_method_steps" ADD CONSTRAINT "_homepage_v_version_method_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_homepage_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_homepage_v_version_method_steps_locales" ADD CONSTRAINT "_homepage_v_version_method_steps_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_homepage_v_version_method_steps"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_homepage_v_version_method_commitments" ADD CONSTRAINT "_homepage_v_version_method_commitments_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_homepage_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_homepage_v_version_method_commitments_locales" ADD CONSTRAINT "_homepage_v_version_method_commitments_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_homepage_v_version_method_commitments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_homepage_v" ADD CONSTRAINT "_homepage_v_version_hero_desktop_image_id_media_id_fk" FOREIGN KEY ("version_hero_desktop_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_homepage_v" ADD CONSTRAINT "_homepage_v_version_hero_desktop_image_rtl_id_media_id_fk" FOREIGN KEY ("version_hero_desktop_image_rtl_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_homepage_v" ADD CONSTRAINT "_homepage_v_version_hero_mobile_image_id_media_id_fk" FOREIGN KEY ("version_hero_mobile_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_homepage_v" ADD CONSTRAINT "_homepage_v_version_hero_mobile_image_rtl_id_media_id_fk" FOREIGN KEY ("version_hero_mobile_image_rtl_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_homepage_v" ADD CONSTRAINT "_homepage_v_version_services_image_id_media_id_fk" FOREIGN KEY ("version_services_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_homepage_v" ADD CONSTRAINT "_homepage_v_version_method_image_id_media_id_fk" FOREIGN KEY ("version_method_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_homepage_v_locales" ADD CONSTRAINT "_homepage_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_homepage_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_homepage_v_rels" ADD CONSTRAINT "_homepage_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_homepage_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_homepage_v_rels" ADD CONSTRAINT "_homepage_v_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "business_settings_phones" ADD CONSTRAINT "business_settings_phones_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."business_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "business_settings_phones_locales" ADD CONSTRAINT "business_settings_phones_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."business_settings_phones"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "business_settings_social_links" ADD CONSTRAINT "business_settings_social_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."business_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "business_settings" ADD CONSTRAINT "business_settings_map_image_id_media_id_fk" FOREIGN KEY ("map_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "business_settings_locales" ADD CONSTRAINT "business_settings_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."business_settings"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "categories_gallery_order_idx" ON "categories_gallery" USING btree ("_order");
  CREATE INDEX "categories_gallery_parent_id_idx" ON "categories_gallery" USING btree ("_parent_id");
  CREATE INDEX "categories_gallery_image_idx" ON "categories_gallery" USING btree ("image_id");
  CREATE UNIQUE INDEX "categories_gallery_locales_locale_parent_id_unique" ON "categories_gallery_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "categories_gallery_locales_parent_id_idx" ON "categories_gallery_locales" USING btree ("_parent_id");
  CREATE INDEX "categories__order_idx" ON "categories" USING btree ("_order");
  CREATE INDEX "categories_service_idx" ON "categories" USING btree ("service_id");
  CREATE INDEX "categories_visibility_idx" ON "categories" USING btree ("visibility");
  CREATE INDEX "categories_is_demo_idx" ON "categories" USING btree ("is_demo");
  CREATE INDEX "categories_updated_at_idx" ON "categories" USING btree ("updated_at");
  CREATE INDEX "categories_created_at_idx" ON "categories" USING btree ("created_at");
  CREATE INDEX "categories__status_idx" ON "categories" USING btree ("_status");
  CREATE UNIQUE INDEX "categories_slug_idx" ON "categories_locales" USING btree ("slug","_locale");
  CREATE UNIQUE INDEX "categories_locales_locale_parent_id_unique" ON "categories_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "categories_locales_parent_id_idx" ON "categories_locales" USING btree ("_parent_id");
  CREATE INDEX "_categories_v_version_gallery_order_idx" ON "_categories_v_version_gallery" USING btree ("_order");
  CREATE INDEX "_categories_v_version_gallery_parent_id_idx" ON "_categories_v_version_gallery" USING btree ("_parent_id");
  CREATE INDEX "_categories_v_version_gallery_image_idx" ON "_categories_v_version_gallery" USING btree ("image_id");
  CREATE UNIQUE INDEX "_categories_v_version_gallery_locales_locale_parent_id_uniqu" ON "_categories_v_version_gallery_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_categories_v_version_gallery_locales_parent_id_idx" ON "_categories_v_version_gallery_locales" USING btree ("_parent_id");
  CREATE INDEX "_categories_v_parent_idx" ON "_categories_v" USING btree ("parent_id");
  CREATE INDEX "_categories_v_version_version__order_idx" ON "_categories_v" USING btree ("version__order");
  CREATE INDEX "_categories_v_version_version_service_idx" ON "_categories_v" USING btree ("version_service_id");
  CREATE INDEX "_categories_v_version_version_visibility_idx" ON "_categories_v" USING btree ("version_visibility");
  CREATE INDEX "_categories_v_version_version_is_demo_idx" ON "_categories_v" USING btree ("version_is_demo");
  CREATE INDEX "_categories_v_version_version_updated_at_idx" ON "_categories_v" USING btree ("version_updated_at");
  CREATE INDEX "_categories_v_version_version_created_at_idx" ON "_categories_v" USING btree ("version_created_at");
  CREATE INDEX "_categories_v_version_version__status_idx" ON "_categories_v" USING btree ("version__status");
  CREATE INDEX "_categories_v_created_at_idx" ON "_categories_v" USING btree ("created_at");
  CREATE INDEX "_categories_v_updated_at_idx" ON "_categories_v" USING btree ("updated_at");
  CREATE INDEX "_categories_v_snapshot_idx" ON "_categories_v" USING btree ("snapshot");
  CREATE INDEX "_categories_v_published_locale_idx" ON "_categories_v" USING btree ("published_locale");
  CREATE INDEX "_categories_v_latest_idx" ON "_categories_v" USING btree ("latest");
  CREATE INDEX "_categories_v_version_version_slug_idx" ON "_categories_v_locales" USING btree ("version_slug","_locale");
  CREATE UNIQUE INDEX "_categories_v_locales_locale_parent_id_unique" ON "_categories_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_categories_v_locales_parent_id_idx" ON "_categories_v_locales" USING btree ("_parent_id");
  CREATE INDEX "services__order_idx" ON "services" USING btree ("_order");
  CREATE INDEX "services_image_idx" ON "services" USING btree ("image_id");
  CREATE INDEX "services_visibility_idx" ON "services" USING btree ("visibility");
  CREATE INDEX "services_is_demo_idx" ON "services" USING btree ("is_demo");
  CREATE INDEX "services_updated_at_idx" ON "services" USING btree ("updated_at");
  CREATE INDEX "services_created_at_idx" ON "services" USING btree ("created_at");
  CREATE INDEX "services__status_idx" ON "services" USING btree ("_status");
  CREATE UNIQUE INDEX "services_slug_idx" ON "services_locales" USING btree ("slug","_locale");
  CREATE UNIQUE INDEX "services_locales_locale_parent_id_unique" ON "services_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "services_locales_parent_id_idx" ON "services_locales" USING btree ("_parent_id");
  CREATE INDEX "_services_v_parent_idx" ON "_services_v" USING btree ("parent_id");
  CREATE INDEX "_services_v_version_version__order_idx" ON "_services_v" USING btree ("version__order");
  CREATE INDEX "_services_v_version_version_image_idx" ON "_services_v" USING btree ("version_image_id");
  CREATE INDEX "_services_v_version_version_visibility_idx" ON "_services_v" USING btree ("version_visibility");
  CREATE INDEX "_services_v_version_version_is_demo_idx" ON "_services_v" USING btree ("version_is_demo");
  CREATE INDEX "_services_v_version_version_updated_at_idx" ON "_services_v" USING btree ("version_updated_at");
  CREATE INDEX "_services_v_version_version_created_at_idx" ON "_services_v" USING btree ("version_created_at");
  CREATE INDEX "_services_v_version_version__status_idx" ON "_services_v" USING btree ("version__status");
  CREATE INDEX "_services_v_created_at_idx" ON "_services_v" USING btree ("created_at");
  CREATE INDEX "_services_v_updated_at_idx" ON "_services_v" USING btree ("updated_at");
  CREATE INDEX "_services_v_snapshot_idx" ON "_services_v" USING btree ("snapshot");
  CREATE INDEX "_services_v_published_locale_idx" ON "_services_v" USING btree ("published_locale");
  CREATE INDEX "_services_v_latest_idx" ON "_services_v" USING btree ("latest");
  CREATE INDEX "_services_v_version_version_slug_idx" ON "_services_v_locales" USING btree ("version_slug","_locale");
  CREATE UNIQUE INDEX "_services_v_locales_locale_parent_id_unique" ON "_services_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_services_v_locales_parent_id_idx" ON "_services_v_locales" USING btree ("_parent_id");
  CREATE INDEX "articles_cover_idx" ON "articles" USING btree ("cover_id");
  CREATE INDEX "articles_published_at_idx" ON "articles" USING btree ("published_at");
  CREATE INDEX "articles_visibility_idx" ON "articles" USING btree ("visibility");
  CREATE INDEX "articles_is_demo_idx" ON "articles" USING btree ("is_demo");
  CREATE INDEX "articles_updated_at_idx" ON "articles" USING btree ("updated_at");
  CREATE INDEX "articles_created_at_idx" ON "articles" USING btree ("created_at");
  CREATE INDEX "articles__status_idx" ON "articles" USING btree ("_status");
  CREATE UNIQUE INDEX "articles_slug_idx" ON "articles_locales" USING btree ("slug","_locale");
  CREATE UNIQUE INDEX "articles_locales_locale_parent_id_unique" ON "articles_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "articles_locales_parent_id_idx" ON "articles_locales" USING btree ("_parent_id");
  CREATE INDEX "_articles_v_parent_idx" ON "_articles_v" USING btree ("parent_id");
  CREATE INDEX "_articles_v_version_version_cover_idx" ON "_articles_v" USING btree ("version_cover_id");
  CREATE INDEX "_articles_v_version_version_published_at_idx" ON "_articles_v" USING btree ("version_published_at");
  CREATE INDEX "_articles_v_version_version_visibility_idx" ON "_articles_v" USING btree ("version_visibility");
  CREATE INDEX "_articles_v_version_version_is_demo_idx" ON "_articles_v" USING btree ("version_is_demo");
  CREATE INDEX "_articles_v_version_version_updated_at_idx" ON "_articles_v" USING btree ("version_updated_at");
  CREATE INDEX "_articles_v_version_version_created_at_idx" ON "_articles_v" USING btree ("version_created_at");
  CREATE INDEX "_articles_v_version_version__status_idx" ON "_articles_v" USING btree ("version__status");
  CREATE INDEX "_articles_v_created_at_idx" ON "_articles_v" USING btree ("created_at");
  CREATE INDEX "_articles_v_updated_at_idx" ON "_articles_v" USING btree ("updated_at");
  CREATE INDEX "_articles_v_snapshot_idx" ON "_articles_v" USING btree ("snapshot");
  CREATE INDEX "_articles_v_published_locale_idx" ON "_articles_v" USING btree ("published_locale");
  CREATE INDEX "_articles_v_latest_idx" ON "_articles_v" USING btree ("latest");
  CREATE INDEX "_articles_v_version_version_slug_idx" ON "_articles_v_locales" USING btree ("version_slug","_locale");
  CREATE UNIQUE INDEX "_articles_v_locales_locale_parent_id_unique" ON "_articles_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_articles_v_locales_parent_id_idx" ON "_articles_v_locales" USING btree ("_parent_id");
  CREATE INDEX "campaigns__order_idx" ON "campaigns" USING btree ("_order");
  CREATE INDEX "campaigns_image_idx" ON "campaigns" USING btree ("image_id");
  CREATE INDEX "campaigns_mobile_image_idx" ON "campaigns" USING btree ("mobile_image_id");
  CREATE INDEX "campaigns_rtl_image_idx" ON "campaigns" USING btree ("rtl_image_id");
  CREATE INDEX "campaigns_starts_at_idx" ON "campaigns" USING btree ("starts_at");
  CREATE INDEX "campaigns_ends_at_idx" ON "campaigns" USING btree ("ends_at");
  CREATE INDEX "campaigns_visibility_idx" ON "campaigns" USING btree ("visibility");
  CREATE INDEX "campaigns_is_demo_idx" ON "campaigns" USING btree ("is_demo");
  CREATE INDEX "campaigns_updated_at_idx" ON "campaigns" USING btree ("updated_at");
  CREATE INDEX "campaigns_created_at_idx" ON "campaigns" USING btree ("created_at");
  CREATE INDEX "campaigns__status_idx" ON "campaigns" USING btree ("_status");
  CREATE UNIQUE INDEX "campaigns_locales_locale_parent_id_unique" ON "campaigns_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "campaigns_locales_parent_id_idx" ON "campaigns_locales" USING btree ("_parent_id");
  CREATE INDEX "campaigns_rels_order_idx" ON "campaigns_rels" USING btree ("order");
  CREATE INDEX "campaigns_rels_parent_idx" ON "campaigns_rels" USING btree ("parent_id");
  CREATE INDEX "campaigns_rels_path_idx" ON "campaigns_rels" USING btree ("path");
  CREATE INDEX "campaigns_rels_categories_id_idx" ON "campaigns_rels" USING btree ("categories_id");
  CREATE INDEX "campaigns_rels_services_id_idx" ON "campaigns_rels" USING btree ("services_id");
  CREATE INDEX "campaigns_rels_articles_id_idx" ON "campaigns_rels" USING btree ("articles_id");
  CREATE INDEX "_campaigns_v_parent_idx" ON "_campaigns_v" USING btree ("parent_id");
  CREATE INDEX "_campaigns_v_version_version__order_idx" ON "_campaigns_v" USING btree ("version__order");
  CREATE INDEX "_campaigns_v_version_version_image_idx" ON "_campaigns_v" USING btree ("version_image_id");
  CREATE INDEX "_campaigns_v_version_version_mobile_image_idx" ON "_campaigns_v" USING btree ("version_mobile_image_id");
  CREATE INDEX "_campaigns_v_version_version_rtl_image_idx" ON "_campaigns_v" USING btree ("version_rtl_image_id");
  CREATE INDEX "_campaigns_v_version_version_starts_at_idx" ON "_campaigns_v" USING btree ("version_starts_at");
  CREATE INDEX "_campaigns_v_version_version_ends_at_idx" ON "_campaigns_v" USING btree ("version_ends_at");
  CREATE INDEX "_campaigns_v_version_version_visibility_idx" ON "_campaigns_v" USING btree ("version_visibility");
  CREATE INDEX "_campaigns_v_version_version_is_demo_idx" ON "_campaigns_v" USING btree ("version_is_demo");
  CREATE INDEX "_campaigns_v_version_version_updated_at_idx" ON "_campaigns_v" USING btree ("version_updated_at");
  CREATE INDEX "_campaigns_v_version_version_created_at_idx" ON "_campaigns_v" USING btree ("version_created_at");
  CREATE INDEX "_campaigns_v_version_version__status_idx" ON "_campaigns_v" USING btree ("version__status");
  CREATE INDEX "_campaigns_v_created_at_idx" ON "_campaigns_v" USING btree ("created_at");
  CREATE INDEX "_campaigns_v_updated_at_idx" ON "_campaigns_v" USING btree ("updated_at");
  CREATE INDEX "_campaigns_v_snapshot_idx" ON "_campaigns_v" USING btree ("snapshot");
  CREATE INDEX "_campaigns_v_published_locale_idx" ON "_campaigns_v" USING btree ("published_locale");
  CREATE INDEX "_campaigns_v_latest_idx" ON "_campaigns_v" USING btree ("latest");
  CREATE UNIQUE INDEX "_campaigns_v_locales_locale_parent_id_unique" ON "_campaigns_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_campaigns_v_locales_parent_id_idx" ON "_campaigns_v_locales" USING btree ("_parent_id");
  CREATE INDEX "_campaigns_v_rels_order_idx" ON "_campaigns_v_rels" USING btree ("order");
  CREATE INDEX "_campaigns_v_rels_parent_idx" ON "_campaigns_v_rels" USING btree ("parent_id");
  CREATE INDEX "_campaigns_v_rels_path_idx" ON "_campaigns_v_rels" USING btree ("path");
  CREATE INDEX "_campaigns_v_rels_categories_id_idx" ON "_campaigns_v_rels" USING btree ("categories_id");
  CREATE INDEX "_campaigns_v_rels_services_id_idx" ON "_campaigns_v_rels" USING btree ("services_id");
  CREATE INDEX "_campaigns_v_rels_articles_id_idx" ON "_campaigns_v_rels" USING btree ("articles_id");
  CREATE INDEX "announcements__order_idx" ON "announcements" USING btree ("_order");
  CREATE INDEX "announcements_article_idx" ON "announcements" USING btree ("article_id");
  CREATE INDEX "announcements_starts_at_idx" ON "announcements" USING btree ("starts_at");
  CREATE INDEX "announcements_ends_at_idx" ON "announcements" USING btree ("ends_at");
  CREATE INDEX "announcements_visibility_idx" ON "announcements" USING btree ("visibility");
  CREATE INDEX "announcements_is_demo_idx" ON "announcements" USING btree ("is_demo");
  CREATE INDEX "announcements_updated_at_idx" ON "announcements" USING btree ("updated_at");
  CREATE INDEX "announcements_created_at_idx" ON "announcements" USING btree ("created_at");
  CREATE INDEX "announcements__status_idx" ON "announcements" USING btree ("_status");
  CREATE UNIQUE INDEX "announcements_locales_locale_parent_id_unique" ON "announcements_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "announcements_locales_parent_id_idx" ON "announcements_locales" USING btree ("_parent_id");
  CREATE INDEX "_announcements_v_parent_idx" ON "_announcements_v" USING btree ("parent_id");
  CREATE INDEX "_announcements_v_version_version__order_idx" ON "_announcements_v" USING btree ("version__order");
  CREATE INDEX "_announcements_v_version_version_article_idx" ON "_announcements_v" USING btree ("version_article_id");
  CREATE INDEX "_announcements_v_version_version_starts_at_idx" ON "_announcements_v" USING btree ("version_starts_at");
  CREATE INDEX "_announcements_v_version_version_ends_at_idx" ON "_announcements_v" USING btree ("version_ends_at");
  CREATE INDEX "_announcements_v_version_version_visibility_idx" ON "_announcements_v" USING btree ("version_visibility");
  CREATE INDEX "_announcements_v_version_version_is_demo_idx" ON "_announcements_v" USING btree ("version_is_demo");
  CREATE INDEX "_announcements_v_version_version_updated_at_idx" ON "_announcements_v" USING btree ("version_updated_at");
  CREATE INDEX "_announcements_v_version_version_created_at_idx" ON "_announcements_v" USING btree ("version_created_at");
  CREATE INDEX "_announcements_v_version_version__status_idx" ON "_announcements_v" USING btree ("version__status");
  CREATE INDEX "_announcements_v_created_at_idx" ON "_announcements_v" USING btree ("created_at");
  CREATE INDEX "_announcements_v_updated_at_idx" ON "_announcements_v" USING btree ("updated_at");
  CREATE INDEX "_announcements_v_snapshot_idx" ON "_announcements_v" USING btree ("snapshot");
  CREATE INDEX "_announcements_v_published_locale_idx" ON "_announcements_v" USING btree ("published_locale");
  CREATE INDEX "_announcements_v_latest_idx" ON "_announcements_v" USING btree ("latest");
  CREATE UNIQUE INDEX "_announcements_v_locales_locale_parent_id_unique" ON "_announcements_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_announcements_v_locales_parent_id_idx" ON "_announcements_v_locales" USING btree ("_parent_id");
  CREATE INDEX "client_references__order_idx" ON "client_references" USING btree ("_order");
  CREATE INDEX "client_references_logo_idx" ON "client_references" USING btree ("logo_id");
  CREATE INDEX "client_references_visibility_idx" ON "client_references" USING btree ("visibility");
  CREATE INDEX "client_references_is_demo_idx" ON "client_references" USING btree ("is_demo");
  CREATE INDEX "client_references_updated_at_idx" ON "client_references" USING btree ("updated_at");
  CREATE INDEX "client_references_created_at_idx" ON "client_references" USING btree ("created_at");
  CREATE INDEX "client_references__status_idx" ON "client_references" USING btree ("_status");
  CREATE UNIQUE INDEX "client_references_locales_locale_parent_id_unique" ON "client_references_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "client_references_locales_parent_id_idx" ON "client_references_locales" USING btree ("_parent_id");
  CREATE INDEX "_client_references_v_parent_idx" ON "_client_references_v" USING btree ("parent_id");
  CREATE INDEX "_client_references_v_version_version__order_idx" ON "_client_references_v" USING btree ("version__order");
  CREATE INDEX "_client_references_v_version_version_logo_idx" ON "_client_references_v" USING btree ("version_logo_id");
  CREATE INDEX "_client_references_v_version_version_visibility_idx" ON "_client_references_v" USING btree ("version_visibility");
  CREATE INDEX "_client_references_v_version_version_is_demo_idx" ON "_client_references_v" USING btree ("version_is_demo");
  CREATE INDEX "_client_references_v_version_version_updated_at_idx" ON "_client_references_v" USING btree ("version_updated_at");
  CREATE INDEX "_client_references_v_version_version_created_at_idx" ON "_client_references_v" USING btree ("version_created_at");
  CREATE INDEX "_client_references_v_version_version__status_idx" ON "_client_references_v" USING btree ("version__status");
  CREATE INDEX "_client_references_v_created_at_idx" ON "_client_references_v" USING btree ("created_at");
  CREATE INDEX "_client_references_v_updated_at_idx" ON "_client_references_v" USING btree ("updated_at");
  CREATE INDEX "_client_references_v_snapshot_idx" ON "_client_references_v" USING btree ("snapshot");
  CREATE INDEX "_client_references_v_published_locale_idx" ON "_client_references_v" USING btree ("published_locale");
  CREATE INDEX "_client_references_v_latest_idx" ON "_client_references_v" USING btree ("latest");
  CREATE UNIQUE INDEX "_client_references_v_locales_locale_parent_id_unique" ON "_client_references_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_client_references_v_locales_parent_id_idx" ON "_client_references_v_locales" USING btree ("_parent_id");
  CREATE INDEX "media_is_demo_idx" ON "media" USING btree ("is_demo");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE INDEX "media_sizes_thumb_sizes_thumb_filename_idx" ON "media" USING btree ("sizes_thumb_filename");
  CREATE INDEX "media_sizes_small_sizes_small_filename_idx" ON "media" USING btree ("sizes_small_filename");
  CREATE INDEX "media_sizes_medium_sizes_medium_filename_idx" ON "media" USING btree ("sizes_medium_filename");
  CREATE INDEX "media_sizes_large_sizes_large_filename_idx" ON "media" USING btree ("sizes_large_filename");
  CREATE INDEX "media_sizes_wide_sizes_wide_filename_idx" ON "media" USING btree ("sizes_wide_filename");
  CREATE UNIQUE INDEX "media_locales_locale_parent_id_unique" ON "media_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "media_locales_parent_id_idx" ON "media_locales" USING btree ("_parent_id");
  CREATE INDEX "quote_requests_history_order_idx" ON "quote_requests_history" USING btree ("_order");
  CREATE INDEX "quote_requests_history_parent_id_idx" ON "quote_requests_history" USING btree ("_parent_id");
  CREATE INDEX "quote_requests_history_changed_by_idx" ON "quote_requests_history" USING btree ("changed_by_id");
  CREATE UNIQUE INDEX "quote_requests_reference_idx" ON "quote_requests" USING btree ("reference");
  CREATE UNIQUE INDEX "quote_requests_submission_key_idx" ON "quote_requests" USING btree ("submission_key");
  CREATE INDEX "quote_requests_service_idx" ON "quote_requests" USING btree ("service_id");
  CREATE INDEX "quote_requests_category_idx" ON "quote_requests" USING btree ("category_id");
  CREATE INDEX "quote_requests_image_idx" ON "quote_requests" USING btree ("image_id");
  CREATE INDEX "quote_requests_status_idx" ON "quote_requests" USING btree ("status");
  CREATE INDEX "quote_requests_assigned_to_idx" ON "quote_requests" USING btree ("assigned_to_id");
  CREATE INDEX "quote_requests_updated_at_idx" ON "quote_requests" USING btree ("updated_at");
  CREATE INDEX "quote_requests_created_at_idx" ON "quote_requests" USING btree ("created_at");
  CREATE INDEX "enquiry_artwork_quote_idx" ON "enquiry_artwork" USING btree ("quote_id");
  CREATE INDEX "enquiry_artwork_updated_at_idx" ON "enquiry_artwork" USING btree ("updated_at");
  CREATE INDEX "enquiry_artwork_created_at_idx" ON "enquiry_artwork" USING btree ("created_at");
  CREATE UNIQUE INDEX "enquiry_artwork_filename_idx" ON "enquiry_artwork" USING btree ("filename");
  CREATE INDEX "reviews_moderation_idx" ON "reviews" USING btree ("moderation");
  CREATE INDEX "reviews_updated_at_idx" ON "reviews" USING btree ("updated_at");
  CREATE INDEX "reviews_created_at_idx" ON "reviews" USING btree ("created_at");
  CREATE UNIQUE INDEX "newsletter_subscribers_email_idx" ON "newsletter_subscribers" USING btree ("email");
  CREATE INDEX "newsletter_subscribers_updated_at_idx" ON "newsletter_subscribers" USING btree ("updated_at");
  CREATE INDEX "newsletter_subscribers_created_at_idx" ON "newsletter_subscribers" USING btree ("created_at");
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_categories_id_idx" ON "payload_locked_documents_rels" USING btree ("categories_id");
  CREATE INDEX "payload_locked_documents_rels_services_id_idx" ON "payload_locked_documents_rels" USING btree ("services_id");
  CREATE INDEX "payload_locked_documents_rels_articles_id_idx" ON "payload_locked_documents_rels" USING btree ("articles_id");
  CREATE INDEX "payload_locked_documents_rels_campaigns_id_idx" ON "payload_locked_documents_rels" USING btree ("campaigns_id");
  CREATE INDEX "payload_locked_documents_rels_announcements_id_idx" ON "payload_locked_documents_rels" USING btree ("announcements_id");
  CREATE INDEX "payload_locked_documents_rels_client_references_id_idx" ON "payload_locked_documents_rels" USING btree ("client_references_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_quote_requests_id_idx" ON "payload_locked_documents_rels" USING btree ("quote_requests_id");
  CREATE INDEX "payload_locked_documents_rels_enquiry_artwork_id_idx" ON "payload_locked_documents_rels" USING btree ("enquiry_artwork_id");
  CREATE INDEX "payload_locked_documents_rels_reviews_id_idx" ON "payload_locked_documents_rels" USING btree ("reviews_id");
  CREATE INDEX "payload_locked_documents_rels_newsletter_subscribers_id_idx" ON "payload_locked_documents_rels" USING btree ("newsletter_subscribers_id");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE INDEX "homepage_sections_order_idx" ON "homepage_sections" USING btree ("_order");
  CREATE INDEX "homepage_sections_parent_id_idx" ON "homepage_sections" USING btree ("_parent_id");
  CREATE INDEX "homepage_method_steps_order_idx" ON "homepage_method_steps" USING btree ("_order");
  CREATE INDEX "homepage_method_steps_parent_id_idx" ON "homepage_method_steps" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "homepage_method_steps_locales_locale_parent_id_unique" ON "homepage_method_steps_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "homepage_method_steps_locales_parent_id_idx" ON "homepage_method_steps_locales" USING btree ("_parent_id");
  CREATE INDEX "homepage_method_commitments_order_idx" ON "homepage_method_commitments" USING btree ("_order");
  CREATE INDEX "homepage_method_commitments_parent_id_idx" ON "homepage_method_commitments" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "homepage_method_commitments_locales_locale_parent_id_unique" ON "homepage_method_commitments_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "homepage_method_commitments_locales_parent_id_idx" ON "homepage_method_commitments_locales" USING btree ("_parent_id");
  CREATE INDEX "homepage_hero_hero_desktop_image_idx" ON "homepage" USING btree ("hero_desktop_image_id");
  CREATE INDEX "homepage_hero_hero_desktop_image_rtl_idx" ON "homepage" USING btree ("hero_desktop_image_rtl_id");
  CREATE INDEX "homepage_hero_hero_mobile_image_idx" ON "homepage" USING btree ("hero_mobile_image_id");
  CREATE INDEX "homepage_hero_hero_mobile_image_rtl_idx" ON "homepage" USING btree ("hero_mobile_image_rtl_id");
  CREATE INDEX "homepage_services_services_image_idx" ON "homepage" USING btree ("services_image_id");
  CREATE INDEX "homepage_method_method_image_idx" ON "homepage" USING btree ("method_image_id");
  CREATE INDEX "homepage__status_idx" ON "homepage" USING btree ("_status");
  CREATE UNIQUE INDEX "homepage_locales_locale_parent_id_unique" ON "homepage_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "homepage_locales_parent_id_idx" ON "homepage_locales" USING btree ("_parent_id");
  CREATE INDEX "homepage_rels_order_idx" ON "homepage_rels" USING btree ("order");
  CREATE INDEX "homepage_rels_parent_idx" ON "homepage_rels" USING btree ("parent_id");
  CREATE INDEX "homepage_rels_path_idx" ON "homepage_rels" USING btree ("path");
  CREATE INDEX "homepage_rels_categories_id_idx" ON "homepage_rels" USING btree ("categories_id");
  CREATE INDEX "_homepage_v_version_sections_order_idx" ON "_homepage_v_version_sections" USING btree ("_order");
  CREATE INDEX "_homepage_v_version_sections_parent_id_idx" ON "_homepage_v_version_sections" USING btree ("_parent_id");
  CREATE INDEX "_homepage_v_version_method_steps_order_idx" ON "_homepage_v_version_method_steps" USING btree ("_order");
  CREATE INDEX "_homepage_v_version_method_steps_parent_id_idx" ON "_homepage_v_version_method_steps" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_homepage_v_version_method_steps_locales_locale_parent_id_un" ON "_homepage_v_version_method_steps_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_homepage_v_version_method_steps_locales_parent_id_idx" ON "_homepage_v_version_method_steps_locales" USING btree ("_parent_id");
  CREATE INDEX "_homepage_v_version_method_commitments_order_idx" ON "_homepage_v_version_method_commitments" USING btree ("_order");
  CREATE INDEX "_homepage_v_version_method_commitments_parent_id_idx" ON "_homepage_v_version_method_commitments" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_homepage_v_version_method_commitments_locales_locale_parent" ON "_homepage_v_version_method_commitments_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_homepage_v_version_method_commitments_locales_parent_id_idx" ON "_homepage_v_version_method_commitments_locales" USING btree ("_parent_id");
  CREATE INDEX "_homepage_v_version_hero_version_hero_desktop_image_idx" ON "_homepage_v" USING btree ("version_hero_desktop_image_id");
  CREATE INDEX "_homepage_v_version_hero_version_hero_desktop_image_rtl_idx" ON "_homepage_v" USING btree ("version_hero_desktop_image_rtl_id");
  CREATE INDEX "_homepage_v_version_hero_version_hero_mobile_image_idx" ON "_homepage_v" USING btree ("version_hero_mobile_image_id");
  CREATE INDEX "_homepage_v_version_hero_version_hero_mobile_image_rtl_idx" ON "_homepage_v" USING btree ("version_hero_mobile_image_rtl_id");
  CREATE INDEX "_homepage_v_version_services_version_services_image_idx" ON "_homepage_v" USING btree ("version_services_image_id");
  CREATE INDEX "_homepage_v_version_method_version_method_image_idx" ON "_homepage_v" USING btree ("version_method_image_id");
  CREATE INDEX "_homepage_v_version_version__status_idx" ON "_homepage_v" USING btree ("version__status");
  CREATE INDEX "_homepage_v_created_at_idx" ON "_homepage_v" USING btree ("created_at");
  CREATE INDEX "_homepage_v_updated_at_idx" ON "_homepage_v" USING btree ("updated_at");
  CREATE INDEX "_homepage_v_snapshot_idx" ON "_homepage_v" USING btree ("snapshot");
  CREATE INDEX "_homepage_v_published_locale_idx" ON "_homepage_v" USING btree ("published_locale");
  CREATE INDEX "_homepage_v_latest_idx" ON "_homepage_v" USING btree ("latest");
  CREATE UNIQUE INDEX "_homepage_v_locales_locale_parent_id_unique" ON "_homepage_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_homepage_v_locales_parent_id_idx" ON "_homepage_v_locales" USING btree ("_parent_id");
  CREATE INDEX "_homepage_v_rels_order_idx" ON "_homepage_v_rels" USING btree ("order");
  CREATE INDEX "_homepage_v_rels_parent_idx" ON "_homepage_v_rels" USING btree ("parent_id");
  CREATE INDEX "_homepage_v_rels_path_idx" ON "_homepage_v_rels" USING btree ("path");
  CREATE INDEX "_homepage_v_rels_categories_id_idx" ON "_homepage_v_rels" USING btree ("categories_id");
  CREATE INDEX "business_settings_phones_order_idx" ON "business_settings_phones" USING btree ("_order");
  CREATE INDEX "business_settings_phones_parent_id_idx" ON "business_settings_phones" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "business_settings_phones_locales_locale_parent_id_unique" ON "business_settings_phones_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "business_settings_phones_locales_parent_id_idx" ON "business_settings_phones_locales" USING btree ("_parent_id");
  CREATE INDEX "business_settings_social_links_order_idx" ON "business_settings_social_links" USING btree ("_order");
  CREATE INDEX "business_settings_social_links_parent_id_idx" ON "business_settings_social_links" USING btree ("_parent_id");
  CREATE INDEX "business_settings_map_image_idx" ON "business_settings" USING btree ("map_image_id");
  CREATE UNIQUE INDEX "business_settings_locales_locale_parent_id_unique" ON "business_settings_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "business_settings_locales_parent_id_idx" ON "business_settings_locales" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "categories_gallery" CASCADE;
  DROP TABLE "categories_gallery_locales" CASCADE;
  DROP TABLE "categories" CASCADE;
  DROP TABLE "categories_locales" CASCADE;
  DROP TABLE "_categories_v_version_gallery" CASCADE;
  DROP TABLE "_categories_v_version_gallery_locales" CASCADE;
  DROP TABLE "_categories_v" CASCADE;
  DROP TABLE "_categories_v_locales" CASCADE;
  DROP TABLE "services" CASCADE;
  DROP TABLE "services_locales" CASCADE;
  DROP TABLE "_services_v" CASCADE;
  DROP TABLE "_services_v_locales" CASCADE;
  DROP TABLE "articles" CASCADE;
  DROP TABLE "articles_locales" CASCADE;
  DROP TABLE "_articles_v" CASCADE;
  DROP TABLE "_articles_v_locales" CASCADE;
  DROP TABLE "campaigns" CASCADE;
  DROP TABLE "campaigns_locales" CASCADE;
  DROP TABLE "campaigns_rels" CASCADE;
  DROP TABLE "_campaigns_v" CASCADE;
  DROP TABLE "_campaigns_v_locales" CASCADE;
  DROP TABLE "_campaigns_v_rels" CASCADE;
  DROP TABLE "announcements" CASCADE;
  DROP TABLE "announcements_locales" CASCADE;
  DROP TABLE "_announcements_v" CASCADE;
  DROP TABLE "_announcements_v_locales" CASCADE;
  DROP TABLE "client_references" CASCADE;
  DROP TABLE "client_references_locales" CASCADE;
  DROP TABLE "_client_references_v" CASCADE;
  DROP TABLE "_client_references_v_locales" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "media_locales" CASCADE;
  DROP TABLE "quote_requests_history" CASCADE;
  DROP TABLE "quote_requests" CASCADE;
  DROP TABLE "enquiry_artwork" CASCADE;
  DROP TABLE "reviews" CASCADE;
  DROP TABLE "newsletter_subscribers" CASCADE;
  DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "homepage_sections" CASCADE;
  DROP TABLE "homepage_method_steps" CASCADE;
  DROP TABLE "homepage_method_steps_locales" CASCADE;
  DROP TABLE "homepage_method_commitments" CASCADE;
  DROP TABLE "homepage_method_commitments_locales" CASCADE;
  DROP TABLE "homepage" CASCADE;
  DROP TABLE "homepage_locales" CASCADE;
  DROP TABLE "homepage_rels" CASCADE;
  DROP TABLE "_homepage_v_version_sections" CASCADE;
  DROP TABLE "_homepage_v_version_method_steps" CASCADE;
  DROP TABLE "_homepage_v_version_method_steps_locales" CASCADE;
  DROP TABLE "_homepage_v_version_method_commitments" CASCADE;
  DROP TABLE "_homepage_v_version_method_commitments_locales" CASCADE;
  DROP TABLE "_homepage_v" CASCADE;
  DROP TABLE "_homepage_v_locales" CASCADE;
  DROP TABLE "_homepage_v_rels" CASCADE;
  DROP TABLE "business_settings_phones" CASCADE;
  DROP TABLE "business_settings_phones_locales" CASCADE;
  DROP TABLE "business_settings_social_links" CASCADE;
  DROP TABLE "business_settings" CASCADE;
  DROP TABLE "business_settings_locales" CASCADE;
  DROP TABLE "publication_state" CASCADE;
  DROP TYPE "public"."_locales";
  DROP TYPE "public"."enum_categories_visibility";
  DROP TYPE "public"."enum_categories_status";
  DROP TYPE "public"."enum__categories_v_version_visibility";
  DROP TYPE "public"."enum__categories_v_version_status";
  DROP TYPE "public"."enum__categories_v_published_locale";
  DROP TYPE "public"."enum_services_visibility";
  DROP TYPE "public"."enum_services_status";
  DROP TYPE "public"."enum__services_v_version_visibility";
  DROP TYPE "public"."enum__services_v_version_status";
  DROP TYPE "public"."enum__services_v_published_locale";
  DROP TYPE "public"."enum_articles_visibility";
  DROP TYPE "public"."enum_articles_status";
  DROP TYPE "public"."enum__articles_v_version_visibility";
  DROP TYPE "public"."enum__articles_v_version_status";
  DROP TYPE "public"."enum__articles_v_published_locale";
  DROP TYPE "public"."enum_campaigns_type";
  DROP TYPE "public"."enum_campaigns_destination_kind";
  DROP TYPE "public"."enum_campaigns_startsat_tz";
  DROP TYPE "public"."enum_campaigns_endsat_tz";
  DROP TYPE "public"."enum_campaigns_visibility";
  DROP TYPE "public"."enum_campaigns_status";
  DROP TYPE "public"."enum__campaigns_v_version_type";
  DROP TYPE "public"."enum__campaigns_v_version_destination_kind";
  DROP TYPE "public"."enum__campaigns_v_version_startsat_tz";
  DROP TYPE "public"."enum__campaigns_v_version_endsat_tz";
  DROP TYPE "public"."enum__campaigns_v_version_visibility";
  DROP TYPE "public"."enum__campaigns_v_version_status";
  DROP TYPE "public"."enum__campaigns_v_published_locale";
  DROP TYPE "public"."enum_announcements_startsat_tz";
  DROP TYPE "public"."enum_announcements_endsat_tz";
  DROP TYPE "public"."enum_announcements_visibility";
  DROP TYPE "public"."enum_announcements_status";
  DROP TYPE "public"."enum__announcements_v_version_startsat_tz";
  DROP TYPE "public"."enum__announcements_v_version_endsat_tz";
  DROP TYPE "public"."enum__announcements_v_version_visibility";
  DROP TYPE "public"."enum__announcements_v_version_status";
  DROP TYPE "public"."enum__announcements_v_published_locale";
  DROP TYPE "public"."enum_client_references_visibility";
  DROP TYPE "public"."enum_client_references_status";
  DROP TYPE "public"."enum__client_references_v_version_visibility";
  DROP TYPE "public"."enum__client_references_v_version_status";
  DROP TYPE "public"."enum__client_references_v_published_locale";
  DROP TYPE "public"."enum_quote_requests_deadline";
  DROP TYPE "public"."enum_quote_requests_locale";
  DROP TYPE "public"."enum_quote_requests_status";
  DROP TYPE "public"."enum_reviews_locale";
  DROP TYPE "public"."enum_reviews_moderation";
  DROP TYPE "public"."enum_newsletter_subscribers_locale";
  DROP TYPE "public"."enum_users_role";
  DROP TYPE "public"."enum_homepage_sections_section";
  DROP TYPE "public"."enum_homepage_status";
  DROP TYPE "public"."enum__homepage_v_version_sections_section";
  DROP TYPE "public"."enum__homepage_v_version_status";
  DROP TYPE "public"."enum__homepage_v_published_locale";
  DROP TYPE "public"."enum_business_settings_social_links_network";`)
}
