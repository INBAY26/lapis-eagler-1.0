# Lapis Client

Live site: <https://inbay26.github.io/lapis-eagler-1.0/>. GitHub Pages is the default
deployment; every push to `main` rebuilds and publishes it with
`.github/workflows/pages.yml`.

A Lapis-blue Eaglercraft launcher with every official build from 1.12.2 to 26.3, a separate
1.21.11 community lab, a smooth mountain backdrop, a draggable skin preview, and an in-game
Click GUI (Right Shift), a Modrinth mod library and a local `.jar` mod catalogue

metadata only). The game clients are stored in `clients/` and run in an in-page iframe,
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
npm run prepare-clients  # downloads the four game clients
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

// The following is the same as the read file. A line is kept here for the context.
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

The 26.3 client can load Wispcraft on demand. The game starts without the add-on; the
overlay downloads and starts it only when you press **MICROSOFT** in the Click GUI
(**Right Shift**). Sign in at <https://microsoft.com/link> with the code. In
**Multiplayer → Direct Connect**, start a normal Java server with `java://` (for
example `java://mc.hypixel.net`); Eaglercraft servers still use `wss://`.

- The sign-in tokens stay in this browser's `localStorage`. Use **Remove account** on a
  shared computer.
- Game traffic goes through a Wisp relay (`wss://anura.pro/` by default). The relay can
  see connection metadata. Some servers, including Hypixel, may flag proxy traffic; use
  your account at your own risk.
- The 26.3 page is the official client. `prepare-clients` downloads the Wispcraft
  26.3 demo bundle (1.85 MB) and checks its SHA-256; the client loads it only on
  demand, so an add-on fault cannot stop the game from starting.
- A broken or blocked `wispcraft.js` shows **WISP FAILED** on the button and leaves
  the game running. Reload the page to try again.
- Wispcraft is by [Mercury Workshop](https://github.com/MercuryWorkshop/wispcraft).
  The 26.3 demo bundle is by
  [astrobunnystar](https://github.com/astrobunnystar/eaglercraft-wispcraft). Its
  package declares ISC; the bundle also includes third-party code. The browser
  client still cannot run `.jar` mods.

## Real Java servers (Donut SMP, Mace SMP)

The launchpad has **DONUT SMP** and **MACE SMP** presets. They open the Wispcraft Java
client, add the server in Wisp mode and open the sign-in panel. Type a plain host or
`java://host` in **Server address**; use `wss://` for an Eaglercraft server.

-