# Scale under a vessel: parts for 10 to 50 gallon vessels

> **Your build, your responsibility.** It is up to each brewer to build the stand, the scale and the equipment in a safe manner.
> Skynet offers no advice on the actual method of construction, and does not sell or endorse any scale, load cell or stand. The parts
> and warnings below are general information only (OakBarn Brewery, 2026-12-24).

A Scale under a vessel lets Skynet read the vessel's volume by itself, so no volume is typed for it (Skynet Rules 6.50 and 16.15).
Skynet's Scale Device is one **HX711** load cell board on two Ports (DT and SCK). Help 228 explains how to add it, Tare it and
calibrate it.

## How big the load cells must be

The full weight is the vessel at its maximum capacity, plus the vessel itself, plus what rests on it. **Hot side vessels (HLT, Mash
Tun, Boil Kettle) are worked out with water**, 8.34 lb per gallon. **A fermentor is worked out with wort**, about 8.8 lb per gallon
at 1.050 (9.2 at 1.100): it is the only vessel that may be full of wort (OakBarn Brewery, 2026-12-24).

| Vessel (max capacity) | Water when full | Vessel + lid, element, fittings (a guess: weigh yours) | Full weight | Load cells (4 under the vessel) |
|---|---|---|---|---|
| 10 gal | 83 lb | about 30 lb | about 115 lb (52 kg) | 4 x 50 kg |
| 20 gal | 167 lb | about 40 lb | about 210 lb (95 kg) | 4 x 100 kg |
| 30 gal | 250 lb | about 55 lb | about 305 lb (138 kg) | 4 x 100 kg |
| 40 gal | 334 lb | about 70 lb | about 405 lb (184 kg) | 4 x 200 kg |
| 50 gal | 417 lb | about 85 lb | about 500 lb (228 kg) | 4 x 200 kg |

**Fermentors** (wort at 1.050, a conical is heavier than a kettle):

| Fermentor (max capacity) | Wort when full | Fermentor (a guess: weigh yours) | Full weight | Load cells |
|---|---|---|---|---|
| 10 gal | 88 lb | about 25 lb | about 115 lb (52 kg) | 4 x 50 kg |
| 20 gal | 176 lb | about 60 lb | about 235 lb (107 kg) | 4 x 100 kg |
| 30 gal | 264 lb | about 75 lb | about 340 lb (154 kg) | 4 x 100 kg |
| 40 gal | 352 lb | about 90 lb | about 440 lb (200 kg) | 4 x 200 kg |
| 50 gal | 440 lb | about 100 lb | about 540 lb (245 kg) | 4 x 200 kg |

- **Pick cells that add up to at least twice the full weight.** A vessel never sits evenly on 4 feet, a hose pulls on one side, and
  a dropped bag of grain or a person leaning on it must not bend a cell for good.
- **Do not go much bigger than needed.** A bigger cell reads less finely. With 4 x 200 kg cells the HX711 still shows changes of
  well under 0.1 gal, so the sizes above are fine.
- **If the scale goes under a stand** (a burner stand, a frame for the whole brewery), add the stand's weight to the full weight.

## Parts for one scale

| Part | 10 gal | 20 and 30 gal | 40 and 50 gal |
|---|---|---|---|
| Load cells | 4 x 50 kg half bridge (3 wires each, the "bathroom scale" kind) | 4 x 100 kg full bridge (4 or 6 wires): S type, shear beam or platform cells | 4 x 200 kg full bridge |
| Joining the 4 cells | a load cell combinator board (made for 4 half bridge cells) | a 4 channel load cell summing (junction) box | a 4 channel summing box |
| Mounts | 4 printed or bought mounts that hold each cell so the load presses straight down | a mount kit for the cell type, top and bottom plates | the same, steel |
| HX711 board | 1 (any HX711 breakout, set to 10 readings a second) | 1 | 1 |
| Cable | shielded 4 core cable from the box to the HX711, kept short | the same | the same |
| Interface board | a board running Skynet firmware (below), 2 free Ports: DT and SCK | the same | the same |

**Which board:** an Arduino Mega, Adafruit Grand Central M4, ESP8266 or Adafruit Feather M0 WiFi with the Skynet firmware can run up
to 4 Scales each. The **ESP32's Skynet firmware does not have the Scale yet** (it answers "not in the ESP32 firmware yet"). On any
board, the SCK Port must be a pin that can be an output. A small WiFi board on each vessel keeps the load cell wires short.

## Things that make a scale read wrong

- **Where the bottom plate goes:** the bottom plate may be attached to the brewer's own stand, with the load cells between it and
  the top plate (OakBarn Brewery, 2026-12-24).
- **Heat.** Load cells are made for about room temperature (about -10 to 40 °C, 14 to 104 °F; check the cell's sheet). Under a gas
  burner or a hot kettle, keep the cells away from the heat: put them under the stand's feet, not under the kettle bottom, and add a
  heat shield if a flame is near. An idea brewers use (OakBarn Brewery, 2026-12-24: "a Plate on a plate with an airgap and then the load
  cells"): the vessel or stand sits on a top plate, then an air gap, then a second plate on the load cells. Keep the spacers between
  the plates few and small, so little heat walks down to the cells: **ceramic or stainless steel spacers near a gas burner**
  (stainless passes heat slowly). PTFE (Teflon) washers only under an electric vessel or a fermentor: above about 250 °C PTFE gives
  off toxic fumes, and a plate near a flame can get that hot. A gap open at the sides lets the hot air out.
- **Safety: the scale must not tip or slide.** The stand on the scale has to hold a full, boiling vessel without tipping (wide
  feet, low), and the plates need stops (a lip or pins) so nothing can slide off the load cells. A full 50 gal kettle of boiling wort
  is about 500 lb.
- **Things resting on the vessel.** Hoses, element cords, a chiller and the lid all weigh something and pull on it. Tare the scale
  with them in place, the way they are on a brew day, and keep hoses slack.
- **Grain in the Mash Tun.** A scale under the Mash Tun weighs grain and water together, so it cannot give the liquid volume during
  the mash. It can give the strike water before the grain goes in.
- **Hot wort is lighter per gallon than cold.** Skynet works this out from the vessel's probe temperature and the gravity.
- **Calibrate with a known weight of water.** Empty vessel: Tare. Then run in a measured amount of cold water (for example 5 gal =
  41.7 lb, or 20 L = 20 kg) and use it as the known weight in the Scale pop-up.
