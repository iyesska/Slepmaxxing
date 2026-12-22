export const colors = {
  bg: '#0B1220',
  bgElevated: '#121C2E',
  bgCard: '#162235',
  bgCardAlt: '#1A2940',
  border: '#24324A',
  borderSoft: '#1D2A3F',
  text: '#F3F7FB',
  textMuted: '#9AA9BC',
  textDim: '#6F829A',
  primary: '#7CE7D8',
  primarySoft: 'rgba(124,231,216,0.14)',
  accent: '#A7B8FF',
  accentSoft: 'rgba(167,184,255,0.14)',
  warn: '#F2C97D',
  warnSoft: 'rgba(242,201,125,0.14)',
  danger: '#F28B9A',
  dangerSoft: 'rgba(242,139,154,0.14)',
  success: '#86E0A3',
  successSoft: 'rgba(134,224,163,0.14)',
  chart1: '#7CE7D8',
  chart2: '#A7B8FF',
  chart3: '#F2C97D',
  chart4: '#F28B9A',
  chartGrid: '#24324A',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 10, md: 16, lg: 22, pill: 999 } as const;
export const typography = {
  title: { fontSize: 30, fontWeight: '700' as const, color: colors.text },
  h2: { fontSize: 22, fontWeight: '700' as const, color: colors.text },
  h3: { fontSize: 17, fontWeight: '600' as const, color: colors.text },
  body: { fontSize: 15, lineHeight: 22, color: colors.text },
  muted: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
  small: { fontSize: 12, lineHeight: 16, color: colors.textMuted },
  label: { fontSize: 12, letterSpacing: 0.6, textTransform: 'uppercase' as const, color: colors.textMuted, fontWeight: '600' as const },
};
export const shadow = {
  card: { shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
};
