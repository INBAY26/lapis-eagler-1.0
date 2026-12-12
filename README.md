# Lapis Client

A Lapis-blue Eaglercraft launcher with every official build from 1.12.2 to 26.3, a separate
1.21.11 community lab, a smooth mountain backdrop, a draggable skin preview, an in-game
Click GUI (Right Shift), a Modrinth mod library and a local `.jar` mod catalogue
(metadata only). The game clients are stored in `clients/` and run in an in-page iframe,
so nothing redirects away.

> **Hosting note:** the generated clients are 22–75 MB each and live outside `public/`,
> so `npm run build` produces a small launcher bundle and passes the Sites 25 MiB
> per-file check. Freebuff Sites still cannot serve those files as static assets, so
> production runs the worker in `sites/`, which streams `/clients/*` from the site's R2
> bucket (`FILES`). Use `npm run build:full` for hosts that accept large files — see
> [Publish to Freebuff Sites](#publish-to-freebuff-sites).

## Run locally

```bash
npm ci
npm run prepare-clients  # downloads the four game clients and Wispcraft
npm run dev              # http://localhost:3000; Vite serves clients/ too
npm run build            # launcher only in dist/ (under the Sites 25 MiB limit)
npm run build:full       # launcher plus clients/ in dist/ (GitHub Pages, Vercel)
```

## Import .jar mods

Open **Mods** and drop one or more `.jar` files on the page, or use **Browse .jar**.
Lapis reads the mod name, version, loader, Minecraft versions and icon from
`fabric.mod.json`, `quilt.mod.json`, `META-INF/mods.toml`,
`META-INF/neoforge.mods.toml`, `mcmod.info` or `META-INF/MANIFEST.MF`. It does not run the
jar.

- The file stays in this browser in IndexedDB and is never uploaded. Use the download icon
  in the library to save it again; removing the entry deletes the stored file.
- A jar with the same mod id replaces the earlier import and keeps its on/off state.
- Enabled jars count as mods in the build and are listed in the exported manifest. The
  in-game Click GUI shows them under **JARS**, but Eaglercraft is Java compiled for the
  browser, so it cannot load Java bytecode from a jar.
- The import limit is 64 MB per jar.

## Chat spammer

Open the in-game Click GUI (**Right Shift**) and turn on **Chat Spammer**. Type the
message, set the seconds between sends, then press **START**. The overlay opens chat
with T, types the message, presses Enter and repeats until you press **STOP**, press
**Ctrl+Shift+X**, press **Escape**, or close the panel. START waits two seconds before
the first message, so you can return to the game. Ctrl+Shift+X also starts the spammer
while you play, without leaving pointer lock. Keep the tab in front and stand in a world
with chat closed. Many servers mute or kick for spam.

## Microsoft sign-in (Wispcraft)

The 26.3 client includes Wispcraft, a community add-on for Microsoft sign-in and Java
servers. Open the Click GUI (**Right Shift**) and press **MICROSOFT**.
Sign in at <https://microsoft.com/link> with the code. In **Multiplayer → Direct
Connect**, start a normal Java server with `java://` (for example
`java://mc.hypixel.net`); Eaglercraft servers still use `wss://`.

- The sign-in tokens stay in this browser's `localStorage`. Use **Remove account** on a
  shared computer.
- Game traffic goes through a Wisp relay (`wss://anura.pro/` by default). The relay can
  see connection metadata. Some servers, including Hypixel, may flag proxy traffic; use
  your account at your own risk.
- The build downloads the 1.85 MB add-on and checks its SHA-256. The file is kept out
  of the repository.
- Wispcraft is by [Mercury Workshop](https://github.com/MercuryWorkshop/wispcraft).
  The 26.3 demo bundle is by
  [astrobunnystar](https://github.com/astrobunnystar/eaglercraft-wispcraft). Its
  package declares ISC; the bundle also includes third-party code. The browser
  client still cannot run `.jar` mods.

## Modules

Right Shift opens the Click GUI. The catalogue has 22 live modules, so there are no
profile-only switches. Modules with options show a chevron in the Click GUI; their
settings apply at once and are saved in this browser.

- HUD, Fullbright, No Hurt Tint, Block Outline, Particles+, Hit Marker, Smooth Zoom and
  the Lapis Cape act on the game page.
- Toggle Sprint, Toggle Sneak, Chat Spammer and Item Duper send real keyboard and mouse
  input to the game.
- Hitboxes draws a live frame at the crosshair. Aim Assist sends a soft counter-move to
  the mouse while pointer lock is on; it does not pick targets. Reach draws a reach ruler.
  Base Finder adds contrast and a scan sweep whose rings and grid follow its options.
- PvP Bot takes over movement for practice: it strafes, W-taps and swings. Building Bot
  runs a build rhythm of sneaks, movement and right clicks. They do not spawn enemies,
  give you items or choose blocks for you. Run one bot at a time; both drive the same
  movement keys and will fight for control if you switch on both.
- Waypoints pins the direction you face with B and shows the bearing in the HUD.
- Chat Tweaks keeps a timestamped panel of the messages you send.
- Server MOTD reads the live MOTD, version and player count for the server label.
- FPS Boost sets the game pixel ratio to 1× on high-DPI screens and trims overlay effects.
  Turn it on in the launcher, or reload the client if a mid-game switch does not apply.
- Toggle Sprint, Toggle Sneak, Smooth Zoom, Waypoints, Aim Assist and both bots need a
  desktop browser with a keyboard. Smooth Zoom, Aim Assist and both bots also need
  pointer lock.
- The launcher and the Click GUI share the on/off state in `lapis.modules` and the option
  values in `lapis.module-settings`.
- A browser client cannot read game packets or world data, cannot change hit range or
  item data, and cannot draw real entity boxes. The overlay only uses the page, the
  canvas, network status and input events. Item Duper is a hotbar macro; its three methods
  run different key and click sequences, but it does not create items.

## Upload with Vercel Drop (no Git)

1. Run `npm ci` and then `npm run build:full`. This creates `dist/` with root-relative
   asset paths and the generated clients.
2. Drag the `dist` folder onto <https://vercel.com/drop> and deploy. Sign in and claim the
   project to keep it.

Vercel Drop takes up to 100 MB per file and 1 GB per drop, so this project fits. The
Hobby plan is for personal, non-commercial projects.

## Upload to GitHub Pages

This repo ships `.github/workflows/pages.yml`, which builds the site with the correct base
path and publishes `dist/` on every push to `main` (or `master`). The workflow downloads
the four game clients with `npm run prepare-clients`, so they do not need to be in the
repository.

1. Create an **empty public** repository on GitHub — no README and no `.gitignore` — because
   Pages on the free plan requires a public repo.
2. The workflow enables Pages on its first run. If the repository blocks that, set
   **Settings → Pages → Source: GitHub Actions** once.
3. From a fresh copy of this folder, commit and push. If the folder still contains a
   `.git` file or folder from wherever it was exported, delete it first, then:

   ```bash
   git config user.name "Your Name"
   git config user.email "you@example.com"
   git init -b main
   git add .
   git commit -m "Lapis Client"
   git remote add origin https://github.com/<you>/<repo>.git
   git push -u origin main
   ```

   Or, with the GitHub CLI, create and push in one step:

   ```bash
   gh repo create <repo> --public --source=. --remote=origin --push
   ```

4. **Actions → Deploy to GitHub Pages** runs automatically. A project site appears at
   `https://<you>.github.io/<repo>/`; a repo named `<you>.github.io` appears at
   `https://<you>.github.io/`.

The first push is small: `clients/` is ignored and the workflow downloads the four game
clients during the build. The generated files are 22–75 MiB each, so never add them with
the github.com uploader; it rejects files over 25 MiB.

## Publish to Freebuff Sites

Live at <https://mc2web-lapis.freebuff.site> — site
`03a8cc0e-9d52-401f-9a9c-ce9fce5649c4`, production environment, R2 binding `FILES`.

> **Deploy from `sites-dist`, not the Publish button.** The Publish button now builds
> cleanly because `npm run build` leaves the clients out. But its deploy ships a
> static-only worker, so `/clients/*.html` would not resolve. The manifest deploy below
> keeps the worker that streams clients from R2. A Publish click replaces that worker.

Freebuff Sites (Cloudflare Workers) caps a single static file at 25 MiB, and the four
generated clients are 22–74.5 MiB each. The Sites bundle ships only the launcher as
static assets; `sites/worker.js` streams `/clients/*.html` from the site's R2 bucket
(`FILES`). The clients are kept in `clients/`, not `public/`, so the automatic build
cannot copy them in and fail the 25 MiB check.

```bash
npm run build:sites     # -> sites-dist/: launcher + worker, no file over 25 MiB
```

Ask the agent to deploy `sites-dist/manifest.json` to the production environment and
publish it. Ignore the Sites panel's **Preview** button: only production is deployed, and
preview would need its own bucket and seed.

The four clients are already in R2. After `npm run prepare-clients` regenerates them in
`clients/`, upload them again — the upload route only exists in a throwaway build:

```bash
npm run build:sites:seed     # bundle with a one-off upload route; it prints the seed JSON path
# deploy that bundle to the environment and publish it
npm run seed:clients -- https://mc2web-lapis.freebuff.site /tmp/lapis-seed.json
npm run build:sites          # deploy again: the upload route is gone
```

Clients are served with `max-age=300`, so allow five minutes (or hard-refresh) before a
re-upload shows at the edge.

### Custom domain

`mc2browser-lapis.cc.cd` is connected to production but still shows
`verification_required`. Its DNS provider returns NS records for the name instead of the
CNAME and `_freebuff` TXT record that Sites asks for. Only the domain owner can change
that.

1. In **Sites → this site → Production → Domains**, copy the current CNAME target and
   the `_freebuff.mc2browser-lapis.cc.cd` TXT value. Production must stay published, or
   the domain stays offline even with correct DNS.
2. At the DNS provider, remove the conflicting NS records, add the CNAME and the TXT
   record, and set the CNAME to DNS-only if the provider proxies it.
3. Run the panel's connection check, then wait for DNS and HTTPS (up to 24–48 hours)
   before making the address primary.

Sites only accepts a subdomain, not an apex domain. Nothing in this build is
hostname-bound — assets are root-absolute and client URLs relative — so it serves the
same at any domain root.

### Sites notes

Each environment has its own R2 bucket, and only production is deployed; the preview
environment has no bucket or build. Sites appends its analytics beacon to HTML
navigations, so a browser copy of a client is the stored file plus that script; fetching
the URL directly returns the exact stored bytes.

## Hosting limits

- The generated clients are about 218 MB in total; the largest is 74.5 MiB. They are
  not committed. The Pages workflow downloads them, and the site artifact is under the
  1 GB Pages limit.
- GitHub Pages allows a 1 GB published site and a soft 100 GB/month bandwidth limit.
  A full 26.3 load is 74.5 MiB, so that is roughly 1,300 loads per month.
- Freebuff Sites and Cloudflare Pages cap a single static file at 25 MiB, so 26.3
  (74.5 MiB), 26.2 (73.3 MiB) and 1.21.11 (46.6 MiB) cannot be plain static assets
  there. This project gets around it on Freebuff Sites by serving the clients from R2
  (see above); static-only hosts such as Cloudflare Pages still cannot take them.
- Netlify Drop works best under 50 MB total and can stall on files over 10 MB.
