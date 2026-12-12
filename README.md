# Lapis Client

Live at <https://inbay26.github.io/lapis-eagler-1.0/>. GitHub Pages is the default
deployment; every push to `main` rebuilds it with `.github/workflows/pages.yml`.

A Lapis-blue Eaglercraft launcher with every official build from 1.12.2 to 26.3, a separate
1.21.11 community lab, an in-game Click GUI (Right Shift) and a local `.jar` catalogue.
Clients run in an in-page iframe; nothing redirects away.

## Real Java servers (Donut SMP, Mace SMP)

The launchpad has **DONUT SMP** and **MACE SMP** presets. They open the Wispcraft Java
client, add the server in Wisp mode and open the sign-in panel. Type a plain host or
`java://host` in **Server address**; use `wss://` for an Eaglercraft server.

- You need a Microsoft account that owns **Minecraft: Java Edition**. A Microsoft account
  without Java ownership cannot join online-mode servers.
- Sign in in the Wispcraft panel, then choose the server in **Multiplayer**. The relay
  defaults to `wss://anura.pro/`; change it under **Wisp Settings** if needed.
- The Java client is Eaglercraft 26.3. The server must accept 26.3.
- The Java page is served locally from `clients/eaglercraft-26.3-java.html` with its
  `assets.epk` and `sounds.epk`. It is the Wispcraft build by
  [astrobunnystar](https://github.com/astrobunnystar/eaglercraft-wispcraft); the Lapis
  launcher only adds the preset. It is not themed by Lapis.

## Run locally

```bash
npm ci
npm run prepare-clients   # downloads the game clients, Java page and assets
npm run dev               # http://localhost:3000
npm run build:full        # launcher plus clients/ in dist/ (GitHub Pages)
```

`npm run build` makes a launcher-only bundle under the Sites 25 MiB limit. The generated
files are about 290 MB in total and are not committed; `clients/` is ignored. Never upload
them with the github.com uploader; it rejects files over 25 MiB.

## Hosting

GitHub Pages is the default: `.github/workflows/pages.yml` downloads the clients and
publishes `dist/` on every push to `main`. Freebuff Sites serves the four official clients
from R2; the Java page and its two `.epk` assets are only in the GitHub Pages artifact, so
the Java presets do not work on the Sites deployment.

## Credits

Wispcraft is by [Mercury Workshop](https://github.com/MercuryWorkshop/wispcraft) (ISC).
The 26.3 Wispcraft demo bundle and the Java page are by
[astrobunnystar](https://github.com/astrobunnystar/eaglercraft-wispcraft). The browser
client cannot run `.jar` mods; jars are catalogued as metadata only.
