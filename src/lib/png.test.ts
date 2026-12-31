import { crc32, inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { encodeOpaquePng } from './png';

describe('encodeOpaquePng', () => {
  it('keeps every pixel and leaves out the alpha channel', async () => {
    const [w, h] = [5, 4];
    const rgba = Uint8ClampedArray.from({ length: w * h * 4 }, (_, i) => (i % 4 === 3 ? 255 : (i * 37) % 256));
    const png = Buffer.from(await (await encodeOpaquePng(rgba, w, h)).arrayBuffer());

    const chunks: Record<string, Buffer> = {};
    for (let at = 8; at < png.length;) {
      const size = png.readUInt32BE(at);
      const body = png.subarray(at + 4, at + 8 + size);
      expect(png.readUInt32BE(at + 8 + size)).toBe(crc32(body));
      chunks[body.toString('latin1', 0, 4)] = body.subarray(4);
      at += size + 12;
    }
    expect([chunks.IHDR.readUInt32BE(0), chunks.IHDR.readUInt32BE(4), chunks.IHDR[8], chunks.IHDR[9]]).toEqual([w, h, 8, 2]);

    const rows = inflateSync(chunks.IDAT);
    const stride = w * 3;
    const pixels = new Uint8Array(stride * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < stride; x++) {
      pixels[y * stride + x] = rows[y * (stride + 1) + 1 + x] + (y ? pixels[(y - 1) * stride + x] : 0);
    }
    expect([...pixels]).toEqual([...rgba].filter((_, i) => i % 4 !== 3));
  });
});
