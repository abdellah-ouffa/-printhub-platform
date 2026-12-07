# PrintHub website and admin

Next.js storefront, Payload admin and PostgreSQL in one application. It runs locally with Docker. Nothing is deployed.

## Start it

You need Docker Desktop and Node on the computer. Run these commands from this folder.

```powershell
node scripts/create-env.mjs
docker compose build
docker compose up -d --wait app
docker compose run --rm demo-import
```

| Address                     | What it is                                                                               |
| --------------------------- | ---------------------------------------------------------------------------------------- |
| http://localhost:3000       | The website. This is the single entry point; every page is reachable from its navigation |
| http://localhost:3000/admin | Staff admin                                                                              |

The demo staff e-mail addresses and their shared local password are in `.env` (`DEMO_*`). That file holds secrets: do not share or commit it.

The first build takes about 10 minutes. `create-env` leaves an existing `.env` alone. The import skips records that already exist, so it can be run again safely.

Stop with `docker compose down`. Adding `-v` also deletes the local database and all uploaded files.

## Admin branding

The login shows the PrintHub logo directly on an ivory page, and the admin menu has a small PrintHub signature. The code is in `src/components/admin/AdminBrand.tsx`, `src/styles/admin-brand.css`, and `admin.components` / `admin.meta` in `src/payload.config.ts`.

- `public/brand/printhub-logo-clean.webp` is a transparent crop of `brand-source/printhub-logo-master.webp`. The pressed-in edge is drawn in CSS, not in the image.
- The website and admin share one browser icon, made from `brand-source/printhub-icon-master.webp`: `icon.png`, `favicon.ico` and `apple-icon.png` in `src/app`. The admin menu uses the same `icon.png`.
- The login and password pages always use the light palette, because the black lettering would disappear on a dark page. The rest of the admin still follows the chosen theme.
- The styles rely on Payload's class names. Check the login page after each Payload update.

After changing branding, rebuild and restart the app to update the running Docker image:

```powershell
docker compose build app
docker compose up -d --wait app
```

Regenerate the Payload import map using `npm run generate` in the tools environment when updating custom component references.

## Staff roles

| Role   | Can do                                                               |
| ------ | -------------------------------------------------------------------- |
| Admin  | Everything, including accounts, deletions and the demo flag          |
| Editor | Content, images, campaigns, clients, review moderation               |
| Sales  | Quote requests and customer files. Reads content but can't change it |

## Publishing

1. Open a collection in the admin and choose **Create New**.
2. Fill in the French text. Switch **Locale** at the top right to add Arabic and English.
3. **Save Draft**, then use the preview button. Drafts and previews are visible to signed-in staff only.
4. **Publish changes**. The website shows the change on the next page load, with no rebuild.

- A page exists in a language only when it has a title in that language. French is never shown as a stand-in for a missing translation.
- **Visibilité** hides or archives a record without deleting it.
- To unpublish, use **Unpublish**. If the language you are viewing has no translation yet, choose the all-languages option.
- Drag rows in a list to reorder categories, services, campaigns and clients. Drag gallery rows inside a category.
- Campaigns and announcements have start and end times in Marrakech time. They are checked on every page load.
- A promotion can't be published until its conditions are filled in and marked approved.
- Links from campaigns, announcements, offers and the product menu only lead to pages visitors can open in that language: published, visible, translated, not demo content when demo content is off, and, for articles, past their release date. Otherwise a campaign or offer opens the quote request and an announcement shows without a link. The link comes back by itself once the page is available. Signed-in staff previewing the site follow links to drafts too. The rules are in `src/domains/publishing/destination.ts`.
- A real client can't be published until their agreement is recorded.

## Social links

**Coordonnées → Réseaux sociaux** controls the "Suivez-nous" section and the mobile-menu icons. Edit, add or remove a row and save; the website changes on the next page load. With no rows, both are hidden.

The first import on an empty database adds temporary links to the Facebook, Instagram and YouTube home pages. Replace them with PrintHub's own pages before going live. Later imports leave existing settings alone, including removed links.

## Product menu

**Catalogue → Menu produits** controls the bar under the header and the product list in the mobile menu. Nothing is fixed in the code: categories, columns, products, names, descriptions, labels, images and links can be added, changed, reordered, hidden or deleted, in three languages, with no limit on their number. Administrators can delete; editors can hide. Drag the list to reorder the tabs. The bar takes a second row when one is full, and disappears when no category is visible.

