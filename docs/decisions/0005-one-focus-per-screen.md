# ADR-0005: One focus per screen, and no data-source labels

**Status:** Accepted

**Date:** 2026-12-23

**Authors:** Mohammed Alharbi

---

## Context

A walkthrough of the previous interface showed that people didn't know where to look. Every screen carried a badge, a side panel, sensor status and explanatory notes next to the one thing the user had to do. The 1280×800 layout was scaled to fit the window, so on a phone it was small or rearranged by script.

ADR-0001 also required a permanent "Simulated data" label. The team wants the app to look and behave like the finished station.

---

## Decision

1. **One focus per screen.** A screen shows one heading, one task and one main button. Everything secondary (why a question is asked, the foot map, more advice, languages, setup) opens in a sheet when asked for.
2. **No data-source, prototype or simulation labels** on any screen or in the QR code. This replaces the label required by ADR-0001 and ADR-0003.
3. **Station setup** is where the team picks the reading source, connects and calibrates the platform, or runs a sample case. It is a button on the card screen, the volunteer list and the scan error screen, and never shows while a pilgrim is using the station.
4. **One responsive layout** in plain CSS for phones and computers, with no scaling script. Sheets use the browser's `<dialog>`.
5. **Links can't open a result.** The browser's Back button moves between the steps of the current screening. The steps open only while a screening is in progress, and the scan, result and report only once it has a result.
6. **System fonts** replace the web fonts, so the app makes no outside requests.

---

## Consequences

### Positive
- Each step has one obvious next action, on a phone or a computer.
- Connecting the real platform changes the reading source in setup and nothing on the pilgrim's screens.
- `SensorReadings.source` still records where a reading came from.

### Negative
- Nobody can tell from the screen that a result came from a sample case. The person presenting has to say so, and the station must not be used on pilgrims until the real platform is connected and the medical members have signed off the rules.
- In sample-case mode the exam and answers are real input, while the pressure comes from the chosen case. The result mixes the two.

### Neutral but worth noting
- The 3D page moved from `device.html` to `station.html`.

---

## Alternatives considered

- **Keep a small label.** Rejected: it was part of the clutter, and the reading source is already visible in setup.
- **Keep scaling a fixed 1280×800 frame.** Rejected: text became too small on phones and needed a separate layout anyway.

---

## References

- ADR-0001, ADR-0003, ADR-0004
