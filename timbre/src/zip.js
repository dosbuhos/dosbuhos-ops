// Reading a .zip in a Worker. Antonio's dump arrives as one zip of thousands of .xml files and there is no
// unzip here, so: walk the central directory at the end of the file, then inflate each entry with
// DecompressionStream('deflate-raw'). Stored (uncompressed) entries are handed back as they are.
const dv = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);

async function inflateRaw(bytes) {
  const ds = new DecompressionStream('deflate-raw');
  const out = new Response(new Blob([bytes]).stream().pipeThrough(ds));
  return new Uint8Array(await out.arrayBuffer());
}

// Finds the End Of Central Directory record, scanning back from the tail past any zip comment.
function findEOCD(b) {
  const v = dv(b);
  for (let i = b.length - 22; i >= Math.max(0, b.length - 66000); i--) {
    if (v.getUint32(i, true) === 0x06054b50) return i;
  }
  return -1;
}

// Yields { name, bytes } for every file in the zip whose name passes `keep`.
export async function* unzip(buffer, keep = () => true) {
  const b = new Uint8Array(buffer);
  const eocd = findEOCD(b);
  if (eocd < 0) throw new Error('no parece un .zip');
  const v = dv(b);
  let n = v.getUint16(eocd + 10, true);
  let off = v.getUint32(eocd + 16, true);

  // Zip64, which a multi-year dump can easily reach.
  if (n === 0xffff || off === 0xffffffff) {
    for (let i = eocd - 20; i >= 0; i--) {
      if (v.getUint32(i, true) === 0x07064b50) {
        const z64 = Number(v.getBigUint64(i + 8, true));
        if (v.getUint32(z64, true) === 0x06064b50) {
          n = Number(v.getBigUint64(z64 + 32, true));
          off = Number(v.getBigUint64(z64 + 48, true));
        }
        break;
      }
    }
  }

  const dec = new TextDecoder();
  for (let i = 0; i < n && off + 46 <= b.length; i++) {
    if (v.getUint32(off, true) !== 0x02014b50) break;
    const method = v.getUint16(off + 10, true);
    let csize = v.getUint32(off + 20, true);
    const nameLen = v.getUint16(off + 28, true);
    const extraLen = v.getUint16(off + 30, true);
    const cmtLen = v.getUint16(off + 32, true);
    let lho = v.getUint32(off + 42, true);
    const name = dec.decode(b.subarray(off + 46, off + 46 + nameLen));

    if (csize === 0xffffffff || lho === 0xffffffff) {           // zip64 extra field
      let p = off + 46 + nameLen;
      const end = p + extraLen;
      while (p + 4 <= end) {
        const id = v.getUint16(p, true), sz = v.getUint16(p + 2, true);
        if (id === 0x0001) {
          let q = p + 4;
          if (v.getUint32(off + 24, true) === 0xffffffff) q += 8;  // uncompressed size slot
          if (csize === 0xffffffff) { csize = Number(v.getBigUint64(q, true)); q += 8; }
          if (lho === 0xffffffff) lho = Number(v.getBigUint64(q, true));
          break;
        }
        p += 4 + sz;
      }
    }
    off += 46 + nameLen + extraLen + cmtLen;

    if (name.endsWith('/') || !keep(name)) continue;
    // The local header repeats the name and has its own extra field, whose length differs from the central one.
    const lNameLen = v.getUint16(lho + 26, true);
    const lExtraLen = v.getUint16(lho + 28, true);
    const start = lho + 30 + lNameLen + lExtraLen;
    const raw = b.subarray(start, start + csize);
    try {
      yield { name, bytes: method === 0 ? raw : await inflateRaw(raw) };
    } catch (e) {
      yield { name, error: String(e && e.message || e) };
    }
  }
}

// Writing a .zip, one file at a time and uncompressed (photos and PDFs do not shrink): the response streams, so a month of
// receipts never sits in memory. `archivos` yields { nombre, bytes }.
const TABLA = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export function crc32(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = TABLA[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
export function empaqueta(archivos) {
  const enc = new TextEncoder(), dir = []; let pos = 0;
  const cab = (firma, n, crc, len, extra) => { const h = new Uint8Array((extra ? 46 : 30) + n.length), v = new DataView(h.buffer); let o = 0; const u16 = (x) => { v.setUint16(o, x, true); o += 2; }, u32 = (x) => { v.setUint32(o, x, true); o += 4; };
    u32(firma); if (extra) u16(20); u16(20); u16(0x0800); u16(0); u16(0); u16(0x5c21); u32(crc); u32(len); u32(len); u16(n.length); u16(0); if (extra) { u16(0); u16(0); u16(0); u32(0); u32(extra.pos); } h.set(n, o); return h; };
  const it = archivos[Symbol.asyncIterator]();
  return new ReadableStream({ async pull(c) {
    const { value, done } = await it.next();
    if (!done) { const n = enc.encode(value.nombre), crc = crc32(value.bytes), h = cab(0x04034b50, n, crc, value.bytes.length); dir.push({ n, crc, len: value.bytes.length, pos }); c.enqueue(h); c.enqueue(value.bytes); pos += h.length + value.bytes.length; return; }
    let tam = 0; for (const d of dir) { const h = cab(0x02014b50, d.n, d.crc, d.len, { pos: d.pos }); c.enqueue(h); tam += h.length; }
    const f = new Uint8Array(22), v = new DataView(f.buffer); v.setUint32(0, 0x06054b50, true); v.setUint16(8, dir.length, true); v.setUint16(10, dir.length, true); v.setUint32(12, tam, true); v.setUint32(16, pos, true); c.enqueue(f); c.close();
  } });
}
