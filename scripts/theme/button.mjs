import { writePNG } from './png.mjs';

/* Colours taken from the lapis lazuli item texture. Each ramp runs from the
   black outline, through the deep lapis body, to the pale top shine. */
const RAMP = {
  normal: [[0, [207, 228, 255]], [2, [156, 192, 255]], [5, [111, 147, 239]], [10, [74, 114, 221]], [15, [49, 89, 196]], [19, [29, 61, 146]]],
  hot: [[0, [238, 247, 255]], [2, [201, 224, 255]], [5, [158, 192, 255]], [10, [109, 151, 245]], [15, [74, 116, 224]], [19, [42, 79, 176]]],
  disabled: [[0, [147, 166, 201]], [2, [123, 144, 181]], [5, [101, 124, 164]], [10, [82, 106, 146]], [15, [61, 83, 117]], [19, [45, 63, 91]]],
};
const ALPHA = { normal: 185, hot: 215, disabled: 120 };

/** A 200 × 20 nine-slice capsule: glassy lapis fill, 1 px dark rim. */
export function bubbleButton(kind) {
  const W = 200;
  const H = 20;
  const R = 9.5;
  const ramp = RAMP[kind];
  const alpha = ALPHA[kind];
  const rgba = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y += 1) {
    let i = 0;
    while (i < ramp.length - 2 && y > ramp[i + 1][0]) i += 1;
    const [y0, c0] = ramp[i];
    const [y1, c1] = ramp[i + 1];
    const t = Math.min(1, Math.max(0, (y - y0) / (y1 - y0)));
    const fill = [0, 1, 2].map((k) => Math.round(c0[k] + (c1[k] - c0[k]) * t));
    for (let x = 0; x < W; x += 1) {
      let inside = 0;
      let edge = 0;
      for (let sy = 0; sy < 4; sy += 1) {
        for (let sx = 0; sx < 4; sx += 1) {
          const px = x + (sx + 0.5) / 4;
          const py = y + (sy + 0.5) / 4;
          const cx = Math.min(W - R, Math.max(R, px));
          const d = Math.hypot(px - cx, py - H / 2);
          if (d <= R) {
            inside += 1;
            if (d > R - 1.05) edge += 1;
          }
        }
      }
      if (inside === 0) continue;
      const shape = inside / 16;
      const rim = (edge / 16) * 0.96;
      const fillAlpha = (alpha * shape * (1 - rim)) / 255;
      const rimAlpha = 0.94 * rim;
      const outAlpha = rimAlpha + fillAlpha * (1 - rimAlpha);
      if (outAlpha <= 0) continue;
      const o = (y * W + x) * 4;
      rgba[o] = Math.round((fill[0] * fillAlpha * (1 - rimAlpha)) / outAlpha);
      rgba[o + 1] = Math.round((fill[1] * fillAlpha * (1 - rimAlpha)) / outAlpha);
      rgba[o + 2] = Math.round((fill[2] * fillAlpha * (1 - rimAlpha)) / outAlpha);
      rgba[o + 3] = Math.round(outAlpha * 255);
    }
  }
  return writePNG(W, H, rgba);
}
