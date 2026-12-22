// Kadr — proudový PNG kodér (8bit RGB) bez závislostí.
// Řádky se přidávají po pruzích a hned se komprimují přes CompressionStream('deflate'),
// takže velká fotka nikdy nevznikne v paměti celá. Funguje v prohlížeči (Safari 16.4+, Chrome 80+).

let CRC_TABLE = null;
function crcTable() {
  if (CRC_TABLE) return CRC_TABLE;
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  CRC_TABLE = t;
  return t;
}

function crc32(parts, seed = 0xFFFFFFFF) {
  const t = crcTable();
  let c = seed;
  for (const arr of parts) {
    for (let i = 0; i < arr.length; i++) c = t[(c ^ arr[i]) & 255] ^ (c >>> 8);
  }
  return (c ^ 0xFFFFFFFF) >>> 0;
}

const U32 = (v) => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];

/** Jeden PNG chunk: délka (4) + typ (4) + data + CRC (4). */
function pngChunk(type, data) {
  const typeBytes = new Uint8Array(4);
  for (let i = 0; i < 4; i++) typeBytes[i] = type.charCodeAt(i);
  const out = new Uint8Array(12 + data.length);
  out.set(U32(data.length), 0);
  out.set(typeBytes, 4);
  out.set(data, 8);
  const crc = crc32([typeBytes, data]);
  out.set(U32(crc), 8 + data.length);
  return out;
}

/** Umí tohle zařízení streamované deflate (pro velké PNG)? */
export function pngStreamAvailable() {
  try { return typeof CompressionStream === 'function' && !!new CompressionStream('deflate'); }
  catch (err) { return false; }
}

/**
 * Vytvoří PNG kodér width×height (RGB, bez alfy).
 * addBand(rgba, rows, bandW): přidá další pruh řádků (RGBA data šířky bandW).
 * finish(): dokončí proud a vrátí Blob (image/png).
 */
export function createPngEncoder(width, height) {
  const W = width | 0, H = height | 0;
  const parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])];
  const ihdr = new Uint8Array(13);
  ihdr.set(U32(W), 0);
  ihdr.set(U32(H), 4);
  ihdr.set([8, 2, 0, 0, 0], 8); // 8 bitů, barevný typ 2 = RGB, komprese 0, filtr 0, prokládání 0
  parts.push(pngChunk('IHDR', ihdr));

  const cs = new CompressionStream('deflate');
  const writer = cs.writable.getWriter();
  let pumpError = null;
  const pump = (async () => {
    const reader = cs.readable.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value && value.length) parts.push(pngChunk('IDAT', value));
    }
  })().catch((err) => { pumpError = err; });

  let rowsDone = 0;
  let closed = false;

  async function addBand(rgba, rows, bandW = W) {
    if (closed) throw new Error('png: už je uzavřený');
    const bw = bandW | 0, n = Math.min(rows | 0, H - rowsDone);
    if (n <= 0) return;
    const rowBytes = 1 + bw * 3;
    const buf = new Uint8Array(n * rowBytes);
    let o = 0, i = 0;
    for (let y = 0; y < n; y++) {
      buf[o++] = 0; // filtr None — deflate si se stejnými řádky poradí sám
      for (let x = 0; x < bw; x++) {
        buf[o++] = rgba[i]; buf[o++] = rgba[i + 1]; buf[o++] = rgba[i + 2];
        i += 4;
      }
    }
    rowsDone += n;
    await writer.write(buf);
    if (pumpError) throw pumpError;
  }

  async function finish() {
    if (!closed) {
      closed = true;
      if (rowsDone !== H) throw new Error(`png: chybí řádky (${rowsDone}/${H})`);
      await writer.close();
    }
    await pump;
    if (pumpError) throw pumpError;
    parts.push(pngChunk('IEND', new Uint8Array(0)));
    return new Blob(parts, { type: 'image/png' });
  }

  function abort() {
    closed = true;
    try { writer.abort(); } catch (err) { /* ignore */ }
    try { pump.catch(() => {}); } catch (err) { /* ignore */ }
  }

  return { addBand, finish, abort };
}
