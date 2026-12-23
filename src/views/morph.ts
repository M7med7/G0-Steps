import morphdom from 'morphdom';

const keyOf = (node: Node): string | undefined =>
  node instanceof Element ? (node.getAttribute('data-key') ?? (node.id || undefined)) : undefined;

/** A canvas loses its drawing when its attributes are touched, so one that shows the same code is left alone. */
const isSameQrCode = (current: Element, next: Element): boolean =>
  current instanceof HTMLCanvasElement && current.dataset['qr'] === next.getAttribute('data-qr');

/**
 * Updates `container`'s children to match `html`, changing only what differs, so focus and running animations survive.
 * An element with a different `data-key` is replaced, which plays its enter animation.
 */
export function morphChildren(container: HTMLElement, html: string): void {
  morphdom(container, `<div>${html}</div>`, {
    childrenOnly: true,
    getNodeKey: keyOf,
    onBeforeElUpdated: (current, next) => !isSameQrCode(current, next),
  });
}
