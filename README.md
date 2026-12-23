# Enfilade

Website for an interior design studio. Next.js (App Router), TypeScript, Tailwind CSS, React Three Fiber, GSAP ScrollTrigger and Lenis.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
npm run lint && npm run typecheck
```

Needs Node 20.9 or newer.

## Editing content

| What | Where |
|---|---|
| Studio details, services, projects, process, form options | `src/content/site.ts` |
| Material studio colours and names | `src/content/looks.ts` |
| Colours and typefaces | `@theme` block in `src/app/globals.css`, fonts in `src/app/layout.tsx` |

**Add a project:** copy an entry in `projects`, give it a new `slug`, and put four images in `public/projects`: `<slug>-main.webp` and `<slug>-before.webp` (both 2400 x 1600, same camera position), `<slug>-detail.webp` (1200 x 1500), `<slug>-wide.webp` (1800 x 1200). Add a 1200 x 630 `public/og/<slug>.jpg`. The page, filters and sitemap update themselves.

**Use real photographs:** overwrite the files of the same name. If a project is built work, also remove the "Concept project" labels in `src/components/ProjectCard.tsx`, `src/components/EnquiryForm.tsx` and `src/app/projects/[slug]/page.tsx`, the introduction in `src/app/projects/page.tsx`, and the prefix in the project's metadata.

## Going live

The site ships with placeholder details and is hidden from search engines.

1. Replace the details in `src/content/site.ts` (phone, WhatsApp, email, address, Instagram).
2. Set `NEXT_PUBLIC_SITE_URL` to the real address, for example `https://example.com`.
3. Set `ENQUIRY_WEBHOOK_URL` (below) and send yourself a test enquiry.
4. Replace the map placeholder in `src/app/contact/page.tsx`.
5. Set `config.isLive` to `true`. This enables indexing, fills the sitemap and publishes the local business structured data. The build stops with an error if placeholder details are still there.

## Contact form

The rules are in `src/lib/enquiry.ts` and run twice: in the browser for instant feedback, and on the server before anything is sent. Property type, budget, rooms and call times are lists in `src/content/site.ts`. `form.pictures` there sets which project is shown beside the form for each property type. The three steps are `STEPS` in `src/components/EnquiryForm.tsx`.

Enquiries are sent as a JSON POST to `ENQUIRY_WEBHOOK_URL` (Zapier, Make, n8n, a CRM or your own endpoint). All delivery is in `src/lib/deliver.ts`.

Until that variable is set, nothing is delivered. The form says so and offers WhatsApp and email with the visitor's text filled in. A hidden field stops simple bots; add rate limiting (Vercel Firewall, for example) if spam appears.

## Deploying to Vercel

1. Push this folder to a Git repository and import it in Vercel. The defaults are correct.
2. Add `ENQUIRY_WEBHOOK_URL` under Settings, Environment Variables. Add `NEXT_PUBLIC_SITE_URL` once you have your own domain; until then the site uses the address Vercel gives it.
3. Deploy. Redeploy after changing either variable.

## The 3D room

- `src/three/frame.ts`: room size, and the scroll timeline as a pure function of progress, which is why it reverses exactly.
- `src/three/StoryScene.tsx`: camera keyframes, separate for wide and tall screens.
- `src/three/Enfilade.tsx`: the three rooms beyond the arch. `ENFILADE` in `frame.ts` sets their size, and `LIVING` how much of the scroll is spent before the walk through them.
- `src/three/StudioScene.tsx`: the material studio.
- `src/three/Shell.tsx`, `Furniture.tsx`, `pieces.ts`, `materials.ts`, `Lights.tsx`: the room itself.

Frames are drawn only when something changes, so an idle or off-screen room uses no GPU time. Reduced motion, missing WebGL and disabled JavaScript all get still images.

### The loader

`src/components/Loader.tsx` covers the home page while the 3D room loads, and lifts once the room is drawn. It shows once per browser session, never waits longer than `LONGEST_WAIT` (9 seconds, in `src/components/Story.tsx`), and is skipped for reduced motion and disabled JavaScript. If a 3D file fails to load, the page opens with still images instead. To see it again, open the site in a new private window.

### Regenerating images

These need Google Chrome installed. Start `npm run dev -- -p 3417` first, or set `BASE`.

```bash
node scripts/render-posters.mjs          # hero and studio stills; rerun after changing the room
node scripts/render-og.mjs               # social images
node scripts/make-floors.mjs             # terracotta, terrazzo, kota and cork textures
cd tools/render && npm install
export OIDN=/path/to/oidnDenoise        # see below
node render.mjs --views main --raw --samples 72 --scale 1.6 --jobs 1   # about 2 to 3 minutes each
node render.mjs --views detail --samples 72 --scale 1.25 --jobs 1
node render.mjs --views wide --samples 72 --scale 1.2 --jobs 1
node render.mjs --scenes process --views visit,layout,materials,build,handover --samples 48 --scale 1.2 --jobs 1 --out ../../public/process
node render.mjs --scenes monsoon-kitchen --views main --samples 14 --scale 0.5 --out /tmp/preview
```

`OIDN` points to the command-line tool in [Intel Open Image Denoise](https://github.com/RenderKit/oidn/releases), a free download. Without it the images still render, but come out softer and grainier.

`tools/render` has its own dependencies and is not part of the website build.

Asset sources are in [CREDITS.md](CREDITS.md).
