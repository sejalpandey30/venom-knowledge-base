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
    // Obsidian lab (dark) / daylight lab (light)
    '--color-background-body': ['#edf1ec', '#070b09'],
    '--color-background-surface': ['#f7f9f5', '#0b120e'],
    '--color-background-card': ['#ffffff', '#0f1914'],
    '--color-background-popover': ['#ffffff', '#13211a'],
    '--color-background-muted': ['#e2e9e1', '#15231b'],
    '--color-background-inverted': ['#0a140e', '#eaf2ea'],

    '--color-text-primary': ['#0c1a12', '#eef5ef'],
    '--color-text-secondary': ['#4d6356', '#93a99b'],
    '--color-text-disabled': ['#93a498', '#4c6054'],
    '--color-text-accent': ['#3a660d', '#c9f24f'],

    '--color-icon-primary': ['#0c1a12', '#eef5ef'],
    '--color-icon-secondary': ['#62796b', '#7e9688'],
    '--color-icon-accent': ['#3a660d', '#c9f24f'],
    '--color-icon-disabled': ['#9bada1', '#4c6054'],

    '--color-accent': ['#3a660d', '#c9f24f'],
    '--color-accent-muted': ['#3a660d14', '#c9f24f1c'],
    '--color-on-accent': ['#f7fbef', '#0b1404'],

    '--color-border': ['#cedbcf', '#1d3127'],
    '--color-border-emphasized': ['#87a08f', '#3f5e4a'],

    '--color-success': ['#0e7a55', '#4fe3a5'],
    '--color-success-muted': ['#d3efe2', '#103327'],
    '--color-on-success': ['#084b35', '#d2f8e6'],
    '--color-warning': ['#8a5a05', '#f6c453'],
    '--color-warning-muted': ['#f6e7c1', '#3b2f0d'],
    '--color-on-warning': ['#5c3d03', '#fbecc4'],
    '--color-error': ['#a32f24', '#ff8f7a'],
    '--color-error-muted': ['#f8dcd6', '#40201a'],
    '--color-on-error': ['#731d15', '#fde3dd'],

    '--color-neutral': ['#0c1a120f', '#eef5ef1a'],
    '--color-overlay': ['#0c1a1280', '#020604cc'],
    '--color-overlay-hover': ['#0c1a120d', '#eef5ef0d'],
    '--color-overlay-pressed': ['#0c1a121a', '#eef5ef1a'],
    '--color-shadow': ['#0c1a1214', '#00000080'],
    '--color-skeleton': ['#d4dfd5', '#20342a'],
    '--color-on-dark': '#f2f8f1',
    '--color-on-light': ['#0c1a12', '#eef5ef'],

    // Tint families used by Astryx badges and banners
    '--color-background-blue': ['#dce9fb', '#15324e'],
    '--color-border-blue': ['#c8dbf5', '#1d4265'],
    '--color-icon-blue': ['#1c4b82', '#9cc9ff'],
    '--color-text-blue': ['#1c4b82', '#9cc9ff'],
    '--color-background-cyan': ['#d5f1eb', '#103c36'],
    '--color-border-cyan': ['#c2e5de', '#155048'],
    '--color-icon-cyan': ['#0f5b50', '#86e7d6'],
    '--color-text-cyan': ['#0f5b50', '#86e7d6'],
    '--color-background-gray': ['#e4eae5', '#22332a'],
    '--color-border-gray': ['#d4dcd6', '#2d4336'],
    '--color-icon-gray': ['#4b5d52', '#cfdcd3'],
    '--color-text-gray': ['#4b5d52', '#cfdcd3'],
    '--color-background-green': ['#e0f1cf', '#1e3a17'],
    '--color-border-green': ['#cde5b7', '#2b5020'],
    '--color-icon-green': ['#2e5713', '#c2ee8c'],
    '--color-text-green': ['#2e5713', '#c2ee8c'],
    '--color-background-orange': ['#fce7cf', '#42290e'],
    '--color-border-orange': ['#f2d3b0', '#5b3a16'],
    '--color-icon-orange': ['#7a4a12', '#ffc98a'],
    '--color-text-orange': ['#7a4a12', '#ffc98a'],
    '--color-background-pink': ['#f8dfea', '#3f1f31'],
    '--color-border-pink': ['#eccbd9', '#562c43'],
    '--color-icon-pink': ['#7a2c52', '#f6a9cd'],
    '--color-text-pink': ['#7a2c52', '#f6a9cd'],
    '--color-background-purple': ['#e9e0fb', '#2d2550'],
    '--color-border-purple': ['#d9cdf2', '#3e356a'],
    '--color-icon-purple': ['#4f3a96', '#cbb6ff'],
    '--color-text-purple': ['#4f3a96', '#cbb6ff'],
    '--color-background-red': ['#fadcd7', '#451813'],
    '--color-border-red': ['#efc6bf', '#5e241d'],
    '--color-icon-red': ['#8a261c', '#ffa597'],
    '--color-text-red': ['#8a261c', '#ffa597'],
    '--color-background-teal': ['#d6ede3', '#143a31'],
    '--color-border-teal': ['#c2e0d3', '#1c4f43'],
    '--color-icon-teal': ['#14604f', '#86e3c8'],
    '--color-text-teal': ['#14604f', '#86e3c8'],
    '--color-background-yellow': ['#f7e9b8', '#3b300c'],
    '--color-border-yellow': ['#ecd896', '#544314'],
    '--color-icon-yellow': ['#6b5209', '#f3cf5f'],
    '--color-text-yellow': ['#6b5209', '#f3cf5f'],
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
