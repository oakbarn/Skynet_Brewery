# Probe Calibration

A temperature probe can read a little high or a little low. **☰ Menu > Probe Calibration** checks a probe against a temperature
Skynet knows, and saves a correction on the probe. Every reading after that is corrected: on the Tabs, in your Processes, for the
heaters and in the database.

## The ways to calibrate

| Way | The truth it uses | Good for |
|---|---|---|
| **🧊 Ice bath** | 32 °F (0 °C) | Fermentors, cold side, a quick check |
| **♨ Boiling water** | The boil point Skynet works out now | The hot side: strike water, the boil |
| **🧊 + ♨ Both (best)** | Both of the above | Every probe: it also fixes a probe that is right at one end and off at the other |
| **🌡 Certified thermometer** | What you read on the thermometer | The temperature you brew at most, such as the mash |

**Ice bath:** fill a glass to the top with crushed ice, add cold water just to the top of the ice and stir. Put the probe in the
middle, not touching the glass.

**Boiling water:** a pot of water at a full rolling boil. The probe in the water, not touching the pot or a heating element.
Careful: boiling water and steam burn.

**Certified thermometer:** the probe and the thermometer side by side in the same water, stirred. Water near mash heat (about
150 °F, 65 °C) is best.

## Why boiling water is not 212 °F

Water boils cooler higher up and when the air pressure is low. Skynet works out the boil point from the air pressure at your
nearest airport, taken up to your brewery's own **Elevation** ([Boil temperature](238-boil-temperature)). The airport's number is its
pressure brought down to sea level, so Skynet takes it back up to your Elevation once.

- Type your brewery's **own Elevation** in **☰ Menu > Default settings > Boil temperature**. Until you do, Skynet uses the
  airport's, and the pop-up tells you so. Each 100 ft (30 m) is about 0.2 °F (0.1 °C) of boil point.
- With no airport report, Skynet uses standard air at your Elevation. That can be off by about 1 °F. Use an ice bath or a certified
  thermometer then.

## Calibrate a probe

1. **☰ Menu > Probe Calibration** lists each Temperature Probe: what it reads now, its correction and when it was calibrated.
2. Press **🌡 Calibrate** beside the probe (Admins). The Process **Probe_Calibrate** starts and asks which way.
3. Put the probe in and press **Done: it is in**. Skynet waits until the reading holds steady for a minute, then takes it. If it
   does not hold steady, you can wait longer, use the reading or stop.
4. For a certified thermometer, type what the thermometer reads.
5. The last pop-up shows the **old and the new correction**, and what the probe shows with each. Press **💾 Save** or **Keep old**.

While it runs, whatever heats or cools by that probe stays Off. A calibration does not start while a heater or cooler that uses the
probe is On, or while another Process that uses it is running.

## A probe far off

If the probe is more than 4 °F (2.2 °C) off before any correction, or off by more than 10 % between its two points, a red pop-up says
it is probably faulty, in the wrong place, wired wrong or set to the wrong Probe Type. A correction would hide that. **Don't save**
leaves the probe as it was; **Save anyway** saves it.

## Put back

Save keeps the correction the probe had before. **↩ Put back** beside the probe brings it back. Press it again to put the new one
back.

## In a Process

`calibrate_probe` asks for the probe and the way. `calibrate_probe Mash_Probe, "both"` asks neither. The ways are `"ice"`, `"boil"`,
`"both"` and `"thermometer"`.

```
calibrate_probe Mash_Probe, "both"
```

The correction is the probe's **Two-point calibration** ([Precise heating](156-precise-heating)): what it read and the truth, at a low
point and a high point. One new point keeps the other one the probe already had.
