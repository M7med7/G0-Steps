/*
 * FootGuard pressure platform firmware for the ESP32.
 * Builds for the classic ESP32 (Freenove ESP32 WROOM / WROVER boards) and for the ESP32-S3;
 * the sensor pins are picked for whichever chip the sketch is compiled for.
 *
 * Reads the 8 FSR402 sensors and prints one JSON line per frame over USB serial:
 *   {"raw":[a0,a1,a2,a3,a4,a5,a6,a7]}
 * Each value is a 12-bit ADC reading (0–4095), in this order:
 *   left big toe, left inner forefoot, left outer forefoot, left heel,
 *   right big toe, right inner forefoot, right outer forefoot, right heel
 * That order must match SENSOR_ORDER in src/models/pressureProtocol.ts.
 *
 * The board only measures and smooths. Calibration (empty platform, reference press) happens in the app,
 * so it can be redone without reflashing.
 *
 * Wiring for each sensor (see README.md): 3V3 -> FSR402 -> ADC pin, and ADC pin -> 10 kOhm -> GND.
 */
#include <Arduino.h>

static const char *FIRMWARE_VERSION = "0.1.0";

// Must match BAUD_RATE in src/models/sensors/WebSerialDevice.ts.
static const uint32_t BAUD_RATE = 115200;
// 20 frames per second; the app's fake device sends at the same rate.
static const uint32_t FRAME_INTERVAL_MS = 50;

static const uint8_t SENSOR_COUNT = 8;
#if CONFIG_IDF_TARGET_ESP32S3
// ADC1 pins only (GPIO1-10 on the S3): ADC2 stops working when Wi-Fi is on, which we may add later.
// GPIO3 is skipped because it is a strapping pin.
static const uint8_t SENSOR_PINS[SENSOR_COUNT] = {1, 2, 4, 5, 6, 7, 8, 9};
#elif CONFIG_IDF_TARGET_ESP32
// The classic ESP32 has only six ADC1 pins on the headers (GPIO32-39), so the two heels use ADC2 (GPIO25, GPIO26).
// ADC2 stops working when Wi-Fi is on: this sketch must stay USB-only, or the heels need an external ADC.
// GPIO34-39 are input-only with no internal pull resistors, which is fine: each has its own 10 kOhm to GND.
// Never use GPIO1/3 (USB serial), GPIO6-11 (the module's flash) or the strapping pins GPIO0/2/12/15 here.
static const uint8_t SENSOR_PINS[SENSOR_COUNT] = {36, 39, 34, 25, 35, 32, 33, 26};
#else
#error "Unsupported chip: add its ADC pins to SENSOR_PINS"
#endif

// Readings averaged per sensor per frame, to cut ADC noise.
static const uint8_t SAMPLES_PER_READ = 4;
// Exponential smoothing between frames: 1.0 is no smoothing, lower is steadier but slower.
static const float SMOOTHING = 0.3f;

static float smoothed[SENSOR_COUNT];
static uint32_t lastFrameAt = 0;

static uint16_t readSensor(uint8_t pin) {
  uint32_t sum = 0;
  for (uint8_t i = 0; i < SAMPLES_PER_READ; i++) {
    sum += analogRead(pin);
  }
  return sum / SAMPLES_PER_READ;
}

void setup() {
  Serial.begin(BAUD_RATE);
  // 12-bit readings at 11 dB attenuation, the widest input range. Set explicitly rather than relying on the default.
  // On the classic ESP32 that range is about 0.15-3.1 V, not 0-3.3 V: readings flatten near both ends.
  // The app's zero and reference calibration absorbs the offset; a sensor pinned near 4095 is saturated.
  analogReadResolution(12);
  analogSetAttenuation(ADC_11db);
  for (uint8_t i = 0; i < SENSOR_COUNT; i++) {
    smoothed[i] = readSensor(SENSOR_PINS[i]);
  }
  // The app ignores this line; it helps when checking the board in a serial monitor.
  Serial.printf("{\"hello\":\"footguard\",\"fw\":\"%s\",\"sensors\":%u}\n", FIRMWARE_VERSION, SENSOR_COUNT);
}

void loop() {
  const uint32_t now = millis();
  if (now - lastFrameAt < FRAME_INTERVAL_MS) {
    return;
  }
  lastFrameAt = now;

  Serial.print("{\"raw\":[");
  for (uint8_t i = 0; i < SENSOR_COUNT; i++) {
    smoothed[i] += SMOOTHING * (readSensor(SENSOR_PINS[i]) - smoothed[i]);
    Serial.print(static_cast<uint16_t>(lroundf(smoothed[i])));
    if (i < SENSOR_COUNT - 1) {
      Serial.print(',');
    }
  }
  Serial.print("]}\n");
}
