export const COLORS = {
  // Modern Clean SalesMart Palette (Emerald Green + Crisp White + Deep Slate)
  primary: '#16A34A',
  primaryDark: '#15803D',
  primaryLight: '#DCFCE7',
  secondary: '#0F172A', // Deep Slate
  secondarySoft: '#1E293B',
  accent: '#F59E0B', // Gold highlight
  cyan: '#0EA5E9', // Modern tech cyan accent
  flashRed: '#E11D48', // Live Bid / Flash Deal crimson
  success: '#16A34A', // IMEI Verified / In Stock
  successLight: '#DCFCE7',
  info: '#2563EB',
  infoLight: '#EFF6FF',

  // Surfaces & Neutrals
  background: '#F8FAFC',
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
