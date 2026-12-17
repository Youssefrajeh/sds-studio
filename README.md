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

Next.js (App Router, route handlers, TypeScript, Tailwind) and MongoDB Atlas.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000.

The scripts use webpack with the WebAssembly compiler as a fallback, so the app
also runs on Windows PCs where Smart App Control blocks Next.js's native compiler.

With no `MONGODB_URI` the app runs in **demo mode** and saves data in the
browser.

## Styles

Tailwind is prebuilt into `src/app/globals.css`, so the app runs without
Tailwind's native binaries. After you add or change Tailwind classes, run
`npm run css` (or `npm run css:watch` while you work) on a machine that allows
native Node modules. Edit `src/styles/tailwind.css`, never `globals.css`.

For the fastest experience (for example to show the app to someone), run a
production build instead of dev mode:

```bash
npm run demo
```

## Connect MongoDB

1. Create a free cluster on MongoDB Atlas (M0).
2. In Atlas, add a database user, and add your IP under **Network Access**.
3. Copy `.env.example` to `.env.local` and set:
   - `MONGODB_URI`: from **Connect > Drivers**, with your database user's password
   - `AUTH_SECRET`: any random string of 32+ characters
4. Restart `npm run dev`, create an account, and fill in your company details.

The app's API routes (`src/app/api`) are the only code that talks to MongoDB.
Every query is filtered by the signed-in user's company, so companies never see
each other's data. Passwords are hashed with scrypt, and sessions are signed
cookies.

## Database

| Collection | Holds |
| --- | --- |
| companies | Customer companies (SDS supplier details) |
| users | Email, password hash, company |
| raw_materials | A company's own chemicals, with hazard classes embedded |
| products | Products, with the formula (ingredients) embedded |
| sds_documents | Issued SDS versions, English and French |

The starter library of raw materials and the H/P statement wording live in
code (`src/lib/library.ts`, `src/lib/statements.ts`), so every company gets them
without copying data. The library has 47 common cleaning and detergent
materials. Entries marked Health Canada use the concentration limits from
Health Canada's WHMIS hazardous substance assessments; the rest are typical
supplier classifications. Check every entry against the actual supplier SDS.

## Scripts

- `npm test`: classification tests
- `npm run css`: rebuild the Tailwind styles
- `npm run build`: production build

## Next steps

- Generate the PDF on the server and store it
- More hazard classes: acute toxicity, flammable liquids, corrosive to metals
- Import ingredient data from supplier SDS PDFs
- Stripe billing for monthly plans
