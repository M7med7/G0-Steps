import type { ActionCategory } from '../models/types';

const icon = (shapes: string, className = 'icon'): string =>
  `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes}</svg>`;

/** Arrows point along the reading direction, so they flip on right-to-left screens. */
const directionalIcon = (shapes: string): string => icon(shapes, 'icon icon-directional');

export const ICONS = {
  check: icon('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  close: icon('<path d="M6 6l12 12M18 6L6 18"/>'),
  info: icon('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.8v.1"/>'),
  forward: directionalIcon('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  back: directionalIcon('<path d="M15 6l-6 6 6 6"/>'),
  next: directionalIcon('<path d="M9 6l6 6-6 6"/>'),
  card: icon('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M7 9v6M10 9v6M13 9v6M16 9v6"/>'),
  globe: icon('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>'),
  cube: icon('<path d="M12 2.8 20 7.2v9.6l-8 4.4-8-4.4V7.2zM4 7.2l8 4.4 8-4.4M12 11.6v9.6"/>'),
  settings: icon('<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>'),
  plug: icon('<path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4"/>'),
} as const;

const OCTAGON = '<path d="M8.2 2.8h7.6l5.4 5.4v7.6l-5.4 5.4H8.2l-5.4-5.4V8.2z"/><path d="M12 7.5v5.5M12 16.3v.1"/>';

/** Each category has its own shape, so it can be told apart without colour. */
export const CATEGORY_ICONS: Readonly<Record<ActionCategory, string>> = {
  low: icon('<circle cx="12" cy="12" r="9"/><path d="M8 12.4l2.8 2.8L16.2 9.6"/>'),
  moderate: icon('<path d="M10.3 4.2 2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0zM12 9.5v4.5M12 17.2v.1"/>'),
  high: icon('<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.3v.1"/>'),
  urgent: icon(OCTAGON),
  incomplete: icon('<circle cx="12" cy="12" r="9" stroke-dasharray="3.2 2.6"/><path d="M8 12h8"/>'),
};
