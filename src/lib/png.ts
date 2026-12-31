function crc32(bytes: Uint8Array): number {
  let crc = ~0;
  for (const byte of bytes) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return ~crc >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(data.length + 12);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(data.length + 8, crc32(out.subarray(4, data.length + 8)));
  return out;
}

/** The stores ask for PNGs without transparency, but canvas.toBlob always adds an alpha channel. */
export async function encodeOpaquePng(rgba: Uint8ClampedArray, width: number, height: number): Promise<Blob> {
  const stride = width * 3;
  // Each row is stored as its difference from the row above, which compresses well for app screens.
  const rows = new Uint8Array((stride + 1) * height);
  for (let y = 0, to = 0, from = 0; y < height; y++) {
    rows[to++] = 2;
    for (let x = 0; x < width; x++, from += 4) {
      for (let c = 0; c < 3; c++) rows[to++] = rgba[from + c] - (y ? rgba[from + c - width * 4] : 0);
    }
  }
  const zipped = new Blob([rows]).stream().pipeThrough(new CompressionStream('deflate'));
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header[8] = 8; // bits per channel
  header[9] = 2; // RGB, no alpha
  return new Blob([
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', new Uint8Array(await new Response(zipped).arrayBuffer())),
    chunk('IEND', new Uint8Array(0)),
  ], { type: 'image/png' });
}
