import { describe, expect, it } from 'vitest';
import firmware from '../../../firmware/footguard-esp32/footguard-esp32.ino?raw';
import firmwareReadme from '../../../firmware/footguard-esp32/README.md?raw';
import { ADC_MAX, formatFrame, SENSOR_ORDER } from '../pressureProtocol';
import type { Foot, Zone } from '../types';
import { FRAME_INTERVAL_MS } from './FakeDevice';
import { BAUD_RATE } from './WebSerialDevice';

/*
 * The firmware and the app are built separately, so nothing else stops them drifting apart.
 * These checks read the sketch and its README as text and compare them with the app's constants.
 */

const FOOT_NAMES: Readonly<Record<Foot, string>> = { L: 'left', R: 'right' };
const ZONE_NAMES: Readonly<Record<Zone, string>> = {
  hallux: 'big toe',
  medialForefoot: 'inner forefoot',
  lateralForefoot: 'outer forefoot',
  heel: 'heel',
};

/** Reads a `static const <type> NAME = <number>;` constant from the sketch. */
function firmwareNumber(name: string): number {
  const match = new RegExp(`static const \\w+ ${name} = (\\d+);`).exec(firmware);
  if (!match?.[1]) throw new Error(`${name} not found in the firmware`);
  return Number(match[1]);
}

/** Reads SENSOR_PINS from the #if / #elif branch for one chip. */
function firmwarePins(chip: 'ESP32S3' | 'ESP32'): number[] {
  const match = new RegExp(`if CONFIG_IDF_TARGET_${chip}\\b[\\s\\S]*?SENSOR_PINS\\[SENSOR_COUNT\\] = \\{([^}]*)\\}`).exec(firmware);
  if (!match?.[1]) throw new Error(`SENSOR_PINS for ${chip} not found in the firmware`);
  return match[1].split(',').map((pin) => Number(pin.trim()));
}

interface WiringRow {
  readonly name: string;
  readonly classicPin: number;
  readonly s3Pin: number;
}

/** Reads the README's wiring table: | # | Sensor | Foot | Classic ESP32 pin | ESP32-S3 pin |. */
function readmeWiring(): WiringRow[] {
  const row = /^\| \d \| ([^|]+?) \| (Left|Right) \| GPIO(\d+)[^|]*\| GPIO(\d+) \|$/gm;
  return [...firmwareReadme.matchAll(row)].map(([, zone = '', foot = '', classicPin, s3Pin]) => ({
    name: `${foot.toLowerCase()} ${zone.toLowerCase()}`,
    classicPin: Number(classicPin),
    s3Pin: Number(s3Pin),
  }));
}

const expectedNames = SENSOR_ORDER.map(([foot, zone]) => `${FOOT_NAMES[foot]} ${ZONE_NAMES[zone]}`);

describe('firmware ↔ app contract', () => {
  it('uses the same baud rate as WebSerialDevice', () => {
    expect(firmwareNumber('BAUD_RATE')).toBe(BAUD_RATE);
  });

  it('sends frames at the rate the fake device copies', () => {
    expect(firmwareNumber('FRAME_INTERVAL_MS')).toBe(FRAME_INTERVAL_MS);
  });

  it('reads one 12-bit sensor per zone', () => {
    expect(firmwareNumber('SENSOR_COUNT')).toBe(SENSOR_ORDER.length);
    expect(firmware).toContain('analogReadResolution(12);');
    expect(ADC_MAX).toBe(2 ** 12 - 1);
  });

  it('prints frames in the format the parser reads', () => {
    expect(firmware).toContain('Serial.print("{\\"raw\\":[");');
    expect(firmware).toContain('Serial.print("]}\\n");');
    expect(formatFrame([1, 2, 3, 4, 5, 6, 7, 8])).toBe('{"raw":[1,2,3,4,5,6,7,8]}');
  });

  it('documents the sensors in SENSOR_ORDER in the sketch header', () => {
    expect(firmware.replace(/\s*\n\s*\*\s*/g, ' ')).toContain(expectedNames.join(', '));
  });

  it('has a README wiring table that matches SENSOR_ORDER and both chips’ pins', () => {
    const rows = readmeWiring();
    expect(rows.map((r) => r.name)).toEqual(expectedNames);
    expect(rows.map((r) => r.s3Pin)).toEqual(firmwarePins('ESP32S3'));
    expect(rows.map((r) => r.classicPin)).toEqual(firmwarePins('ESP32'));
  });

  it.each(['ESP32S3', 'ESP32'] as const)('wires each %s sensor to its own pin', (chip) => {
    const pins = firmwarePins(chip);
    expect(pins).toHaveLength(SENSOR_ORDER.length);
    expect(new Set(pins).size).toBe(pins.length);
  });
});
