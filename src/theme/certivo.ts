export const certivoTheme = {
  colors: {
    ink: '#14261F',
    primary: '#1B5E4A',
    sidebarAndCta: '#164F3E',
    statusGreen: '#2F9B6D',
    mint: '#D8F0E4',
    activeItem: '#E7F3EE',
    canvasFrom: '#F4F5F3',
    canvasTo: '#F7F8F6',
    surface: '#FFFFFF',
    border: 'rgba(20, 38, 31, 0.09)',
    textSecondary: '#5C6B66',
    alert: '#B8892D',
    alertSoft: '#FBF5E8',
    infoBlue: '#2E86AB',
    infoSoft: '#EBF5F9',
    danger: '#B43F3B',
    dangerSoft: '#FCEEEE',
  },
  fonts: {
    display: "'Montserrat', sans-serif",
    body: "'Plus Jakarta Sans', sans-serif",
    mono: "'JetBrains Mono', monospace",
  },
  externalLinks: {
    certivoWebsite:
      (typeof import.meta !== 'undefined' && import.meta.env?.VITE_CERTIVO_WEBSITE_URL) ||
      'https://certivo.com',
  },
} as const;

export type CertivoTheme = typeof certivoTheme;
