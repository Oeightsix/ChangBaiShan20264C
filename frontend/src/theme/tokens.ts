export const DESIGN_TOKENS = {
  colors: {
    ink: {
      900: '#1A1612',
      700: '#3D3329',
      500: '#6B5D4F',
      300: '#9C9183',
    },
    paper: {
      100: '#F7F1E1',
      200: '#ECE3C9',
      300: '#D9CBA5',
    },
    accents: {
      vermilion: '#C14B3A',
      earth: '#8B7355',
      pine: '#6B8E6B',
      imperial: '#B08D4C',
      azure: '#2E5266',
      ink: '#3D3329',
    },
    semantic: {
      borderRule: 'rgba(26,22,18,0.08)',
      highlightWash: 'rgba(193,75,58,0.16)',
    },
  },
  typography: {
    hero: 120,
    h1: 64,
    h2: 36,
    h3: 22,
    body: 16,
    caption: 13,
  },
  fonts: {
    serif: '"Noto Serif SC", "Source Han Serif SC", serif',
    sans: '"Noto Sans SC", "Inter", sans-serif',
    display: '"Playfair Display", serif',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
    section: 128,
    chapter: 192,
  },
}

// Ensure default fallback exports for categorical charting scales based on our semantic accents
export const categoricalChartColors = [
  DESIGN_TOKENS.colors.accents.vermilion,
  DESIGN_TOKENS.colors.accents.imperial,
  DESIGN_TOKENS.colors.accents.azure,
  DESIGN_TOKENS.colors.accents.pine,
  DESIGN_TOKENS.colors.accents.earth,
  DESIGN_TOKENS.colors.accents.ink,
]
