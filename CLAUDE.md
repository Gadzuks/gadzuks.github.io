# Project: joedemaria.com

Personal portfolio site for Joe DeMaria.

## Stack

- **Framework:** React 19 with Vite 7
- **Styling:** Tailwind CSS 4 (via `@tailwindcss/vite` plugin)
- **Animation:** Motion (framer-motion successor) + DialKit for tuning
- **Hosting:** Vercel (project `portfolio` under `joedemaria-projects`) with custom domain (joedemaria.com)
- **Deploy:** Vercel auto-deploys on push to `master` (personal Vercel account, not the work one)

## Commands

- `npm run dev` — start dev server
- `npm run build` — production build to `dist/`
- `npm run preview` — preview production build locally

## Project Structure

- `src/` — React components and styles
- `src/caseStudies/` — case study pages. `index.js` is the registry the home page lists and `/work/<slug>` routes from (each page is code-split); `components.jsx` holds the shared layout, sections, figures and TODO markers; each study gets its own folder with its demos
- `src/kit/` — the Stageshow kit (faux product UI demos), copied from the skill. Import parts file by file (see `src/caseStudies/definitions/demos/kit.ts`) so a page only ships the CSS it uses
- `public/` — static assets served at root (images)
- `public/pictures/` — images (headshots, project mockups, favicon)

## Case study demos

- Built with the Stageshow skill: `npx skills add benjitaylor/skills --skill stageshow` (installs to `.agents/skills/stageshow`, which is gitignored; `skills-lock.json` pins the version)
- Film on the real page with the skill's scripts, e.g. `node .agents/skills/stageshow/scripts/film.mjs "http://127.0.0.1:5173/work/<slug>" --select '.<demo>' --gate` at `--width 1280` and `--width 390`
- `npm run typecheck` checks the kit and the demos
- `vercel.json` rewrites `/work/*` to the SPA

## Conventions

- Use Tailwind utility classes for styling; avoid custom CSS unless necessary
- Keep components in `src/` (flat structure for now, organize into folders as it grows)
- Static assets go in `public/`, referenced with absolute paths (e.g., `/pictures/foo.png`)
- Use Motion for animations, DialKit for tuning animation values during development

## Motion + Drag Rules

- Import from `"motion/react"` (not `"motion"`)
- Never set `transform` as a string on a `motion.div` — Motion owns `transform`
- Use CSS `translate` property for centering (separate from Motion's `transform`)
- Separate entrance animations and drag onto different `motion.div` layers (entrance on outer, drag on inner) — they fight over `x`/`y` if on the same element
- Parent z-index matters: children's `zIndex` can't escape a parent with `z-index: auto`
- Use `pointer-events-none` on containers, `pointer-events: auto` on individual interactive items
- Use `overflow-x-hidden` on root (not `overflow-hidden` on sections) so dragged items can escape their section
- Expose all animation values through DialKit in the parent component, pass as props to children
