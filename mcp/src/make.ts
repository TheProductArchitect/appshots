import { existsSync } from 'node:fs';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { isAbsolute, join } from 'node:path';
import { createCanvas, GlobalFonts, Image, loadImage, type Canvas } from '@napi-rs/canvas';
import { clearImageCache, renderCreative } from '../../src/lib/canvasRenderer';
import { EXPORT_DIMENSIONS } from '../../src/lib/constants';
import type { DeviceCategory, ExportDimension, Screenshot } from '../../src/lib/types';
import { encodeOpaquePng } from './png';

// The website's renderer expects a browser. These two stand-ins are all it needs to run here.
(globalThis as Record<string, unknown>).Image = Image;
const require = createRequire(import.meta.url);
for (const weight of [500, 900]) {
  GlobalFonts.registerFromPath(require.resolve(`@fontsource/inter/files/inter-latin-${weight}-normal.woff2`), 'system-ui');
}

/** App icons need their own artwork, so they are left out. */
export const SIZES = EXPORT_DIMENSIONS.filter(d => d.type !== 'icon');

export interface MakeOptions {
  device: DeviceCategory;
  screenshots: { path: string; headline: string; subtitle?: string }[];
  output_dir: string;
  sizes?: string[];
  background?: string;
  background_to?: string;
  background_image?: string;
  text_color?: 'light' | 'dark';
  logo?: string;
  position?: number;
  zoom?: number;
  overwrite?: boolean;
}

function fullPath(path: string): string {
  const full = path === '~' || path.startsWith('~/') ? join(homedir(), path.slice(1)) : path;
  if (!isAbsolute(full)) throw new Error(`Use a full path, not a relative one: ${path}`);
  return full;
}

function imageType(bytes: Buffer): string | null {
  if (bytes.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return 'image/png';
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'image/jpeg';
  if (bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

async function readImage(path: string): Promise<string> {
  const full = fullPath(path);
  const info = await stat(full).catch(() => null);
  if (!info?.isFile()) throw new Error(`File not found: ${path}`);
  if (info.size > 50_000_000) throw new Error(`Image is larger than 50 MB: ${path}`);
  const bytes = await readFile(full);
  const type = imageType(bytes);
  if (!type) throw new Error(`Not a PNG, JPEG or WebP image: ${path}`);
  await loadImage(bytes).catch(() => { throw new Error(`This image could not be opened: ${path}`); });
  return `data:${type};base64,${bytes.toString('base64')}`;
}

/** Dark text on light backgrounds, light text on dark ones. */
function readableText(colors: string[]): 'light' | 'dark' {
  const brightness = colors.map(hex => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    return 0.299 * r + 0.587 * g + 0.114 * b;
  });
  return brightness.reduce((a, b) => a + b, 0) / brightness.length > 150 ? 'dark' : 'light';
}

function chosenSizes(device: DeviceCategory, ids?: string[]): ExportDimension[] {
  const available = SIZES.filter(d => d.device === device);
  if (!ids?.length) return available.filter(d => d.required);
  const wrong = ids.filter(id => !available.some(d => d.id === id));
  if (wrong.length) throw new Error(`Not a size for ${device}: ${wrong.join(', ')}. Choose from: ${available.map(d => d.id).join(', ')}`);
  return available.filter(d => ids.includes(d.id));
}

const slug = (text: string) =>
  text.normalize('NFKD').replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').slice(0, 40).toLowerCase();

export async function makeScreenshots(options: MakeOptions) {
  const { device, screenshots } = options;
  const sizes = chosenSizes(device, options.sizes);
  const output = fullPath(options.output_dir);

  // A store listing has one feature graphic, so only the first screenshot is used for it.
  const jobs = sizes.flatMap(size =>
    (size.type === 'feature_graphic' ? screenshots.slice(0, 1) : screenshots).map((shot, index) => {
      const name = [String(index + 1).padStart(2, '0'), slug(shot.headline)].filter(Boolean).join('-');
      return { size, index, folder: join(output, size.id), path: join(output, size.id, `${name}.png`) };
    }),
  );
  const existing = jobs.filter(job => existsSync(job.path));
  if (existing.length && !options.overwrite) {
    throw new Error(`Nothing was made, because these files already exist: ${existing.map(job => job.path).join(', ')}. Choose another output_dir, or set overwrite to true if they can be replaced.`);
  }

  const images = await Promise.all(screenshots.map(shot => readImage(shot.path)));
  const logo = options.logo ? await readImage(options.logo) : null;
  const bgImage = options.background_image ? await readImage(options.background_image) : null;
  const from = options.background ?? '#4F46E5';
  const to = options.background_to ?? (options.background ? null : '#9333EA');

  const shots: Screenshot[] = screenshots.map((shot, index) => ({
    id: String(index),
    url: images[index],
    headline: shot.headline,
    subtitle: shot.subtitle ?? '',
    bgType: bgImage ? 'image' : to ? 'gradient' : 'solid',
    bgColor1: from,
    bgColor2: to ?? from,
    bgImage,
    textColor: options.text_color ?? (bgImage ? 'light' : readableText(to ? [from, to] : [from])),
    screenshotOffsetY: options.position ?? 15,
    screenshotZoom: options.zoom ?? 100,
  }));

  const previews: Canvas[] = [];
  try {
    for (const { size, index, folder, path } of jobs) {
      const canvas = createCanvas(size.width, size.height);
      await renderCreative(canvas as unknown as HTMLCanvasElement, shots[index], logo, device, size.type === 'feature_graphic');
      const { data } = canvas.getContext('2d').getImageData(0, 0, size.width, size.height);
      await mkdir(folder, { recursive: true });
      await writeFile(path, encodeOpaquePng(data, size.width, size.height), { flag: options.overwrite ? 'w' : 'wx' });
      if (size.id === jobs[0].size.id) previews.push(shrink(canvas, 640));
    }
  } finally {
    for (const url of [...images, logo, bgImage]) if (url) clearImageCache(url);
  }
  return {
    files: jobs.map(({ size, path }) => ({ path, size: size.name, width: size.width, height: size.height })),
    preview: contactSheet(previews).toBuffer('image/jpeg', 80),
  };
}

function shrink(canvas: Canvas, height: number): Canvas {
  const small = createCanvas(Math.round((canvas.width * height) / canvas.height), height);
  small.getContext('2d').drawImage(canvas, 0, 0, small.width, small.height);
  return small;
}

/** Up to five pictures side by side, so the agent can check its work without opening every file. */
function contactSheet(all: Canvas[]): Canvas {
  const shown = all.slice(0, 5);
  const gap = 16;
  const sheet = createCanvas(shown.reduce((width, c) => width + c.width + gap, gap), shown[0].height + gap * 2);
  const ctx = sheet.getContext('2d');
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(0, 0, sheet.width, sheet.height);
  let x = gap;
  for (const canvas of shown) {
    ctx.drawImage(canvas, x, gap);
    x += canvas.width + gap;
  }
  return sheet;
}
