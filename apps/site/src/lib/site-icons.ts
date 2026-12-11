// Ícones da landing: traços copiados do Lucide (https://lucide.dev, licença ISC,
// Copyright (c) Lucide Contributors), viewBox 24, traço 2px em currentColor.
// Círculos e retângulos do original foram reescritos como <path> equivalentes para que
// todo ícone seja uma lista de `d`.
export const SITE_ICON_PATHS = {
  // lucide: triangle-alert
  alert: [
    'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3',
    'M12 9v4',
    'M12 17h.01',
  ],
  // lucide: check
  check: ['M20 6 9 17l-5-5'],
  // lucide: shield-check
  shield: [
    'M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z',
    'm9 12 2 2 4-4',
  ],
  // lucide: smartphone (rect 14x20 em x5 y2, rx2)
  smartphone: [
    'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z',
    'M12 18h.01',
  ],
  // lucide: arrow-down
  'arrow-down': ['M12 5v14', 'm19 12-7 7-7-7'],
  // lucide: chevron-down (seta do FAQ)
  'chevron-down': ['m6 9 6 6 6-6'],
  // lucide: search (lupa; círculo r8 em 11,11)
  search: ['M3 11a8 8 0 1 0 16 0a8 8 0 1 0-16 0', 'm21 21-4.34-4.34'],
} as const satisfies Record<string, readonly string[]>;

export type SiteIconName = keyof typeof SITE_ICON_PATHS;
