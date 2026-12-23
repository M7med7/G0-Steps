# FootGuard pressure platform firmware

Firmware that reads the 8 FSR402 sensors and streams them to the screening app over a USB cable. It builds for the classic ESP32 (the Freenove ESP32 WROOM / WROVER boards) and for the ESP32-S3, and picks the sensor pins for whichever chip it is compiled for.

> **Status:** compiles with no warnings (all warnings on) with the Arduino-ESP32 core 3.3.12 as ESP32 Dev Module, ESP32 Wrover Module and ESP32S3 Dev Module (checked 2026-11-12). It has **not run on a board yet**: the hardware isn't wired. Treat the first upload as the first test. `src/models/sensors/firmwareContract.test.ts` checks that this sketch, this README's wiring table and the app agree on baud rate, frame rate, sensor order and pins.

## What it does

- Reads 8 sensors 20 times a second, averages 4 samples per reading, and smooths between frames.
- Prints one line per frame: `{"raw":[a0,a1,a2,a3,a4,a5,a6,a7]}`. Each value is a 12-bit ADC reading (0–4095).
- On boot it prints `{"hello":"footguard","fw":"0.1.0","sensors":8}`, which the app ignores.
- It does **not** calibrate. The app does that (see below), so calibration can be redone without reflashing.

## Wiring

Each FSR402 is wired as a voltage divider. The more weight on the sensor, the higher the voltage:

```
3V3 ──── FSR402 ────┬──── ADC pin
                    │
                  10 kΩ
                    │
GND ────────────────┘
```

| # | Sensor | Foot | Classic ESP32 pin (Freenove WROOM) | ESP32-S3 pin |
|---|--------|------|------------------------------------|--------------|
| 1 | Big toe | Left | GPIO36 (VP) | GPIO1 |
| 2 | Inner forefoot | Left | GPIO39 (VN) | GPIO2 |
| 3 | Outer forefoot | Left | GPIO34 | GPIO4 |
| 4 | Heel | Left | GPIO25 | GPIO5 |
| 5 | Big toe | Right | GPIO35 | GPIO6 |
| 6 | Inner forefoot | Right | GPIO32 | GPIO7 |
| 7 | Outer forefoot | Right | GPIO33 | GPIO8 |
| 8 | Heel | Right | GPIO26 | GPIO9 |

**Classic ESP32 (the Freenove ESP32 WROOM board):**
- The board has only six ADC1 pins (GPIO32–39), so the two heels are on ADC2 (GPIO25, GPIO26). ADC2 stops working once Wi-Fi is on, so this firmware must stay USB-only. If Wi-Fi is ever added, the heels need an external ADC (for example an ADS1115) or an analog multiplexer.
- GPIO34–39 are input-only and have no internal pull resistors. That is fine here because every sensor has its own 10 kΩ to GND.
- Don't move a sensor to GPIO1/3 (USB serial), GPIO6–11 (wired to the module's flash; they aren't on the headers) or the strapping pins GPIO0/2/12/15.
- The ADC reads about 0.15–3.1 V, not 0–3.3 V, and flattens near both ends. The app's zero step absorbs the low end.
- **Don't wire the sensors to the Freenove camera board.** Its camera uses GPIO34, 35, 36 and 39, which leaves only two ADC1 pins.

**ESP32-S3:**
- Only ADC1 pins are used. ADC2 stops working once Wi-Fi is on, and we may add Wi-Fi later.
- GPIO3 is skipped because it's a strapping pin.

**Both:**
- "Left" and "right" are the pilgrim's feet. The order must stay the same as `SENSOR_ORDER` in `src/models/pressureProtocol.ts`.
- **Resistor value:** 10 kΩ is a starting point. The FSR 402 datasheet gives a force sensitivity range of 0.1–10 N (about 10 g to 1 kg) on a 12.7 mm active area; its resistance curve keeps falling up to about 10 kg, but with little change per kg. A standing adult puts far more than that on the platform. If several sensors read close to 4095 while someone stands, they are saturated: try 4.7 kΩ or 3.3 kΩ, or make the supports layer carry most of the weight so each sensor sees only a fraction of it. The datasheet also lists ±6 % part-to-part variation, +10 % hysteresis and drift under a constant load, which is why the app calibrates each sensor separately and reports relative load only. The mechatronics member should decide this; it changes how useful the readings are.

## Upload (Arduino IDE 2)

1. **Boards Manager:** install **esp32 by Espressif Systems** (version 3.x). On an Apple Silicon Mac, install Rosetta first (`softwareupdate --install-rosetta`): the Arduino tools still run an Intel-only `ctags` on every compile, and without Rosetta every build fails with `bad CPU type in executable`.
2. **Board:** select the board that matches the chip printed on the module's metal shield: **ESP32 Dev Module** for an ESP32-WROOM-32 (the Freenove ESP32 WROOM board; use **ESP32 Wrover Module** for a WROVER), or **ESP32S3 Dev Module** for an ESP32-S3. The sketch refuses to compile for any other chip.
3. **Cable:** the Freenove boards have one USB-C port, behind a CH340 USB-to-serial chip; install the CH340 driver if no port shows up. On an S3 board with two ports, plug into the **UART / COM** one. If you use the native **USB** port instead, set **Tools → USB CDC On Boot → Enabled**.
4. **Port:** pick the board's port, open `footguard-esp32.ino`, then click **Upload**.
5. **Check:** open **Serial Monitor** at **115200** baud. You should see the hello line, then about 20 `{"raw":[…]}` lines per second. Press each sensor and watch its value rise.

Close the Serial Monitor before connecting the app. Only one program can hold the port at a time.

## Connect the app

1. Open the app in **Chrome or Edge on a computer**. Safari, Firefox and phones don't support Web Serial.
2. On the card screen, open **Station setup** (the sliders button in the top bar). Set **Reading source** to **USB platform**, click **Connect**, then pick the board's port.
3. **Calibrate.** Calibration is saved in this browser and survives a reload.
   - **1. Empty platform:** with nobody on the platform, click it and wait 2 s.
   - **2. Reference weight:** click it, then press each of the 8 sensors in turn with the same weight (for example a 2 kg weight) within 12 s. Each sensor's peak becomes its "full load".
   - Any sensor that didn't rise enough is listed under **Sensors that did not respond**. Check its wiring and repeat the reference step.
4. **Scan:** run a screening. The scan records for 4 s while the pilgrim stands still, then averages the readings.

## Troubleshooting

| What you see | Likely cause |
|--------------|--------------|
| **Connect** is disabled; it says it needs Chrome or Edge | The browser has no Web Serial |
| No port in the picker | Wrong USB port on the board, a charge-only cable, or a missing USB driver |
| Compiling fails with `bad CPU type in executable` | Apple Silicon Mac without Rosetta; see Upload step 1 |
| "The platform stopped sending readings" | Serial Monitor still open, wrong baud rate, or the board reset. If it happens right after **Connect**, press the board's **RST** (EN) button once; if still nothing, unplug the cable, plug it back in and connect again |
| "No feet detected" | The total load is below the threshold. Run the zero step again with the platform empty, then check the wiring |
| One zone always reads 0 % or 100 % | That sensor's wire or resistor, or it's on the wrong pin |
