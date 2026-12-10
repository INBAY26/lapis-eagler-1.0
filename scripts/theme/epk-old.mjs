import zlib from 'node:zlib';

/**
 * Read an EPK v2.0 file (uncompressed record stream). The header keeps the
 * timestamp, file count and optional compression byte, then one "0HEAD"
 * metadata record and FILE records. Each FILE has a 4-byte size field that is
 * five bytes longer than the data; the on-disk record ends with ":>".
 */
export function readEPK(buf) {
  if (buf.toString('latin1', 0, 8) !== 'EAGPKG$$') throw new Error('not an EPK v2.0 file');
  const headStart = buf.indexOf('0HEAD');
  if (headStart < 0) throw new Error('EPK metadata record missing');
  const headEnd = buf.indexOf('>', headStart) + 1;
  if (headEnd <= 0) throw new Error('EPK metadata record is not closed');
  const prefix = buf.subarray(0, headEnd);
  const files = [];
  let p = headEnd;
  while (p + 4 < buf.length) {
    if (buf.toString('latin1', p, p + 4) !== 'FILE') break;
    p += 4;
    const nameLength = buf[p++];
    if (nameLength === 0) throw new Error(`empty EPK path at ${p}`);
    const path = buf.toString('utf8', p, p + nameLength);
    p += nameLength;
    const size = buf.readUInt32BE(p);
    p += 4;
    const crc = buf.readUInt32BE(p);
    p += 4;
    const dataLength = size - 5;
    if (dataLength < 0 || p + dataLength + 2 > buf.length) throw new Error(`bad EPK size for ${path}`);
    const data = buf.subarray(p, p + dataLength);
    if (zlib.crc32(data) !== crc) throw new Error(`bad EPK CRC for ${path}`);
    if (buf.toString('latin1', p + dataLength, p + dataLength + 2) !== ':>') {
      throw new Error(`EPK record has no trailer: ${path}`);
    }
    files.push({ path, data });
    p += dataLength + 2;
  }
  const tail = buf.subarray(p);
  const count = readCount(prefix);
  if (files.length !== count - 1) {
    throw new Error(`EPK count mismatch: header ${count}, parsed ${files.length} files`);
  }
  return { prefix, files, tail };
}

function readCount(prefix) {
  let p = 8;
  const versionLength = prefix[p++];
  p += versionLength;
  const nameLength = prefix[p++];
  p += nameLength + 1;
  const commentLength = prefix[p++];
  p += commentLength;
  return prefix.readUInt32BE(p + 8);
}

export function writeEPK({ prefix, files, tail }) {
  const chunks = [prefix];
  for (const { path, data } of files) {
    const name = Buffer.from(path, 'utf8');
    if (name.length > 255) throw new Error(`EPK path too long: ${path}`);
    const header = Buffer.alloc(4 + 1 + name.length + 8);
    let p = 0;
    header.write('FILE', p, 'latin1');
    p += 4;
    header[p++] = name.length;
    name.copy(header, p);
    p += name.length;
    header.writeUInt32BE(data.length + 5, p);
    p += 4;
    header.writeUInt32BE(zlib.crc32(data), p);
    chunks.push(header, data, Buffer.from(':>', 'latin1'));
  }
  chunks.push(tail);
  return Buffer.concat(chunks);
}

/** Replace some paths in an EPK, keeping the original order and header. */
export function themeEPK(buf, replacements) {
  const epk = readEPK(buf);
  let replaced = 0;
  for (const file of epk.files) {
    const replacement = replacements.get(file.path);
    if (replacement !== undefined) {
      file.data = replacement;
      replaced += 1;
    }
  }
  return { epk: writeEPK(epk), replaced };
}
