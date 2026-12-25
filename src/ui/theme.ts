import { createContext, useContext } from 'react';

/**
 * The whole look of the app lives in this file and in the components next to it.
 * Change colors, spacing, corner sizes or type here to restyle every screen.
 */
export interface Palette {
  /** The sheet that holds the content of every screen. */
  bg: string;
  /** Cards, inputs and keys on the sheet. */
  surface: string;
  sunken: string;
  /** Hairline between rows. */
  line: string;
  /** Edge of inputs and tiles. */
  outline: string;
  tile: string;
  ink: string;
  muted: string;
  primary: string;
  primarySoft: string;
  onPrimary: string;
  attention: string;
  attentionSoft: string;
  danger: string;
  dangerSoft: string;
  success: string;
  successSoft: string;
  scrim: string;
  /** Flowing background behind the sheet, top to bottom. See HERO_STOPS. */
  hero: readonly [string, string, string, string, string, string];
  heroMuted: string;
  heroGlow: readonly [string, string];
  /** See-through cards and buttons on the hero. */
  glass: string;
  glassEdge: string;
  glassButton: string;
  /** Main buttons and selected chips. */
  night: readonly [string, string, string];
  /** Progress bars, from the start to the knob. */
  progress: readonly [string, string, string];
  /** Ring slices, largest first. Icons on the first three are white. */
  ring: readonly [string, string, string, string, string];
  ringInk: string;
  figure: string;
  tabBar: string;
  tabDisc: string;
}

export const HERO_STOPS = [0, 0.14, 0.26, 0.37, 0.46, 1] as const;
export const NIGHT_STOPS = [0.35, 0.65, 1] as const;

export const light: Palette = {
  bg: '#FFFFFF',
  surface: '#F8F6F8',
  sunken: '#F1EFF1',
  line: '#EFEDEF',
  outline: '#DDD7DE',
  tile: '#FDFCFD',
  ink: '#0C0A0C',
  muted: '#6B666B',
  primary: '#6A3A6C',
  primarySoft: '#F1EBF2',
  onPrimary: '#FFFFFF',
  attention: '#8F5200',
  attentionSoft: '#FCEBD9',
  danger: '#AE2440',
  dangerSoft: '#FBE3E6',
  success: '#0A7A50',
  successSoft: '#CDEFE0',
  scrim: 'rgba(28,16,30,0.45)',
  hero: ['#C3A8DB', '#D2B7D5', '#E0C6D2', '#F1D7D0', '#F8DCCC', '#F7DFD8'],
  heroMuted: '#45344A',
  heroGlow: ['#B591DE', '#FFE3D2'],
  glass: 'rgba(255,255,255,0.34)',
  glassEdge: 'rgba(255,255,255,0.3)',
  glassButton: 'rgba(110,70,60,0.16)',
  night: ['#211E21', '#33263A', '#74487A'],
  progress: ['#ECBD9B', '#C795B0', '#7D63A8'],
  ring: ['#692C70', '#925B89', '#9D809A', '#CFC6D0', '#E9E2EA'],
  ringInk: '#2F1F2D',
  figure: '#5A0D38',
  tabBar: 'rgba(238,237,238,0.95)',
  tabDisc: '#FFFFFF',
};

export const dark: Palette = {
  bg: '#161316',
  surface: '#211D22',
  sunken: '#2B262C',
  line: '#2C272D',
  outline: '#453E47',
  tile: '#241F25',
  ink: '#F6F1F6',
  muted: '#ABA2AC',
  primary: '#D9B0E0',
  primarySoft: '#38293C',
  onPrimary: '#FFFFFF',
  attention: '#F3BC7C',
  attentionSoft: '#3E2C18',
  danger: '#F792A2',
  dangerSoft: '#451F28',
  success: '#6AD3A6',
  successSoft: '#173A2D',
  scrim: 'rgba(0,0,0,0.62)',
  hero: ['#3B2A4E', '#402C49', '#432C42', '#472E3B', '#4A3036', '#2C2127'],
  heroMuted: '#D3C4D6',
  heroGlow: ['#5B3E80', '#754B52'],
  glass: 'rgba(255,255,255,0.09)',
  glassEdge: 'rgba(255,255,255,0.1)',
  glassButton: 'rgba(255,255,255,0.13)',
  night: ['#4B3350', '#5E3F65', '#85558C'],
  progress: ['#ECBD9B', '#D39BB8', '#A98AD6'],
  ring: ['#8A4893', '#9A6293', '#806580', '#B9ACBB', '#DCD2DE'],
  ringInk: '#2F1F2D',
  figure: '#FFFFFF',
  tabBar: 'rgba(48,42,49,0.96)',
  tabDisc: '#1D191E',
};

/** Choices for accounts, categories and jars. Each reads on both themes. */
export const SWATCHES = [
  '#2F8F6B', '#2C8C99', '#3D6FB6', '#5E6BB8', '#7A5BB5', '#C2417C',
  '#C8553D', '#9A5A2E', '#B7860B', '#5D8A2B', '#4C7FD0', '#6B7C79',
] as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 18, sheet: 21, pill: 999 } as const;
/** Smallest comfortable touch target. */
export const TOUCH = 48;
/** Height of the title row at the top of every screen, without the status bar. */
export const TITLE_BAR = 56;
/** Space the floating tab bar needs at the end of a scrolling tab. */
export const TAB_SPACE = 124;
/** The hero shows this much on both sides of the sheet. */
export const SHEET_EDGE = 6;

export type Weight = '400' | '500' | '600' | '700';

export const type = {
  hero: { fontSize: 36, lineHeight: 44, weight: '500', letterSpacing: -1.2 },
  title: { fontSize: 23, lineHeight: 30, weight: '500', letterSpacing: -0.4 },
  heading: { fontSize: 20, lineHeight: 26, weight: '500', letterSpacing: -0.3 },
  body: { fontSize: 16, lineHeight: 23, weight: '400', letterSpacing: 0 },
  strong: { fontSize: 16, lineHeight: 23, weight: '600', letterSpacing: -0.1 },
  label: { fontSize: 14, lineHeight: 20, weight: '500', letterSpacing: 0 },
  caption: { fontSize: 13, lineHeight: 18, weight: '400', letterSpacing: 0 },
} as const satisfies Record<string, { fontSize: number; lineHeight: number; weight: Weight; letterSpacing: number }>;

export type TextVariant = keyof typeof type;

const LATIN: Record<Weight, string> = {
  '400': 'InterTight_400Regular',
  '500': 'InterTight_500Medium',
  '600': 'InterTight_600SemiBold',
  '700': 'InterTight_700Bold',
};
const ARABIC: Record<Weight, string> = {
  '400': 'IBMPlexSansArabic_400Regular',
  '500': 'IBMPlexSansArabic_500Medium',
  '600': 'IBMPlexSansArabic_600SemiBold',
  '700': 'IBMPlexSansArabic_700Bold',
};

export const fontFor = (weight: Weight, arabic: boolean) => (arabic ? ARABIC : LATIN)[weight];

/** Adds transparency to a #RRGGBB color. */
export const alpha = (hex: string, opacity: number) =>
  hex + Math.round(opacity * 255).toString(16).padStart(2, '0');

export interface Theme {
  colors: Palette;
  isDark: boolean;
}

export const ThemeContext = createContext<Theme>({ colors: light, isDark: false });
export const useTheme = () => useContext(ThemeContext);
export const useColors = () => useContext(ThemeContext).colors;
