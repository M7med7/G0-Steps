# FootGuard Hajj · خطاك

FootGuard is a preventive foot-screening station for Hajj and Umrah pilgrims, designed by team STEPS (خطاك).

Pilgrims walk long distances on hot ground, and small foot problems turn into injuries that stop them from completing their rituals. The risk is highest for pilgrims who are elderly, have diabetes, or have been injured before. FootGuard finds that risk early: a short check at the station, clear advice for the pilgrim, and a referral to the medical team when one is needed.

FootGuard is a screening tool. It reports a level of concern and the next step. It does not diagnose or treat.

## How a screening works

1. **Card.** The volunteer scans the pilgrim's card.
2. **Exam.** The volunteer looks at both feet, checks sensation and circulation, and checks for urgent signs.
3. **Questions.** The pilgrim answers ten short questions on the screen, in one of 11 languages.
4. **Scan.** The pilgrim stands on the platform while eight pressure sensors, four under each foot, read how the load is shared.
5. **Result.** The pilgrim sees one clear result with simple advice and a QR code to keep.

An urgent sign stops the screening at any point and sends the pilgrim straight to medical care.

## Results

| Result | What happens next |
| --- | --- |
| Low concern | General foot-care advice |
| Moderate concern | Reduce friction and load, protect the skin, reassess if it continues |
| High concern | Priority review by a clinician |
| Urgent | Medical care now, with no scan |
| Incomplete assessment | Finish the missing checks before deciding |

Each screening can be read three ways: the **pilgrim's view**, a **clinical report** with the reasons behind the result, and the **volunteer's list** of the day's screenings.

## The station

The station is a platform of eight layers: a transparent top, a camera layer, insulation, the circuit board, an inner frame, supports, the pressure sensors and an outer shell. The website includes an interactive 3D view of every layer.

- **Pressure:** eight FSR402 sensors read by an ESP32 board over USB. Each sensor covers one region of the foot and reports relative load.
- **Thermal and camera:** planned for a later stage, using an MLX90640 thermal array and an ESP32 camera board.

The hardware is being built alongside this software. Until the platform is connected, the app runs on prepared sample cases, chosen in **Station setup**.

## Privacy

The card details stay on the screen for one screening. They are not saved, sent anywhere or placed in the QR code, which holds only the result, the referral and the marked areas of the foot.

## How the project is organised

The app follows Model–View–Controller:

| Folder | What it holds |
| --- | --- |
| `src/models` | Screening data, questions, risk rules and the sensor sources |
| `src/views` | What each screen, sheet and component looks like |
| `src/controllers` | Input, scan timing, the platform connection and navigation |
| `src/i18n` | All text, in Arabic, English and the pilgrim languages |
| `src/styles` | Design tokens and layout |
| `firmware` | The program on the ESP32 board |
| `tools/blender` | The script that builds the 3D station model |
| `docs` | Decisions, standards and the project plan |

## Further reading

- [Project plan](docs/product/implementation-plan.md)
- [Decisions](docs/decisions)
- [Engineering standards](docs/STANDARDS.md)
- [Platform wiring and calibration](firmware/footguard-esp32/README.md)
