# Swapping a Mega 2560 and a Grand Central M4

An **Arduino Mega 2560** and an **Adafruit Grand Central M4** have the same shape and the same pin numbers, so one can take the
other's place on an Interface you already have. After **⚡ Load firmware** on one of them, **🔌 Use it for an Interface I already
have…** also lists the Interfaces of the other board. When you pick one, Skynet checks every Device on it and shows a list before
anything changes. Nothing is rewired, and no Port is changed: move what the list names yourself. For what is wired to the board, see
the makers' papers.

## Both ways

- **Analog readings:** both boards report 0 to 1023, but the top is **5 V on a Mega** and **3.3 V on a Grand Central**. The same
  sensor gives different numbers, so calibrate every analog Device again.
- **Analog Port numbers:** each analog Port keeps its A-name (A0, A1 ...), but the number beside it changes. A0 is 54 on a Mega
  and 67 on a Grand Central.
- 1-Wire circuits and the SPI pins (D50 to D52) work the same on both.

## A Mega in place of a Grand Central (few issues)

**⚠ The Mega puts out 5 V. Anything on it that is limited to 3.3 V must not be used with a Mega.**

Skynet lists each Device that must move:
- **D0 and D1** are the Mega's USB line.
- **Flow meters:** a Mega counts pulses only on D2, D3, D18, D19, D20 and D21.
- **PWM:** a Mega has PWM only on D2 to D13 and D44 to D46. A PWM Device on another pin can use **Pseudo PWM** (a slow on and off)
  instead, or move.

Press **OK** after reading the list.

## A Grand Central in place of a Mega (more issues)

**⚠ Make sure that every input is 3.3 V. If any are not, it will toast the board. Pins may differ, and some rewiring may be needed.**

Skynet lists:
- **Every input** (digital inputs, floats, flow meters, analog and temperature probes, scales): each one must be 3.3 V.
- **Every output:** its signal is 3.3 V. Check the maker's papers that it works with a 3.3 V signal.
- **PWM on D10 or D12:** a Grand Central has no PWM there. Use Pseudo PWM, or move it.
- **Flow meters on D20 or D21:** a Grand Central can't count pulses there. Move them.

Tick **Every input on this board is 3.3 V**, then press **OK**. OK waits for the tick.

Then **⚙ Change** opens with the new board, its USB Port or address filled in. Its Devices and Processes stay as they are.
