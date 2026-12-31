import { describe, expect, it } from 'vitest';
import { EXPORT_DIMENSIONS } from './constants';
import { exportFileName } from './fileName';

const headlines = ['Track all of your habits daily', 'Track all of your habits weekly', '習慣を記録', '毎日の予定', '', '', '🎉', 'a/b: "c"?'];

describe('exportFileName', () => {
  it('gives every image its own name, ignoring upper and lower case', () => {
    for (const device of ['iphone', 'ipad', 'android']) {
      const names = EXPORT_DIMENSIONS.filter(d => d.device === device)
        .flatMap(d => headlines.map((h, i) => `${d.platform}/${exportFileName(d, i, h)}`.toLowerCase()));
      expect(new Set(names).size).toBe(names.length);
    }
  });

  it('only uses characters that Windows allows', () => {
    for (const d of EXPORT_DIMENSIONS) {
      headlines.forEach((h, i) => expect(exportFileName(d, i, h)).not.toMatch(/[<>:"/\\|?*\s]/));
    }
  });

  it('keeps headlines readable in any language', () => {
    expect(exportFileName({ name: 'iPhone 6.9" (16 Pro Max)', type: 'screenshot' }, 0, 'Plan your day'))
      .toBe('iPhone_6.9_16_Pro_Max_01_Plan_your_day.png');
    expect(exportFileName({ name: 'x', type: 'icon' }, 2, '習慣を記録')).toBe('icon_03_習慣を記録.png');
  });
});
