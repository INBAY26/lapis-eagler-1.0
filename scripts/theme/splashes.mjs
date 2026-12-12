import fs from 'node:fs';

/**
 * Splash lines for the main menu, replacing the random Eaglercraft and
 * Minecraft lists. The main menu picks one line each launch. The website
 * reads the same file, so both stay in sync.
 */
const SPLASH_LINES = JSON.parse(
  fs.readFileSync(new URL('../../src/data/splashes.json', import.meta.url), 'utf8'),
);

export const SPLASHES_TXT = Buffer.from(`${SPLASH_LINES.join('\r\n')}\r\n`, 'utf8');
