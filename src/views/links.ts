import type { Language } from '../models/types';

/** The 3D station page and the app pass the staff language to each other. */
export const stationPageHref = (language: Language): string => `./station.html?lang=${language}`;
export const appHref = (language: Language): string => `./?lang=${language}`;
