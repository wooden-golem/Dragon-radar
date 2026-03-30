/**
 * Dragon Radar Design System
 * Sci-fi / anime radar aesthetic — neon greens on deep space darks
 */

export const Colors = {
  // Core palette
  background: '#0a0a0f',
  backgroundMid: '#0d1117',
  backgroundSurface: '#12151f',
  backgroundCard: '#161b27',

  // Radar green spectrum
  radarGreen: '#00ff88',
  radarGreenDim: '#00cc6a',
  radarGreenGlow: 'rgba(0, 255, 136, 0.3)',
  radarGreenFaint: 'rgba(0, 255, 136, 0.08)',
  radarGreenSweep: 'rgba(0, 255, 136, 0.15)',

  // Accent colors
  accentBlue: '#00b4ff',
  accentPurple: '#8b5cf6',
  accentOrange: '#ff6b35',
  accentYellow: '#ffd700',

  // Status colors
  statusActive: '#00ff88',
  statusPending: '#ffd700',
  statusDenied: '#ff4444',
  statusOffline: '#555577',
  statusEmergency: '#ff2244',

  // Text
  textPrimary: '#e8f4f0',
  textSecondary: '#7a9090',
  textMuted: '#445566',
  textInverse: '#0a0a0f',

  // Borders
  borderSubtle: 'rgba(0, 255, 136, 0.15)',
  borderActive: 'rgba(0, 255, 136, 0.6)',
  borderCard: 'rgba(255, 255, 255, 0.06)',

  // Overlays
  overlayDark: 'rgba(10, 10, 15, 0.85)',
  overlayModal: 'rgba(10, 10, 15, 0.92)',

  // Grid lines
  gridLine: 'rgba(0, 255, 136, 0.1)',
  gridLineMid: 'rgba(0, 255, 136, 0.06)',

  // Contact dot colors — each contact gets a unique hue
  dotColors: [
    '#00ff88', // green
    '#00b4ff', // blue
    '#ff6b35', // orange
    '#ffd700', // gold
    '#ff44aa', // pink
    '#8b5cf6', // purple
    '#00ffcc', // cyan
    '#ff2244', // red
  ],
};

export const Typography = {
  fontFamily: {
    mono: 'SpaceMono',
    sans: 'System',
  },
  fontSize: {
    xs: 10,
    sm: 12,
    base: 14,
    md: 16,
    lg: 18,
    xl: 22,
    xxl: 28,
    display: 36,
  },
  fontWeight: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
  letterSpacing: {
    tight: -0.5,
    normal: 0,
    wide: 1,
    widest: 3,
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  screenPadding: 20,
};

export const Radius = {
  sm: 6,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const Shadows = {
  radarGlow: {
    shadowColor: Colors.radarGreen,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
  cardGlow: {
    shadowColor: Colors.radarGreen,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
};

export const Animation = {
  sweepDuration: 3000,       // radar sweep period in ms
  pulseDuration: 1800,       // dot pulse period in ms
  pingDuration: 2200,        // new-contact ping period in ms
  transitionFast: 200,
  transitionMedium: 350,
  transitionSlow: 600,
};

// Radar geometry constants
export const Radar = {
  rings: 4,               // number of concentric rings
  dotSize: 10,            // default contact dot diameter
  dotSizeLarge: 14,       // dot diameter for favorites
  sweepOpacityMax: 0.6,
  maxDisplayDistance: 50, // km — beyond this shows "far"
};
