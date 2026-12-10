import zlib from 'node:zlib';

const UI_RAMP = [
  [0, [4, 25, 74]],
  [45, [10, 42, 112]],
  [80, [20, 65, 143]],
  [110, [52, 94, 195]],
  [145, [74, 112, 214]],
  [180, [90, 130, 226]],
  [215, [116, 151, 234]],
  [255, [194, 210, 255]],
];
const DARK_RAMP = [
  [0, [2, 8, 23]],
  [40, [6, 22, 62]],
  [80, [11, 36, 88]],
  [120, [19, 53, 117]],
  [160, [27, 68, 143]],
  [200, [42, 88, 170]],
  [255, [75, 116, 204]],
];

function buildLut(ramp) {
  const lut = [];
  for (let l = 0; l < 256; l += 1) {
    let i = 0;
    while (i < ramp.length - 2 && l > ramp[i + 1][0]) i += 1;
    const [l0, c0] = ramp[i];
    const [l1, c1] = ramp[i + 1];
    const t = Math.min(1, Math.max(0, (l - l0) / (l1 - l0)));
    lut.push([0, 1, 2].map((k) => Math.round(c0[k] + (c1[k] - c0[k]) * t)));
  }
  return lut;
}

const LUTS = { ui: buildLut(UI_RAMP), soft: buildLut(DARK_RAMP) };

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  return pb <= pc ? b : c;
}

export function readPNG(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG');
  let pos = 8;
  let width = 0;
  let height = 0;
  let depth = 0;
  let color = 0;
  let palette = null;
  let trns = null;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('latin1', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      depth = data[8];
      color = data[9];
      if (data[12] !== 0) throw new Error('interlaced PNG');
    } else if (type === 'PLTE') palette = Buffer.from(data);
    else if (type === 'tRNS') trns = Buffer.from(data);
    else if (type === 'IDAT') idat.push(Buffer.from(data));
    else if (type === 'IEND') break;
    pos += 12 + len;
  }
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[color];
  if (channels === undefined) throw new Error(`PNG color ${color}`);
  if (depth < 8 && color !== 0 && color !== 3) throw new Error(`PNG depth ${depth}/${color}`);
  const bpp = Math.max(1, Math.ceil((channels * depth) / 8));
  const stride = Math.ceil((width * channels * depth) / 8);
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const plane = Buffer.alloc(stride * height);
  let src = 0;
  for (let y = 0; y < height; y += 1) {
    const filter = raw[src];
    src += 1;
    const row = y * stride;
    for (let x = 0; x < stride; x += 1) {
      const value = raw[src + x];
      const a = x >= bpp ? plane[row + x - bpp] : 0;
      const b = y > 0 ? plane[row - stride + x] : 0;
      const c = x >= bpp && y > 0 ? plane[row - stride + x - bpp] : 0;
      let v = value;
      if (filter === 1) v = value + a;
      else if (filter === 2) v = value + b;
      else if (filter === 3) v = value + ((a + b) >> 1);
      else if (filter === 4) v = value + paeth(a, b, c);
      plane[row + x] = v & 0xff;
    }
    src += stride;
  }
  const sample = (row, index) => {
    if (depth === 8) return plane[row + index];
    const bit = index * depth;
    const byte = plane[row + (bit >> 3)];
    return (byte >> (8 - depth - (bit & 7))) & ((1 << depth) - 1);
  };
  const top = (1 << depth) - 1;
  const rgba = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    const row = y * stride;
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      let r;
      let g;
      let b;
      let a = 255;
      if (color === 0) {
        r = g = b = Math.round((sample(row, x) * 255) / top);
      } else if (color === 3) {
        const idx = sample(row, x);
        r = palette[idx * 3];
        g = palette[idx * 3 + 1];
        b = palette[idx * 3 + 2];
        if (trns && idx < trns.length) a = trns[idx];
      } else {
        const p = row + x * channels;
        if (color === 2) {
          r = plane[p]; g = plane[p + 1]; b = plane[p + 2];
        } else if (color === 4) {
          r = g = b = plane[p]; a = plane[p + 1];
        } else {
          r = plane[p]; g = plane[p + 1]; b = plane[p + 2]; a = plane[p + 3];
        }
      }
      rgba[i] = r; rgba[i + 1] = g; rgba[i + 2] = b; rgba[i + 3] = a;
    }
  }
  return { width, height, rgba };
}

function chunk(type, data) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, 'latin1');
  // PNG checksums cover the chunk type and data, not the length field.
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(Buffer.concat([Buffer.from(type, 'latin1'), data])), 0);
  return Buffer.concat([head, data, crc]);
}

export function writePNG(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

export function tintPNG(buf, mode) {
  const image = readPNG(buf);
  const lut = LUTS[mode] || LUTS.ui;
  const { rgba } = image;
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 3] === 0) continue;
    const l = Math.round(0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2]);
    const c = lut[l];
    rgba[i] = c[0];
    rgba[i + 1] = c[1];
    rgba[i + 2] = c[2];
  }
  return writePNG(image.width, image.height, rgba);
}
