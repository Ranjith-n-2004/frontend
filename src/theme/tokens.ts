export const THEME_COLORS = {
  brand: {
    oceanNavy: '#102A43',
    oceanBlue: '#176B87',
    oceanTeal: '#18A999',
    emeraldGreen: '#27AE60',
  },
  light: {
    pageBg: '#F4F7FA',
    cardBg: '#FFFFFF',
    primaryText: '#172B3A',
    secondaryText: '#526477',
    border: '#DCE5EC',
    sidebar: '#102A43',
    activeNav: '#176B87',
    primaryButton: '#27AE60',
    successBg: '#E8F5ED',
  },
  dark: {
    pageBg: '#0B1726',
    sidebar: '#102A43',
    cardBg: '#14283D',
    elevatedSurface: '#1B344B',
    primaryText: '#F4F7FA',
    secondaryText: '#A9BAC9',
    border: '#294258',
    primaryAccent: '#27AE60',
    secondaryAccent: '#18A999',
  },
  semantic: {
    success: '#27AE60',
    info: '#176B87',
    warning: '#D99024',
    error: '#DC5252',
    neutral: '#7B8996',
  },
  chart: {
    fuelConsumption: '#176B87',
    co2Emissions: '#27AE60',
    fuelExpenditure: '#D99024',
    voyageDuration: '#18A999',
    baseline: '#7B8996',
    selectedPareto: '#27AE60',
  },
} as const;

export const UI_BUTTON_PRIMARY =
  'inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-md bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-white transition-colors whitespace-nowrap shrink-0 disabled:opacity-50';

export const UI_BUTTON_SECONDARY =
  'inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-md bg-[var(--btn-secondary-bg)] hover:bg-[var(--btn-secondary-hover)] text-white transition-colors whitespace-nowrap shrink-0 disabled:opacity-50';

export const UI_BUTTON_OUTLINE =
  'inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-md border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50';

export const UI_CARD =
  'bg-[var(--bg-card)] border border-[var(--border-color)] rounded-lg';

export const UI_SECTION_HEADING =
  'text-xl sm:text-2xl font-semibold text-[var(--text-primary)]';
