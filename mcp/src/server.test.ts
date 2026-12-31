import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { SIZES } from './make';

let folder: string, shot: string, client: Client;

// Talks to the built server over stdio, the way an AI app does.
beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'appshots-'));
  shot = join(folder, 'shot.png');
  const canvas = createCanvas(393, 852);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ff0000';
  ctx.fillRect(0, 0, 393, 852);
  await writeFile(shot, canvas.toBuffer('image/png'));
  client = new Client({ name: 'test', version: '1.0.0' });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [join(import.meta.dirname, '../dist/index.js')] }));
});
afterAll(async () => { await client.close(); await rm(folder, { recursive: true }); });

async function make(args: Record<string, unknown>) {
  const result = await client.callTool({
    name: 'make_screenshots',
    arguments: { device: 'iphone', screenshots: [{ path: shot, headline: 'Plan your week' }], output_dir: join(folder, crypto.randomUUID()), ...args },
  });
  const content = result.content as { type: string; text?: string }[];
  return { error: result.isError === true, text: content[0].text ?? '', types: content.map(c => c.type) };
}

test.each(['iphone', 'ipad', 'android'])('makes every %s size at its exact pixels, without transparency', async device => {
  const sizes = SIZES.filter(d => d.device === device);
  const out = join(folder, device);
  const result = await make({ device, sizes: sizes.map(d => d.id), output_dir: out });
  expect(result.error, result.text).toBe(false);
  expect(result.types).toEqual(['text', 'image']);
  for (const size of sizes) {
    const png = await readFile(join(out, size.id, '01-plan-your-week.png'));
    expect([png.readUInt32BE(16), png.readUInt32BE(20), png[25]]).toEqual([size.width, size.height, 2]);
    // Decoding it checks the encoder, and the red screen shows the screenshot was drawn.
    const canvas = createCanvas(size.width, size.height);
    canvas.getContext('2d').drawImage(await loadImage(png), 0, 0);
    const [x, y] = size.type === 'feature_graphic' ? [0.75, 0.8] : [0.5, 0.5];
    expect([...canvas.getContext('2d').getImageData(size.width * x, size.height * y, 1, 1).data]).toEqual([255, 0, 0, 255]);
  }
}, 40_000);

test('makes only the required sizes by default', async () => {
  const { text } = await make({});
  expect(text).toMatch(/^Made 2 images:/);
  expect(text).toContain('1320x2868');
  expect(text).toContain('1179x2556');
});

test('makes one feature graphic for a set of Android screenshots', async () => {
  const { text } = await make({ device: 'android', screenshots: [{ path: shot, headline: 'One' }, { path: shot, headline: 'Two' }] });
  expect(text.match(/android-feature/g)).toHaveLength(1);
  expect(text.match(/android-phone/g)).toHaveLength(2);
});

test('keeps long text on the feature graphic beside the phone and inside the picture', async () => {
  const draw = async (headline: string, subtitle?: string) => {
    const out = join(folder, crypto.randomUUID());
    const result = await make({ device: 'android', sizes: ['android-feature'], screenshots: [{ path: shot, headline, subtitle }], output_dir: out });
    expect(result.error, result.text).toBe(false);
    const [file] = await readdir(join(out, 'android-feature'));
    const canvas = createCanvas(1024, 500);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(await loadImage(join(out, 'android-feature', file)), 0, 0);
    return (x: number, y: number, w: number, h: number) => Buffer.from(ctx.getImageData(x, y, w, h).data);
  };
  const plain = await draw('Hi');
  const long = await draw('Plan every single week with your whole family and never miss anything again ok', 'Shared lists, gentle reminders and one calm calendar that everybody at home can read and change together, even offline.');
  expect(long(0, 0, 480, 500).equals(plain(0, 0, 480, 500))).toBe(false);
  // Nothing in the gap before the phone, to its right, or along the top and bottom edges.
  for (const [x, y, w, h] of [[480, 0, 120, 500], [940, 0, 84, 500], [0, 0, 480, 20], [0, 480, 480, 20]] as const) {
    expect(long(x, y, w, h).equals(plain(x, y, w, h)), `text at ${x},${y}`).toBe(true);
  }
});

test('never replaces files unless asked', async () => {
  const output_dir = join(folder, 'again');
  await make({ output_dir });
  const second = await make({ output_dir });
  expect(second.error).toBe(true);
  expect(second.text).toContain('already exist');
  expect((await make({ output_dir, overwrite: true })).error).toBe(false);
});

test('explains what is wrong with the input', async () => {
  const notes = join(folder, 'notes.png');
  await writeFile(notes, 'private words');
  const reading = await make({ screenshots: [{ path: notes, headline: 'Hi' }] });
  expect(reading.text).toContain('Not a PNG, JPEG or WebP image');
  expect(reading.text).not.toContain('private words');
  expect((await make({ screenshots: [{ path: '/nope.png', headline: 'Hi' }] })).text).toContain('File not found');
  expect((await make({ output_dir: 'relative' })).text).toContain('full path');
  expect((await make({ sizes: ['android-phone'] })).text).toContain('Not a size for iphone');
  expect((await make({ screenshots: [{ path: shot, headline: ' ' }] })).error).toBe(true);
});
