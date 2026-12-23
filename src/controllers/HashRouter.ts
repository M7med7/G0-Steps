import { isScreenName, type ScreenName } from '../models/types';

/** Keeps the current screen in the URL hash (#scan, #result, ...) so Back, Forward and links work. */
export class HashRouter {
  constructor(private readonly location: Location, private readonly history: History) {}

  read(): ScreenName | null {
    const value = this.location.hash.replace(/^#/, '');
    return isScreenName(value) ? value : null;
  }

  /** Adds a history entry, so the browser's Back button returns to the previous screen. */
  push(screen: ScreenName): void {
    if (this.read() !== screen) this.history.pushState(null, '', `#${screen}`);
  }

  /** Corrects the address without adding a history entry. */
  replace(screen: ScreenName): void {
    if (this.read() !== screen) this.history.replaceState(null, '', `#${screen}`);
  }
}