The bar sits under the header and scrolls away with the page. One panel of fixed height stays open while the visitor moves between tabs, and its content and image crossfade. Each category can have an icon, chosen in the admin from the list in `menuIcons.ts` and drawn in `MenuIcon.tsx`. Products that do not fit are split over pages with arrows (`src/components/navigation/menuPages.ts`). The short delays in `useHoverMenu.ts` ignore accidental passes and let the pointer reach the panel diagonally.

Images of any shape are shown whole over a blurred backdrop. Without an image, a product shows its category's. Without a page, or if that page is hidden, it opens the quote form. Tab names are split over two lines after the first word, or after "&".

The starting content is the `menu` part of `demo-content/dataset.json`, with the owner's `product-*.webp` images. `npm run import:menu` adds it only when the menu is empty. `npm run replace:menu` deletes the demo categories, including edits made to them, imports the starting content again and removes the retired `menu-*.webp` images. It refuses to run when staff have created their own categories.

### Special offers

The homepage section "Vos supers promos" comes right after the catalogue. Staff manage the cards in Marketing › Supers promos: title, badge, short text, optional price, image, the page opened on click, and optional start and end dates. An offer disappears by itself after its end date. Without a price, the card says "Prix sur demande"; without a page, it opens the quote request. A price, conditions (for example "Hors frais de pose") or a badge with a figure such as "−20 %" can only be published once **Prix, remise et conditions approuvés par PrintHub** is ticked; until then they are never shown. Badges without a figure, such as "Promo" or "Nouveau", need no approval. The section title is edited in Page d’accueil › Supers promos, where `{year}` is replaced by the current year in Morocco's time zone. Left empty, the title falls back to "Offres exclusives — Vos supers promos {year}". The section is hidden when no offer is active. `npm run import:offers` adds the four demo offers, made from the owner's promo pictures, only when there are no offers yet.

### Client logos

The homepage shows client logos in three rows that move slowly, the middle one in the opposite direction, once there are at least 15 logos; with fewer, a single row moves. Each row repeats itself to fill wide screens, and stops when the mouse is over it, when it is dragged or focused with the keyboard, or when the visitor presses Pause. With reduced motion, the logos are shown as a still grid. Rows are split in `src/domains/clients/logoRows.ts` and drawn by `src/components/clients/ClientRail.tsx`. The 24 demo logos are fictional companies; `npm run import:clients` adds the missing ones and leaves existing clients unchanged.

### Services

The homepage section and the Services page share one interactive index (`src/components/services/ServiceIndex.tsx`). On large screens, a framed photo stays beside the list: hovering or focusing a service prints its photo with a cyan, magenta and yellow print head sweeping across (`PrintedImage.tsx`). Clicking a service opens its summary, its product chips and a link to its page; on phones the photo appears inside the opened service. While nobody interacts and the photo is on screen, the index previews each service in turn, with a thin CMYK line under the current one; the first hover, click or focus stops it for good. Visitors who reduce motion get a simple fade and no rotation.

Everything comes from Catalogue › Services: the order, name, summary (180 characters), main photo (landscape 4:3), an optional second photo shown on the service page, the projects it suits and up to six "Produits phares". The project chips above the list ("Ouvrir un commerce", "Préparer un événement"…) only show projects used by at least one service, and choosing one fades the services that do not fit. A product chip links to its linked category, or else to the menu product or catalogue category with the same name, or is shown without a link. Without chips, a service lists the categories linked to it.

The ten demo photos in `demo-content/images/service-*.webp` are AI illustrations to be replaced with real workshop photos. `npm run import:services` adds missing services and the new photos, and only fills fields that are still empty or still hold the original demo photo, so changes made in the admin are kept.

### Search engines and speed

