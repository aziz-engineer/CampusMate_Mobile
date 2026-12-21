export const lightColors = {
  bgPage: "#F7F8FA",
  bgSurface: "#FFFFFF",
  bgMuted: "#F1F3F5",
  bgElevated: "#FFFFFF",
  textMain: "#171A21",
  textSecondary: "#515C6D",
  textMuted: "#697586",
  borderSubtle: "#E2E6EC",
  accentPrimary: "#2457D6",
  accentHover: "#1D46B8",
  accentSoft: "#EEF3FF",
  danger: "#DC2626",
  dangerSoft: "#FEF2F2",
  success: "#16A34A",
  successSoft: "#F0FDF4",
  warning: "#D97706",
  warningSoft: "#FFFBEB",
} as const;

export const darkColors = {
  bgPage: "#101114",
  bgSurface: "#181A20",
  bgMuted: "#20232B",
  bgElevated: "#292D36",
  textMain: "#F2F4F8",
  textSecondary: "#BCC4D0",
  textMuted: "#929DAD",
  borderSubtle: "#303540",
  accentPrimary: "#739BFF",
  accentHover: "#5C88FA",
  accentSoft: "#1B2642",
  danger: "#F87171",
  dangerSoft: "#3B1818",
  success: "#4ADE80",
  successSoft: "#143322",
  warning: "#FBBF24",
  warningSoft: "#382811",
} as const;

export type ThemeColors = {
  [K in keyof typeof lightColors]: string;
};

export const radii = {
  card: 12,
  control: 8,
  pill: 9999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const controlHeights = {
  sm: 32,
  md: 40,
  lg: 48,
} as const;
