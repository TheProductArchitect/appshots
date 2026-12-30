#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import * as z from 'zod/v4';
import pkg from '../package.json';
import { makeScreenshots, SIZES } from './make';

const color = z.string().regex(/^#[0-9a-f]{6}$/i, 'Use a colour like #4F46E5');
const device = z.enum(['iphone', 'ipad', 'android']);

function createServer(): McpServer {
  const server = new McpServer({ name: 'appshots', title: 'AppShots', version: pkg.version });

  server.registerTool(
    'list_sizes',
    {
      title: 'List store screenshot sizes',
      description: 'Lists the App Store and Google Play image sizes AppShots can make, in pixels, and which ones the stores require.',
      inputSchema: z.object({ device: device.optional() }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ device }) => ({
      content: [{
        type: 'text',
        text: SIZES.filter(d => !device || d.device === device)
          .map(d => `${d.id}: ${d.name}, ${d.width}x${d.height}, ${d.device}${d.required ? ', required' : ''}`)
          .join('\n'),
      }],
    }),
  );

  server.registerTool(
    'make_screenshots',
    {
      title: 'Make store screenshots',
      description:
        'Turns plain app screenshots into finished App Store or Google Play images: device frame, headline, subtitle and background, at exact store sizes. ' +
        'Saves PNG files and returns a preview to check. Runs on this computer and uploads nothing. ' +
        'It needs real portrait screenshots of the app; it does not capture or invent them. Call it once per device.',
      inputSchema: z.object({
        device: device.describe('What the screenshots were taken on. Use android for the Google Play feature graphic too.'),
        screenshots: z.array(z.object({
          path: z.string().describe('Full path to a PNG, JPEG or WebP screenshot'),
          headline: z.string().trim().min(1).max(80).describe('Short benefit shown above the device, ideally under 6 words. Only claim what the app does.'),
          subtitle: z.string().trim().max(120).optional(),
        })).min(1).max(10).describe('In store order. The App Store allows 10 and Google Play allows 8 for phones, with at least 2.'),
        output_dir: z.string().describe('Full path to the folder to save in. It is created if needed.'),
        sizes: z.array(z.string()).optional().describe('Size ids from list_sizes. Leave out for the sizes the store requires.'),
        background: color.optional().describe('Background colour. Leave out for a purple gradient.'),
        background_to: color.optional().describe('Second colour, for a gradient'),
        background_image: z.string().optional().describe('Full path to a background picture, used instead of colours'),
        text_color: z.enum(['light', 'dark']).optional().describe('Chosen to suit the background if left out'),
        logo: z.string().optional().describe('Full path to a square logo, shown above the headline'),
        position: z.number().min(0).max(100).optional().describe('0 puts the device just below the text, 100 pushes most of it off the bottom. 15 if left out.'),
        zoom: z.number().min(100).max(200).optional().describe('Zoom into the screenshot, in percent'),
        overwrite: z.boolean().optional().describe('Replace files made earlier. Off by default.'),
      }),
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
    },
    async options => {
      const { files, preview } = await makeScreenshots(options);
      const lines = files.map(f => `${f.path} (${f.size}, ${f.width}x${f.height})`);
      if (options.device === 'android' && options.screenshots.length === 1) lines.push('Google Play needs at least 2 screenshots to publish.');
      if (options.device === 'android' && options.screenshots.length > 8) lines.push('Google Play allows up to 8 phone screenshots.');
      return {
        content: [
          { type: 'text', text: `Made ${files.length} image${files.length === 1 ? '' : 's'}:\n${lines.join('\n')}` },
          { type: 'image', data: preview.toString('base64'), mimeType: 'image/jpeg' },
        ],
      };
    },
  );
  return server;
}

serveStdio(createServer);
// stdout belongs to the protocol, so people who run this by hand are told what it is on stderr.
if (process.stdin.isTTY) console.error('AppShots is ready. This is an MCP server: add it to Claude, Cursor or another AI app rather than running it by hand.');
