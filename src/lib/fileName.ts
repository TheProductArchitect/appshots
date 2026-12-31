import { ExportDimension } from './types';

/** Letters and numbers from any language, with everything else turned into underscores. */
const clean = (text: string) => text.replace(/[^\p{L}\p{M}\p{N}.]+/gu, '_').replace(/^[_.]+|[_.]+$/g, '');

/**
 * Name for one exported image. The number keeps every name different, even when headlines
 * match, and the characters are all allowed on Windows.
 */
export function exportFileName(dim: Pick<ExportDimension, 'name' | 'type'>, index: number, headline: string): string {
  const size = dim.type === 'icon' ? 'icon' : dim.type === 'feature_graphic' ? 'feature' : clean(dim.name);
  const title = clean([...headline].slice(0, 24).join('')) || 'screen';
  return `${size}_${String(index + 1).padStart(2, '0')}_${title}.png`;
}
