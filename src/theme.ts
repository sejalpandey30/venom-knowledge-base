import { defineTheme } from '@astryxdesign/core/theme';
import { stoneTheme } from '@astryxdesign/theme-stone/built';

/**
 * "Venom Lab Console" theme — a dark bio-instrument interface: obsidian
 * surfaces, luminous acid-lime data accents, geometric sans headings, a
 * neutral UI sans, and a mono face for identifiers, metrics, and labels.
 * Light mode is a clean "daylight lab" counterpart with the same geometry.
 */
export const venomTheme = defineTheme({
  name: 'venom-atlas',
  extends: stoneTheme,

  typography: {
    scale: { base: 15, ratio: 1.2 },
    body: {
      family: 'Inter',
      fallbacks: 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    },
    heading: {
      family: 'Space Grotesk',
      fallbacks: 'system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      weight: 'semibold',
      weights: { 1: 'semibold', 2: 'semibold', 3: 'semibold', 4: 'semibold', 5: 'semibold', 6: 'semibold' },
    },
    code: {
      family: 'JetBrains Mono',
      fallbacks: '"SF Mono", Monaco, Consolas, monospace',
    },
  },

  motion: { fast: 130, medium: 300, slow: 620, ratio: 0.75 },
  radius: { base: 4, multiplier: 1.25 },

  tokens: {
    // Obsidian lab (dark) / daylight lab (light). The light values are tuned
    // for a brighter paper-white base and darker ink so the contrast holds up
    // on sunlit screens and the green cast does not read as muddy.
    '--color-background-body': ['#f4f7f2', '#070b09'],
    '--color-background-surface': ['#fbfdf9', '#0b120e'],
    '--color-background-card': ['#ffffff', '#0f1914'],
    '--color-background-popover': ['#ffffff', '#13211a'],
    '--color-background-muted': ['#e9efe6', '#15231b'],
    '--color-background-inverted': ['#07130c', '#eaf2ea'],

    '--color-text-primary': ['#0a1710', '#eef5ef'],
    '--color-text-secondary': ['#3b5245', '#93a99b'],
    '--color-text-disabled': ['#84968a', '#4c6054'],
    '--color-text-accent': ['#2f5d07', '#c9f24f'],

    '--color-icon-primary': ['#0a1710', '#eef5ef'],
    '--color-icon-secondary': ['#465f50', '#7e9688'],
    '--color-icon-accent': ['#2f5d07', '#c9f24f'],
    '--color-icon-disabled': ['#93a69a', '#4c6054'],

    '--color-accent': ['#3a6e06', '#c9f24f'],
    '--color-accent-muted': ['#3a6e061c', '#c9f24f1c'],
    '--color-on-accent': ['#ffffff', '#0b1404'],

    '--color-border': ['#bccdc0', '#1d3127'],
    '--color-border-emphasized': ['#58735f', '#3f5e4a'],

    '--color-success': ['#0b6b49', '#4fe3a5'],
    '--color-success-muted': ['#d6efe2', '#103327'],
    '--color-on-success': ['#063b29', '#d2f8e6'],
    '--color-warning': ['#7f5204', '#f6c453'],
    '--color-warning-muted': ['#f7e8c3', '#3b2f0d'],
    '--color-on-warning': ['#523403', '#fbecc4'],
    '--color-error': ['#9c2a1f', '#ff8f7a'],
    '--color-error-muted': ['#f9ddd8', '#40201a'],
    '--color-on-error': ['#6a180f', '#fde3dd'],

    '--color-neutral': ['#0a17100f', '#eef5ef1a'],
    '--color-overlay': ['#0a171073', '#020604cc'],
    '--color-overlay-hover': ['#0a17100f', '#eef5ef0d'],
    '--color-overlay-pressed': ['#0a17101f', '#eef5ef1a'],
    '--color-shadow': ['#0a17101f', '#00000080'],
    '--color-skeleton': ['#dde7de', '#20342a'],
    '--color-on-dark': '#f4faf3',
    '--color-on-light': ['#0a1710', '#eef5ef'],

    // Tint families used by Astryx badges and banners
    '--color-background-blue': ['#dbe9fc', '#15324e'],
    '--color-border-blue': ['#c2d8f6', '#1d4265'],
    '--color-icon-blue': ['#164378', '#9cc9ff'],
    '--color-text-blue': ['#164378', '#9cc9ff'],
    '--color-background-cyan': ['#d2f0e9', '#103c36'],
    '--color-border-cyan': ['#b9e2da', '#155048'],
    '--color-icon-cyan': ['#0b5047', '#86e7d6'],
    '--color-text-cyan': ['#0b5047', '#86e7d6'],
    '--color-background-gray': ['#e7ece8', '#22332a'],
    '--color-border-gray': ['#d4dcd6', '#2d4336'],
    '--color-icon-gray': ['#41544a', '#cfdcd3'],
    '--color-text-gray': ['#41544a', '#cfdcd3'],
    '--color-background-green': ['#dff1cc', '#1e3a17'],
    '--color-border-green': ['#c8e2b0', '#2b5020'],
    '--color-icon-green': ['#29520f', '#c2ee8c'],
    '--color-text-green': ['#29520f', '#c2ee8c'],
    '--color-background-orange': ['#fce5ca', '#42290e'],
    '--color-border-orange': ['#f1d0a8', '#5b3a16'],
    '--color-icon-orange': ['#6f4210', '#ffc98a'],
    '--color-text-orange': ['#6f4210', '#ffc98a'],
    '--color-background-pink': ['#f9ddea', '#3f1f31'],
    '--color-border-pink': ['#ecc5d8', '#562c43'],
    '--color-icon-pink': ['#6e2549', '#f6a9cd'],
    '--color-text-pink': ['#6e2549', '#f6a9cd'],
    '--color-background-purple': ['#e8dffb', '#2d2550'],
    '--color-border-purple': ['#d6c8f2', '#3e356a'],
    '--color-icon-purple': ['#422f89', '#cbb6ff'],
    '--color-text-purple': ['#422f89', '#cbb6ff'],
    '--color-background-red': ['#fbdbd5', '#451813'],
    '--color-border-red': ['#eec2ba', '#5e241d'],
    '--color-icon-red': ['#7d1f16', '#ffa597'],
    '--color-text-red': ['#7d1f16', '#ffa597'],
    '--color-background-teal': ['#d2ede1', '#143a31'],
    '--color-border-teal': ['#b8dfd0', '#1c4f43'],
    '--color-icon-teal': ['#0f5646', '#86e3c8'],
    '--color-text-teal': ['#0f5646', '#86e3c8'],
    '--color-background-yellow': ['#f8e9b3', '#3b300c'],
    '--color-border-yellow': ['#ecd58c', '#544314'],
    '--color-icon-yellow': ['#5f4906', '#f3cf5f'],
    '--color-text-yellow': ['#5f4906', '#f3cf5f'],
  },

  components: {
    // The base preset paints progress fills as pastels; the console uses
    // full-strength accents so a thin rule reads at a glance.
    'progress-bar-fill': {
      'variant:accent': { backgroundColor: 'var(--color-accent)' },
      'variant:success': { backgroundColor: 'var(--color-success)' },
      'variant:warning': { backgroundColor: 'var(--color-warning)' },
      'variant:error': { backgroundColor: 'var(--color-error)' },
    },
  },
});
