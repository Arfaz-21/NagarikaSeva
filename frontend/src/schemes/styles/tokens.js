/**
 * Design tokens for the Schemes module
 * Scopes colors to --scheme-* variables for easy customization
 */

export const colors = {
  primary: {
    DEFAULT: '#2563EB',
    hover: '#1D4ED8',
    50: '#EFF6FF',
    100: '#DBEAFE',
    200: '#BFDBFE',
    300: '#93C5FD',
    400: '#60A5FA',
    500: '#3B82F6',
    600: '#2563EB',
    700: '#1D4ED8',
    800: '#1E40AF',
    900: '#1E3A8A',
  },
  text: {
    primary: '#111827',
    secondary: '#4B5563',
    muted: '#9CA3AF',
  },
  border: {
    DEFAULT: '#E5E7EB',
  },
  background: {
    DEFAULT: '#FFFFFF',
    surface: '#F9FAFB',
    mint: '#ECFDF5',
  },
}

export const spacing = {
  xs: '4px',
  sm: '8px',
  md: '16px',
  lg: '24px',
  xl: '32px',
  '2xl': '48px',
  '3xl': '64px',
}

export const borderRadius = {
  sm: '4px',
  DEFAULT: '8px',
  lg: '12px',
  xl: '16px',
  '2xl': '24px',
  full: '9999px',
}

export const shadows = {
  sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
  DEFAULT: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
  lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
  xl: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
}

export const typography = {
  fontFamily: {
    sans: ['Inter', 'system-ui', 'sans-serif'],
    kannada: ['Inter', 'Noto Sans Kannada', 'system-ui', 'sans-serif'],
  },
  fontSize: {
    xs: '0.75rem',
    sm: '0.875rem',
    base: '1rem',
    lg: '1.125rem',
    xl: '1.25rem',
    '2xl': '1.5rem',
    '3xl': '1.875rem',
    '4xl': '2.25rem',
  },
  fontWeight: {
    light: '300',
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
  lineHeight: {
    tight: '1.25',
    normal: '1.5',
    relaxed: '1.75',
  },
}

// CSS variable injection for the module
export const getModuleCSSVariables = () => {
  const cssVars = {
    '--scheme-primary': colors.primary.DEFAULT,
    '--scheme-primary-hover': colors.primary.hover,
    '--scheme-primary-50': colors.primary[50],
    '--scheme-primary-100': colors.primary[100],
    '--scheme-primary-200': colors.primary[200],
    '--scheme-text-primary': colors.text.primary,
    '--scheme-text-secondary': colors.text.secondary,
    '--scheme-text-muted': colors.text.muted,
    '--scheme-border': colors.border.DEFAULT,
    '--scheme-bg': colors.background.DEFAULT,
    '--scheme-bg-surface': colors.background.surface,
    '--scheme-bg-mint': colors.background.mint,
    '--scheme-radius-sm': borderRadius.sm,
    '--scheme-radius-default': borderRadius.DEFAULT,
    '--scheme-radius-lg': borderRadius.lg,
    '--scheme-shadow-sm': shadows.sm,
    '--scheme-shadow-default': shadows.DEFAULT,
    '--scheme-shadow-lg': shadows.lg,
  }
  return cssVars
}

export default {
  colors,
  spacing,
  borderRadius,
  shadows,
  typography,
  getModuleCSSVariables,
}