Every page has its own title, a description of at most 160 characters, a canonical address, links to its French, Arabic and English versions, and a share picture for social networks (the page's own photo, or `public/brand/og-default.jpg`). Titles for services, collections and articles follow the patterns in the `seo` messages, such as "Enseignes & signalétique à Marrakech — PrintHub". Google also receives structured data (`src/domains/seo/structuredData.ts`): the business (`LocalBusiness`, built from Réglages › Entreprise, with Marrakech, Morocco as locality) and the website on the homepage and contact page, the list of services, each service, each article, and the breadcrumb of every page that shows one. `/sitemap.xml` lists every page in the three languages and `/robots.txt` points to it. While `SHOW_DEMO_CONTENT=true`, robots.txt and every page ask search engines not to index the site, so the demo content never appears in results; set it to `false` at launch.

Fonts are served by the site itself. Instrument Sans and Instrument Serif go through `next/font` (`src/app/(site)/[locale]/fonts.ts`), which preloads them and gives the fallback font the same proportions, so text does not jump when the fonts arrive. The Arabic fonts are in `public/fonts` (SIL Open Font License, copies included) and are preloaded only on Arabic pages. Uploaded images are reduced on upload to at most 2560 pixels in WebP, with five smaller copies from which each browser picks the one it needs; images near the top of a page load first and the others only when they come close to the screen. Images are cached by browsers for a day, fonts for a year.

## Contact page

Its title and introduction come from **Page d’accueil → Contact**, its photo from the **Méthode** section, and its details from **Coordonnées**. Messages are saved in **Demandes de devis**, like quote requests, with no product, size or chosen deadline. `src/styles/contact.css` holds the form style shared with the quote form.

## Demo content

Imported records carry **Contenu de démonstration**. They appear only when `SHOW_DEMO_CONTENT=true`, and the site then shows a notice and asks search engines not to index it. With `false`, demo records are hidden and can't be published, and the import refuses to run. Only an admin can change the flag.

## How it is organised

| Folder                       | Contents                                                                                                                                 |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `src/domains`                | Business rules, collections and queries by area: catalog, campaigns, clients, content, enquiries, community, media, identity, publishing |
| `src/components`             | React components                                                                                                                         |
| `src/app/(site)`             | Public pages in `/fr`, `/ar`, `/en`                                                                                                      |
| `src/app/(payload)`          | Admin and its API                                                                                                                        |
| `src/app/forms`              | Public form endpoints                                                                                                                    |
| `src/messages`               | Interface text in three languages                                                                                                        |
| `src/import`, `demo-content` | Demo import and its source images                                                                                                        |
| `src/migrations`             | Database migrations                                                                                                                      |
| `tests`, `e2e`               | Unit tests and browser tests                                                                                                             |

The Payload collections are the only content model. `src/payload-types.ts` is generated from them.

### How published content refreshes

Every content change also writes a new revision stamp, in the same database transaction. Each page request reads the stamp and reuses cached results only if they belong to it. This works with several application copies and needs no shared cache. Staff previews bypass the cache.

### Enquiries

Requests are validated on the server and saved with their files in one transaction. A submission key with a unique database constraint stops double submissions. Files are checked by content, given random names, stored apart from public images and served only to admin and sales accounts.

## Commands

Local Node is older than Payload requires, so run the project's commands in the tools image:

```powershell
docker compose build migrate
docker run --rm printhub-tools npm run verify
docker run --rm printhub-tools npm run check:licenses
```

`verify` runs formatting, lint, types, the no-comments check and unit tests.

Browser tests use the installed Chrome and need the site running with demo content:

```powershell
cd e2e
npm ci
npm test
```

They create and remove their own records. If one fails midway, it can leave a test record behind.

### Changing the content model

1. Edit the collection.
2. In a Node 24 container with the project mounted, run `npm run generate`, then `npm run migrate:create -- name-of-change`.
3. Review the generated SQL, rebuild, and run `docker compose up -d --wait app`. Migrations run before the application starts.

Migrations use the database owner account. The application uses a separate account that can read and write rows but can't change the schema.

## Known limits

- **E-mail:** not configured. Nothing is sent, including password resets. An admin sets passwords in the admin.
- **Customer accounts:** the page says the area is coming soon.
- **Staff MFA:** not included. Needed before going live.
- **Map:** no map image yet. Upload a licensed one under **Coordonnées**. The address, coordinates and directions links work.
- **Rate limiting:** kept in memory per application copy. Use a trusted reverse proxy that sets `X-Forwarded-For`.
- **Changed page addresses:** old addresses aren't redirected.
- **Adobe Illustrator files:** customers can attach PDF, JPG, PNG and WebP. An `.ai` file works only if it was saved PDF-compatible, and it is stored as a PDF.
- **Virus scanning, backups and monitoring:** not set up.
- **Public images:** anyone with the exact address of a public image can open it, even if its page is unpublished. Don't upload confidential files as images.
- **Licences:** `sharp` uses libvips (LGPL) as a separate library. The rest are permissive licences, listed by `check:licenses`.
- **Dependency audit (7 December 2026):** the audit found 12 advisories. Updating `vitest` to 4.1.12 (tests only) and `monaco-editor` (inside the admin, now without the vulnerable DOMPurify) fixed 4, including the only critical one. 8 remain, 3 high and 5 moderate, all inside Payload packages. The high ones come from `happy-dom`, used by Payload's rich-text editor package to convert HTML; this site never passes visitor HTML to it. The moderate ones come from an old `esbuild` in Payload's database tooling, used only when creating migrations, never by the running site. npm can only "fix" them by downgrading Payload, so they stay until Payload updates them. Check again before going live.
