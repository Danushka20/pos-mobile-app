/**
 * Theme Configuration
 * Centralized colors, fonts, and styling for the entire app
 */

export const COLORS = {
  // Primary Colors
  primary: '#3B82F6',
  primaryLight: '#DBEAFE',
  primaryDark: '#1E40AF',

  // Accent Colors - Vibrant & Professional
  success: '#3ebc35ff',
  successLight: '#D1FAE5',
  warning: '#d9e014d0',
  warningLight: '#FEF3C7',
  danger: '#EF4444',
  dangerLight: '#FEE2E2',
  info: '#EC4899',
  infoLight: '#FCE7F3',
  purple: '#8B5CF6',
  purpleLight: '#EDE9FE',
  cyan: '#06B6D4',
  cyanLight: '#CFFAFE',
  indigo: '#6366F1',
  indigoLight: '#E0E7FF',

  // Light Mode (Only Mode)
  light: {
    background: '#FFFFFF',
    surface: '#F8FAFC',
    text: '#0F172A',
    textSecondary: '#64748B',
    textTertiary: '#94A3B8',
    border: '#E2E8F0',
    card: '#FFFFFF',
    shadow: '#000000',
  },

  // Utility Colors
  transparent: 'transparent',
  white: '#FFFFFF',
  black: '#0F172A',
  gray: {
    50: '#F9FAFB',
    100: '#F3F4F6',
    200: '#E5E7EB',
    300: '#D1D5DB',
    400: '#9CA3AF',
    500: '#6B7280',
    600: '#4B5563',
    700: '#374151',
    800: '#1F2937',
    900: '#111827',
  },
};

export const FONTS = {
  // Font Sizes
  sizes: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 20,
    '2xl': 24,
    '3xl': 28,
    '4xl': 32,
    '5xl': 36,
    '6xl': 40,
  },

  // Font Weights
  weights: {
    thin: 100,
    extralight: 200,
    light: 300,
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
    extrabold: 800,
    black: 900,
  } as const,

  // Font Families
  families: {
    // Poppins (Primary - Modern, Clean)
    poppinsRegular: 'Poppins-Regular',
    poppinsBold: 'Poppins-Bold',
    poppinsSemiBold: 'Poppins-SemiBold',
    poppinsLight: 'Poppins-Light',

    // Roboto (Alternative)
    robotoRegular: 'Roboto-Regular',
    robotoBold: 'Roboto-Bold',

    // Open Sans (Alternative)
    openSansRegular: 'OpenSans-Regular',
    openSansBold: 'OpenSans-Bold',

    // System Fallback
    regular: 'System',
    bold: 'System',
    semibold: 'System',
  },
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 40,
};

export const BORDER_RADIUS = {
  none: 0,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  '2xl': 20,
  '3xl': 24,
  full: 9999,
};

export const SHADOWS = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  xl: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
};

export const TYPOGRAPHY = {
  // Display Styles
  display1: {
    fontSize: FONTS.sizes['6xl'],
    fontWeight: FONTS.weights.bold,
    fontFamily: FONTS.families.poppinsBold,
    lineHeight: 48,
    letterSpacing: -0.5,
  },
  display2: {
    fontSize: FONTS.sizes['5xl'],
    fontWeight: FONTS.weights.bold,
    fontFamily: FONTS.families.poppinsBold,
    lineHeight: 44,
    letterSpacing: -0.3,
  },

  // Heading Styles
  h1: {
    fontSize: FONTS.sizes['4xl'],
    fontWeight: FONTS.weights.bold,
    fontFamily: FONTS.families.poppinsBold,
    lineHeight: 40,
  },
  h2: {
    fontSize: FONTS.sizes['3xl'],
    fontWeight: FONTS.weights.bold,
    fontFamily: FONTS.families.poppinsBold,
    lineHeight: 36,
  },
  h3: {
    fontSize: FONTS.sizes['2xl'],
    fontWeight: FONTS.weights.semibold,
    fontFamily: FONTS.families.poppinsSemiBold,
    lineHeight: 32,
  },
  h4: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.semibold,
    fontFamily: FONTS.families.poppinsSemiBold,
    lineHeight: 28,
  },

  // Body Styles
  body1: {
    fontSize: FONTS.sizes.base,
    fontWeight: FONTS.weights.normal,
    fontFamily: FONTS.families.poppinsRegular,
    lineHeight: 24,
  },
  body2: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.normal,
    fontFamily: FONTS.families.poppinsRegular,
    lineHeight: 20,
  },

  // Caption Styles
  caption1: {
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.medium,
    fontFamily: FONTS.families.poppinsRegular,
    lineHeight: 18,
  },
  caption2: {
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.normal,
    fontFamily: FONTS.families.poppinsLight,
    lineHeight: 16,
  },

  // Button Styles
  button: {
    fontSize: FONTS.sizes.base,
    fontWeight: FONTS.weights.semibold,
    fontFamily: FONTS.families.poppinsSemiBold,
    lineHeight: 22,
  },
  buttonSmall: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    fontFamily: FONTS.families.poppinsSemiBold,
    lineHeight: 20,
  },
};
