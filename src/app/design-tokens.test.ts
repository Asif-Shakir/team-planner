import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Reads the colour tokens straight from the stylesheet, so the test cannot drift from it. */
const css = readFileSync(join(__dirname, 'globals.css'), 'utf8');
const darkStart = css.indexOf("[data-theme='dark'] {");
const lightCss = css.slice(0, darkStart);
const darkCss = css.slice(darkStart, css.indexOf('@layer base', darkStart));

function readColors(source: string): Record<string, string> {
  return Object.fromEntries(
    [...source.matchAll(/--color-([a-z-]+):\s*(#[0-9a-f]{6})/g)].map((match) => [
      match[1],
      match[2],
    ]),
  );
}

const light = readColors(lightCss);
// The dark theme only lists the colours that change (white and the danger fills stay as they are).
const dark = { ...light, ...readColors(darkCss) };
const themes = { light, dark };

/** The colours of the theme being checked. Each test below sets it first. */
let colors: Record<string, string> = light;

function channel(value: number): number {
  const v = value / 255;
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel(n >> 16) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

/** WCAG contrast ratio between two token names, from 1 to 21. */
function contrast(foreground: string, background: string): number {
  const [lighter, darker] = [luminance(colors[foreground]), luminance(colors[background])].sort(
    (a, b) => b - a,
  );
  return (lighter + 0.05) / (darker + 0.05);
}

// Text pairs that appear in the app. WCAG AA asks for 4.5:1 for text of this size.
const TEXT_PAIRS: Array<[string, string]> = [
  ['text', 'surface'],
  ['text', 'bg'],
  ['text', 'sunken'],
  ['text-secondary', 'surface'],
  ['text-secondary', 'bg'],
  ['text-secondary', 'surface-subtle'],
  ['text-secondary', 'sunken'],
  ['text-secondary', 'error-bg'],
  ['text-tertiary', 'surface'],
  ['text-tertiary', 'bg'],
  ['text-tertiary', 'surface-subtle'],
  ['text-tertiary', 'sunken'],
  ['primary-text', 'surface'],
  ['primary-text', 'primary-subtle'],
  ['primary-text', 'bg'],
  ['white', 'primary'],
  ['white', 'primary-hover'],
  ['white', 'primary-active'],
  ['white', 'danger'],
  ['white', 'danger-hover'],
  ['white', 'danger-active'],
  ['white', 'secondary'],
  ['success', 'success-bg'],
  ['success', 'surface'],
  ['warning', 'warning-bg'],
  ['warning', 'surface'],
  ['error', 'error-bg'],
  ['error', 'surface'],
  ['info', 'info-bg'],
  ['sunken-text', 'sunken'],
];

// Icons and meter segments need 3:1 against what they sit on (WCAG 1.4.11).
const GRAPHIC_PAIRS: Array<[string, string]> = [
  ['text-tertiary', 'surface'], // the To do ring and calendar icons
  ['warning', 'surface'], // the Doing half-ring and the full meter
  ['success', 'surface'], // the Done tick
  ['primary', 'surface'], // meter segments and focus ring
];

describe('design tokens', () => {
  it('reads the colours from the stylesheet', () => {
    expect(light.primary).toBe('#3b4fe0');
    expect(Object.keys(light).length).toBeGreaterThan(25);
  });

  it('gives the dark theme its own value for every colour that has to change', () => {
    const unchanged = ['white', 'danger', 'danger-hover', 'danger-active'];
    const missing = Object.keys(light).filter(
      (name) => !unchanged.includes(name) && dark[name] === light[name],
    );
    expect(missing).toEqual([]);
  });

  it('measures contrast correctly', () => {
    // Black on white is the maximum, 21:1. Identical colours are the minimum, 1:1.
    colors = { black: '#000000', white: '#ffffff' };
    expect(contrast('black', 'white')).toBeCloseTo(21, 5);
    expect(contrast('white', 'white')).toBeCloseTo(1, 5);
  });

  describe.each(Object.entries(themes))('%s theme', (_name, palette) => {
    beforeEach(() => {
      colors = palette;
    });

    it.each(TEXT_PAIRS)('%s text on %s meets WCAG AA (4.5:1)', (foreground, background) => {
      expect(contrast(foreground, background)).toBeGreaterThanOrEqual(4.5);
    });

    it.each(GRAPHIC_PAIRS)('%s icons on %s meet 3:1', (foreground, background) => {
      expect(contrast(foreground, background)).toBeGreaterThanOrEqual(3);
    });
  });
});
