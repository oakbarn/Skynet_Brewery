# Wiring Examples (Skynet drawings)

Illustrated wiring examples for an Arduino Mega 2560 with a screw terminal shield.
Every word is real SVG text (Rule 7.25). Each drawing has an SVG (the source) and a PNG.
They follow the Mega firmware (a Port On = the pin goes LOW) and the Ports used in the
step-by-step wiring Help pages. A general method only, not a wiring plan.

| Drawing | What it shows |
|---|---|
| [1-Wire DS18B20](Skynet_Wiring_OneWire_DS18B20.png) | Two DS18B20 probes on D40, one 4.7k ohm pull-up from 5V to D40, no parasite mode |
| [Relay Module](Skynet_Wiring_Relay_Module.png) | 5 V relay module on D22 switching a low-voltage DC load |
| [SSR](Skynet_Wiring_SSR.png) | DA type SSR: Mega 5V to input 3 (+), input 4 (-) to D23; AC side for a Licensed Electrician |
| [H-Bridge with an Enable Relay](Skynet_Wiring_HBridge_Enable_Relay.png) | 2-wire valve: D24/D25 to IN1/IN2, D22 relay sends 5 V to ENABLE, 10k pull-down |

These are not in the Image Library.
