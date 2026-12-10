import zlib from 'node:zlib';
import { spawnSync } from 'node:child_process';

const URI = /data:application\/octet-stream;base64,([A-Za-z0-9+/=]+)/;

export function readAssets(html) {
  const match = html.match(URI);
  if (!match) throw new Error('EPW assets URI not found');
  const epw = Buffer.from(match[1], 'base64');
  if (epw.toString('latin1', 0, 8) !== 'EAG$WASM') throw new Error('EPW magic missing');
  return { match, epw };
}

function xz(buf) {
  const run = spawnSync('xz', ['--check=crc32', '-6', '-c'], {
    input: buf,
    maxBuffer: 256 * 1024 * 1024,
  });
  if (run.status !== 0) throw new Error(`xz failed: ${run.stderr || run.error}`);
  return run.stdout;
}

/**
 * Replace one EPW section with XZ-compressed data and fix the section table,
 * the total length and the CRC. Later sections keep their bytes but move.
 */
export function replaceSection(epw, index, raw) {
  const entry = 0x60 + index * 16;
  if (entry + 16 > 0x160) throw new Error('EPW section table is short');
  const offset = epw.readUInt32LE(entry + 4);
  const oldCompressed = epw.readUInt32LE(entry + 8);
  if (offset === 0 || oldCompressed === 0) throw new Error(`EPW section ${index} is empty`);
  const packed = xz(raw);
  const delta = packed.length - oldCompressed;
  const next = Buffer.concat([epw.subarray(0, offset), packed, epw.subarray(offset + oldCompressed)]);
  for (let i = 0; i < 16; i += 1) {
    const at = 0x60 + i * 16 + 4;
    const sectionOffset = next.readUInt32LE(at);
    if (sectionOffset > offset) next.writeUInt32LE(sectionOffset + delta, at);
  }
  next.writeUInt32LE(packed.length, entry + 8);
  next.writeUInt32LE(raw.length, entry + 12);
  next.writeUInt32LE(next.length, 0x08);
  next.writeUInt32LE(zlib.crc32(next.subarray(16)), 0x0c);
  return next;
}

export function writeAssets(html, match, epw) {
  return html.slice(0, match.index) + `data:application/octet-stream;base64,${epw.toString('base64')}` + html.slice(match.index + match[0].length);
}
