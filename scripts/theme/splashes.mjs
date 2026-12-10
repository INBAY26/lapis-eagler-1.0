/**
 * Splash lines for the main menu, replacing the random Eaglercraft and
 * Minecraft lists. The main menu picks one line each launch.
 */
export const SPLASH_LINES = ['lapis client', 'made by lapis2blue', 'lapis client on top'];

export const SPLASHES_TXT = Buffer.from(`${SPLASH_LINES.join('\r\n')}\r\n`, 'utf8');
