# SDS Studio

WHMIS 2015 safety data sheets for small Canadian manufacturers. Enter a product's
formula, and SDS Studio classifies the mixture and builds a 16-section SDS in
English and French.

## What it does

- **Raw materials**: enter each chemical once from its supplier SDS (CAS number,
  hazard classes, specific concentration limits). Comes with a starter library of
  common detergent materials.
- **Products**: enter the formula as percent by weight. Hazards update live.
- **Classification**: skin corrosion/irritation and serious eye damage/eye
  irritation for mixtures, using the GHS additivity method that the Hazardous
  Products Regulations (Part 8) follow, with specific concentration limits. Every
  result shows how it was calculated.
- **SDS**: 16 sections, English and French, pictograms, signal word, H and P
  statements, prescribed concentration ranges for section 3, print or save as PDF,
  and version history.
- **Other hazards** (flammability, acute toxicity, etc.) are flagged for manual
  review. They are not calculated yet.

The supplier stays responsible for the accuracy of each SDS. Check library data
against your suppliers' own SDSs.

## Stack

Next.js (App Router, TypeScript, Tailwind) and Supabase (Postgres, Auth, Row
Level Security).

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000.

The scripts use webpack with the WebAssembly compiler as a fallback, so the app
also runs on Windows PCs where Smart App Control blocks Next.js's native compiler.

With no Supabase keys the app runs in **demo mode** and saves data in the
browser.

## Styles

Tailwind is prebuilt into `src/app/globals.css`, so the app runs without
Tailwind's native binaries. After you add or change Tailwind classes, run
`npm run css` (or `npm run css:watch` while you work) on a machine that allows
native Node modules. Edit `src/styles/tailwind.css`, never `globals.css`.

## Connect Supabase

1. Create a project at supabase.com.
2. In the SQL editor, run `supabase/migrations/001_schema.sql`, then
   `supabase/seed.sql`.
3. Copy `.env.example` to `.env.local` and fill in the project URL and anon key
   (Project Settings > API).
4. Restart `npm run dev`, create an account, and enter your company name.

Each company only sees its own products and materials (Row Level Security).
Library materials (`company_id` null) are shared and read-only.

## Database

| Table | Holds |
| --- | --- |
| companies | Customer companies (SDS supplier details) |
| users | App users, linked to a company |
| raw_materials | Chemicals: name, CAS, supplier SDS link |
| hazard_classes | A material's hazard classes and specific limits |
| hazard_statements | H-code wording in English and French |
| products | Products, plus free text for SDS sections |
| product_ingredients | Formula: material and percent by weight |
| sds_documents | Issued SDS versions |

## Scripts

- `npm test`: classification tests
- `npm run seed:sql`: rebuild `supabase/seed.sql` from `src/lib/library.ts`
- `npm run build`: production build

## Next steps

- Generate the PDF on the server and store it in Supabase Storage
- More hazard classes: acute toxicity, flammable liquids, corrosive to metals
- Import ingredient data from supplier SDS PDFs
- Stripe billing for monthly plans
