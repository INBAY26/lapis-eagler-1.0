import zlib from 'node:zlib';

/**
 * Find a FILE entry in an Eagler EPK v2 archive. Returns the offsets of the
 * name length byte, the path, the size field and the (CRC-checked) data.
 */
export function findEntry(epk, name) {
  const marker = Buffer.from(name, 'latin1');
  let from = 0;
  for (;;) {
    const start = epk.indexOf(marker, from);
    if (start < 0) return null;
    const len = epk[start - 1];
    if (start >= 7 && len === name.length && epk.toString('latin1', start - 5, start - 1) === 'FILE') {
      const dataStart = start + len + 8;
      const size = epk.readUInt32BE(start + len);
      const crc = epk.readUInt32BE(start + len + 4);
      const data = epk.subarray(dataStart, dataStart + size - 5);
      if (data.length === size - 5 && zlib.crc32(data) === crc) {
        return { start, dataStart, size, crc };
      }
    }
    from = start + 1;
  }
}

/**
 * Replace one FILE entry. EPK v2 sizes include the 4-byte CRC and the ':'
 * that follows the data, so a new file uses data.length + 5.
 */
export function patchEntry(epk, name, data) {
  const entry = findEntry(epk, name);
  if (!entry) throw new Error(`EPK entry missing: ${name}`);
  const end = entry.dataStart + entry.size - 5;
  if (epk.toString('latin1', end, end + 2) !== ':>') {
    throw new Error(`EPK entry has no trailer: ${name}`);
  }
  const size = Buffer.alloc(4);
  size.writeUInt32BE(data.length + 5, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(data), 0);
  return Buffer.concat([
    epk.subarray(0, entry.start - 1),
    epk.subarray(entry.start - 1, entry.start),
    epk.subarray(entry.start, entry.start + name.length),
    size,
    crc,
    data,
    epk.subarray(end),
  ]);
}
