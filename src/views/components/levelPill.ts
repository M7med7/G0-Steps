import type { ActionCategory } from '../../models/types';
import { CATEGORY_ICONS } from '../icons';

export const levelPill = (category: ActionCategory, label: string): string =>
  `<span class="level-pill tone-${category}">${CATEGORY_ICONS[category]}<span>${label}</span></span>`;
