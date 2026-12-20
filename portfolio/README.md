# fauzaan.com

Personal portfolio. Next.js 16 (App Router), React 19, TypeScript, CSS Modules, three.js.

**Run it:**
- `npm install`
- `npm run dev`
- Build check while the dev server runs: `NEXT_DIST_DIR=.next-check npx next build`

**Pages:**
- `/`: airplane-cabin landing (`app/cabin`). Scroll pulls the shade and morphs the headline per section.
- `/career`: work cards (`app/career`). Hover colours the page; click opens the company's work.
- `/travels`: 3D contour map per visited country (`app/travels`).

**Data:**
- Career content: `app/career/companies.ts`.
- Travel countries and places: `app/travels/countries.ts`, textures in `public/travels/countries/`.
- Country shapes: Natural Earth (public domain). Elevation: Terrain Tiles (Mapzen, AWS Open Data).

**Deploy:** Vercel, project root `portfolio/`, Node 24.
