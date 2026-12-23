/** Fixed ids and copy only, never user input: values go into the markup unescaped. */
export interface SegmentedOption {
  readonly value: string;
  readonly label: string;
}

export interface SegmentedProps {
  readonly label: string;
  readonly options: readonly SegmentedOption[];
  readonly selected: string | null;
  /** The data-action each button sends, with its value in `data-<field>`. */
  readonly action: string;
  readonly field: string;
  /** Extra data-* attributes on every button, such as which exam item it answers. */
  readonly data?: Readonly<Record<string, string>>;
}

/** A row of choices where one is selected. */
export function segmented({ label, options, selected, action, field, data = {} }: SegmentedProps): string {
  const extraData = Object.entries(data)
    .map(([name, value]) => ` data-${name}="${value}"`)
    .join('');
  const buttons = options
    .map(
      ({ value, label: text }) =>
        `<button type="button" data-action="${action}" data-${field}="${value}"${extraData} aria-pressed="${value === selected}">${text}</button>`,
    )
    .join('');
  return `<div class="segmented" role="group" aria-label="${label}">${buttons}</div>`;
}
