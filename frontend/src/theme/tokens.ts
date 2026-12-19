export const COLORS = {
  // Modern Vibrant SalesMart Palette (Obsidian Navy + Electric Coral-Orange + Neon Cyan)
  primary: '#FF4D00',
  primaryDark: '#D93B00',
  primaryLight: '#FFF1EB',
  secondary: '#0B1120', // Deep Obsidian Midnight
  secondarySoft: '#162036',
  accent: '#FFB800', // Gold highlight
  cyan: '#0EA5E9', // Modern tech cyan accent
  flashRed: '#E11D48', // Live Bid / Flash Deal crimson
  success: '#10B981', // IMEI Verified / In Stock
  successLight: '#ECFDF5',
  info: '#2563EB',
  infoLight: '#EFF6FF',

  // Surfaces & Neutrals
  background: '#F3F6FA',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  border: '#E2E8F0',
  borderLight: '#EEF2F7',

  // Text
  textPrimary: '#0B1120',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  textOnPrimary: '#FFFFFF',
  textOnDark: '#F8FAFC',

  // Skeleton
  skeletonBase: '#E2E8F0',
  skeletonHighlight: '#F1F5F9',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  full: 999,
} as const;

export const SHADOWS = {
  card: {
    shadowColor: '#0B1120',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 3,
  },
  elevated: {
    shadowColor: '#0B1120',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 8,
  },
} as const;
