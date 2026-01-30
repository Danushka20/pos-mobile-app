/**
 * Font Configuration for Study App
 * Centralized font definitions and sizes
 */

// Font families - update with your custom fonts
export const FONTS = {
  // Poppins Font Family (Primary)
  POPPINS: {
    regular: 'Poppins-Regular',
    semiBold: 'Poppins-SemiBold',
    bold: 'Poppins-Bold',
    light: 'Poppins-Light',
  },

  // Roboto Font Family (Alternative)
  ROBOTO: {
    regular: 'Roboto-Regular',
    bold: 'Roboto-Bold',
    light: 'Roboto-Light',
  },

  // Open Sans Font Family (Alternative)
  OPEN_SANS: {
    regular: 'OpenSans-Regular',
    bold: 'OpenSans-Bold',
    light: 'OpenSans-Light',
  },

  // System Fallback (if custom fonts not available)
  SYSTEM: {
    regular: 'System',
    bold: 'System',
    light: 'System',
  },
} as const;

// Default font to use throughout the app
export const DEFAULT_FONT = FONTS.POPPINS.regular;
export const DEFAULT_FONT_BOLD = FONTS.POPPINS.bold;
export const DEFAULT_FONT_SEMIBOLD = FONTS.POPPINS.semiBold;
export const DEFAULT_FONT_LIGHT = FONTS.POPPINS.light;

/**
 * Font size scale
 * Used for consistency across the app
 */
export const FONT_SIZES = {
  xs: 10,      // Extra small (hints, minimal text)
  sm: 12,      // Small (captions, labels)
  base: 14,    // Base (body text default)
  lg: 16,      // Large (body text emphasis)
  xl: 18,      // Extra large (subheadings)
  '2xl': 20,   // 2X large (headings)
  '3xl': 24,   // 3X large (major headings)
  '4xl': 28,   // 4X large (prominent headings)
  '5xl': 32,   // 5X large (main title)
} as const;

/**
 * Line height scale
 * Maintains proper text spacing
 */
export const LINE_HEIGHTS = {
  xs: 12,      // Tight line height for small text
  sm: 14,      // Small line height for captions
  base: 16,    // Standard line height
  lg: 18,      // Large line height for readability
  xl: 20,      // Extra large line height
  '2xl': 24,   // For medium headings
  '3xl': 28,   // For larger headings
  '4xl': 32,   // For major headings
  '5xl': 36,   // For main titles
} as const;

/**
 * Font weight presets
 * Use with fontWeight property
 */
export const FONT_WEIGHTS = {
  light: '300' as const,
  normal: '400' as const,
  medium: '500' as const,
  semiBold: '600' as const,
  bold: '700' as const,
  extraBold: '800' as const,
} as const;

/**
 * Typography styles for common use cases
 */
export const TEXT_STYLES = {
  // Large headings
  h1: {
    fontSize: FONT_SIZES['5xl'],
    fontWeight: FONT_WEIGHTS.bold,
    lineHeight: LINE_HEIGHTS['5xl'],
    fontFamily: FONTS.POPPINS.bold,
  },

  // Medium-large headings
  h2: {
    fontSize: FONT_SIZES['4xl'],
    fontWeight: FONT_WEIGHTS.bold,
    lineHeight: LINE_HEIGHTS['4xl'],
    fontFamily: FONTS.POPPINS.bold,
  },

  // Medium headings
  h3: {
    fontSize: FONT_SIZES['3xl'],
    fontWeight: FONT_WEIGHTS.semiBold,
    lineHeight: LINE_HEIGHTS['3xl'],
    fontFamily: FONTS.POPPINS.semiBold,
  },

  // Small headings
  h4: {
    fontSize: FONT_SIZES['2xl'],
    fontWeight: FONT_WEIGHTS.semiBold,
    lineHeight: LINE_HEIGHTS['2xl'],
    fontFamily: FONTS.POPPINS.semiBold,
  },

  // Large body text
  body1: {
    fontSize: FONT_SIZES.lg,
    fontWeight: FONT_WEIGHTS.normal,
    lineHeight: LINE_HEIGHTS.lg,
    fontFamily: FONTS.POPPINS.regular,
  },

  // Standard body text
  body2: {
    fontSize: FONT_SIZES.base,
    fontWeight: FONT_WEIGHTS.normal,
    lineHeight: LINE_HEIGHTS.base,
    fontFamily: FONTS.POPPINS.regular,
  },

  // Large caption text
  caption1: {
    fontSize: FONT_SIZES.sm,
    fontWeight: FONT_WEIGHTS.medium,
    lineHeight: LINE_HEIGHTS.sm,
    fontFamily: FONTS.POPPINS.regular,
  },

  // Small caption text
  caption2: {
    fontSize: FONT_SIZES.xs,
    fontWeight: FONT_WEIGHTS.normal,
    lineHeight: LINE_HEIGHTS.xs,
    fontFamily: FONTS.POPPINS.light,
  },

  // Bold emphasis
  bold: {
    fontWeight: FONT_WEIGHTS.bold,
    fontFamily: FONTS.POPPINS.bold,
  },

  // Semibold emphasis
  semiBold: {
    fontWeight: FONT_WEIGHTS.semiBold,
    fontFamily: FONTS.POPPINS.semiBold,
  },

  // Light/subtle text
  light: {
    fontWeight: FONT_WEIGHTS.light,
    fontFamily: FONTS.POPPINS.light,
  },
} as const;

/**
 * Default text style to apply globally
 */
export const GLOBAL_TEXT_STYLE = {
  fontFamily: DEFAULT_FONT,
  fontSize: FONT_SIZES.base,
  lineHeight: LINE_HEIGHTS.base,
} as const;

/**
 * Platform-specific font configurations
 */
export const PLATFORM_FONTS = {
  ios: {
    default: FONTS.POPPINS.regular,
    semiBold: FONTS.POPPINS.semiBold,
    bold: FONTS.POPPINS.bold,
  },
  android: {
    default: FONTS.POPPINS.regular,
    semiBold: FONTS.POPPINS.semiBold,
    bold: FONTS.POPPINS.bold,
  },
} as const;
