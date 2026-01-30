/**
 * Global Styles
 * Common styles and utilities used across the app
 */

import { StyleSheet } from 'react-native';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS, TYPOGRAPHY } from './theme';

/**
 * Get light theme colors (always light mode)
 */
export const useAppTheme = () => {
  return COLORS.light;
};

/**
 * Global App Styles
 */
export const GlobalStyles = StyleSheet.create({
  // Container Styles
  container: {
    flex: 1,
  },
  screen: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },

  // Flex Layouts
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rowCenter: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  column: {
    flexDirection: 'column',
  },
  columnCenter: {
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Text Styles
  text: {
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontWeight: TYPOGRAPHY.body1.fontWeight as any,
    lineHeight: TYPOGRAPHY.body1.lineHeight,
  },
  textHeader: {
    fontSize: TYPOGRAPHY.h3.fontSize,
    fontWeight: TYPOGRAPHY.h3.fontWeight as any,
    lineHeight: TYPOGRAPHY.h3.lineHeight,
  },
  textTitle: {
    fontSize: TYPOGRAPHY.h2.fontSize,
    fontWeight: TYPOGRAPHY.h2.fontWeight as any,
    lineHeight: TYPOGRAPHY.h2.lineHeight,
  },
  textCaption: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontWeight: TYPOGRAPHY.caption2.fontWeight as any,
    lineHeight: TYPOGRAPHY.caption2.lineHeight,
  },

  // Button Styles
  button: {
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.md,
  },
  buttonPrimary: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.md,
  },
  buttonSecondary: {
    backgroundColor: COLORS.light.surface,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  buttonText: {
    fontSize: TYPOGRAPHY.button.fontSize,
    fontWeight: TYPOGRAPHY.button.fontWeight as any,
    lineHeight: TYPOGRAPHY.button.lineHeight,
    color: COLORS.white,
  },
  buttonTextSecondary: {
    fontSize: TYPOGRAPHY.button.fontSize,
    fontWeight: TYPOGRAPHY.button.fontWeight as any,
    lineHeight: TYPOGRAPHY.button.lineHeight,
    color: COLORS.primary,
  },

  // Card Styles
  card: {
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.md,
  },
  cardLight: {
    backgroundColor: COLORS.light.card,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.md,
  },
  cardDark: {
    backgroundColor: COLORS.light.card,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.md,
  },

  // Input Styles
  input: {
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: TYPOGRAPHY.body1.fontSize,
    borderWidth: 1,
    borderColor: COLORS.light.border,
  },

  // Badge Styles
  badge: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Divider Styles
  divider: {
    height: 1,
    backgroundColor: COLORS.light.border,
  },

  // Loading Indicator
  loadingContainer: {
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    flex: 1,
  },
});
/**
 * Dynamic Styles Helper
 * Use this to create light mode styles
 */
export const createThemedStyles = () => {
  const theme = COLORS.light;

  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    screen: {
      flex: 1,
      backgroundColor: theme.background,
      paddingHorizontal: SPACING.lg,
    },
    text: {
      color: theme.text,
      fontSize: TYPOGRAPHY.body1.fontSize,
      fontWeight: TYPOGRAPHY.body1.fontWeight as any,
      lineHeight: TYPOGRAPHY.body1.lineHeight,
    },
    textSecondary: {
      color: theme.textSecondary,
      fontSize: TYPOGRAPHY.body2.fontSize,
      fontWeight: TYPOGRAPHY.body2.fontWeight as any,
      lineHeight: TYPOGRAPHY.body2.lineHeight,
    },
    textTertiary: {
      color: theme.textTertiary,
      fontSize: TYPOGRAPHY.caption2.fontSize,
      fontWeight: TYPOGRAPHY.caption2.fontWeight as any,
      lineHeight: TYPOGRAPHY.caption2.lineHeight,
    },
    surface: {
      backgroundColor: theme.surface,
    },
    card: {
      backgroundColor: theme.card,
      borderRadius: BORDER_RADIUS.lg,
      padding: SPACING.lg,
      ...SHADOWS.md,
    },
    header: {
      color: theme.text,
      fontSize: TYPOGRAPHY.h3.fontSize,
      fontWeight: TYPOGRAPHY.h3.fontWeight as any,
      lineHeight: TYPOGRAPHY.h3.lineHeight,
    },
    border: {
      borderColor: theme.border,
    },
  });
};
