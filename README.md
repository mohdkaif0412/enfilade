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

The rooms are modelled in Blender and their light is worked out there too. The site stores that light in layers (daylight, sun, each lamp) and mixes them, so day can turn into evening, lamps come on one by one, and walls, floor and sofa can take any colour. No lights or shadows are calculated in the browser, which is why it stays fast.

- `src/three/frame.ts`: room size, and the scroll timeline as a pure function of progress, which is why it reverses exactly.
- `src/three/StoryScene.tsx`: camera keyframes, separate for wide and tall screens.
- `src/three/Room.tsx`: the living room. `ARRIVE` sets when each piece settles, `DAY` and `EVE` how bright each layer is.
- `src/three/Enfilade.tsx`: the three rooms beyond the arch, fetched once the living room is on screen.
- `src/three/StudioScene.tsx`: the material studio.
- `src/three/baked.ts`: the one shader. `src/three/surfaces.ts`: colour, roughness and texture of every material.
- `public/room`: models, light and textures. `public/room/lite` is the smaller set for phones.

Frames are drawn only when something changes, plus a slow breeze in the curtains and leaves on desktop while the room is on screen. Sharpness drops if a device cannot keep up. Reduced motion, missing WebGL and disabled JavaScript all get still images.

### The loader

`src/components/Loader.tsx` covers the home page while the 3D room loads, and lifts once the room is drawn. It shows once per browser session, never waits longer than `LONGEST_WAIT` (9 seconds, in `src/components/Story.tsx`), and is skipped for reduced motion and disabled JavaScript. If a 3D file fails to load, the page opens with still images instead. To see it again, open the site in a new private window.

### Regenerating images and rooms

Stills of the live room need Google Chrome. Start `npm run dev -- -p 3417` first, or set `BASE`.

```bash
node scripts/render-posters.mjs     # hero and studio stills; rerun after any change to the room
node scripts/make-swatches.mjs      # studio swatches
node scripts/render-og.mjs          # social images
node scripts/make-floors.mjs        # terracotta, terrazzo, kota and cork textures
```

Rooms and project pictures need Blender 4.5, `toktx` from KTX-Software 4.4, and the Poly Haven files listed in `CREDITS.md` (glTF, 1K) in one folder as `models/<name>/` and `tex/<name>_{diff,nor,rough}.jpg`.

```bash
export BLENDER=/path/to/blender TOKTX=/path/to/toktx ASSETS=/path/to/assets
tools/bake/run.sh /tmp/rooms                       # model, bake, pack, compress: about 5 minutes on an M-series Mac
tools/bake/run.sh /tmp/rooms bpe living,solo       # rebake only some groups
tools/bake/run.sh /tmp/rooms spe                   # only redo the light along cushion seams
export DRAWN=/tmp/rooms/drawn
tools/stills/all.sh /tmp/stills                    # all project and process pictures
node scripts/place-stills.mjs /tmp/stills          # compress them into public/
```

Furniture is in `tools/bake/furniture.py`, the live rooms in `tools/bake/rooms.py`, the six project rooms in `tools/stills/sets.py`.

Asset sources are in [CREDITS.md](CREDITS.md).
