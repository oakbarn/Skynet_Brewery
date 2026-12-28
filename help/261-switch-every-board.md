# Switch every board to the Skynet firmware

Skynet runs a brewery only when **every** board of the Schema has the **Skynet firmware** (its program). It is all of them or none
: a brewery with some boards on another program is two systems, and one Process can't run both.

Open **☰ Menu > Interfaces** and press **🔁 Switch every board…**.

## After Save and Build all

When the Setup Interview's **🔨 Save and Build all** is done, a **blue** pop-up says **Your new Brewery is built**. Nothing has
changed on your boards and you have not committed to anything yet: the new Brewery is in Simulation Mode, so nothing real is switched
on. Test it there first (run a Brew Day) and work out any fixes or additions. An imported brewery is told that nothing has changed in
the program it came from and its boards still have that program's firmware, so it can keep brewing with it.
**Test in Simulation First** has the focus and closes it. **Change Firmware Now** (**Load Firmware Now** for a new build) sits at the
top left, apart from the others: it is never focused, so only a click or a tap presses it, and it opens this page. There is no pop-up
when no board needs the firmware (only Raspberry Pis, or every board already has it).

**Before any firmware is loaded**, from this page, from that blue pop-up or from **⚡ Load firmware**, one **red** pop-up comes
each time. It starts in large bold words: for an imported brewery, that installing the Skynet Firmware stops the program it came from
working with these boards (for a new build: that it overwrites any firmware already on these boards), names the boards, then lists the warning
below and **Keep the power to your heaters, pumps and valves off while a board is loaded**. **Back Out, Change Nothing** has the
focus (Esc and ✕ do the same) and leaves every board and setting as it was; **Install the Skynet Firmware** needs a real click or
tap.

## The warning

**Any firmware already on a board is overwritten.** A return to the previous firmware must be done entirely by you: Skynet cannot know
the exact firmware that was on the board. A USB cable that carries data is needed to load the Skynet firmware onto each board. If your
brewery came from an import, the warning names the program you used before, says that going back to it needs its old firmware loaded
onto every board again (which may need a USB cable to each board), and says what the backup below can do.

## 1. The check

Every Interface of the Schema is listed with where it stands:

- **○ To switch**: it can get the Skynet firmware now.
- **✔ Done**: it already has it.
- **– Skipped**: a Raspberry Pi has no firmware to replace.
- **⛔ No Skynet firmware**: there is no Skynet firmware for this board yet. Then **nothing is switched**, not even the other boards.

The Skynet firmware is ready for the ESP32 boards, the Arduino Mega 2560, the Adafruit Grand Central M4, the ESP8266 and the Adafruit Feather M0 (Help: Load firmware).
None of the Skynet firmware has been tested on real boards yet: the page says so. Test every output with nothing
connected before you use it.

## 2. Write down each board's settings

A board loses its settings when its firmware is replaced. The page shows each board's Interface, Board, Connection and address.
Press **📄 Save them as a file** to keep them in a text file, and write down each board's WiFi name and password too. Tick
**I have written down every board's settings**: **Next** stays ⛔ until it is ticked.

## 3. The WiFi

Type the **WiFi name** and **WiFi password** once: every board joins it and keeps the address it has now, so Skynet finds it where
it was. Leave them blank for boards on USB, or on Ethernet (an Olimex ESP32-EVB keeps its Ethernet address). A Mega or Grand Central has
no WiFi: on an Ethernet shield it keeps its Ethernet address, otherwise it works over USB.

**Back up each board first** is ticked to start.

## 4. One board at a time

Stop every Process first. For each board: plug it into the Brain's USB with a cable that carries data, pick its **USB Port** and
press **⚡ Switch**.

1. **The backup.** Skynet will attempt to back up the board's old firmware first, but this is not guaranteed. It reads the board's
   whole program memory and checks the copy against the board itself. The copy is kept on the Brain, in its data folder
   (**firmware-backups**), and is never shown or shared: it can hold the board's WiFi password.
2. **If the backup did not work**, you pick: **⚡ Load without a backup**, or **✋ Stop** (nothing is written to the board).
3. **The load.** The Skynet firmware is written, checked and started (about a minute), then the board joins the WiFi.
4. **The Interface follows**: its new address (on port 4100) or its USB Port. Its Devices and Ports stay as they were: Skynet requires no rewiring. The only
   exception is GPIO 3 of an ESP32: if GPIO 3 is used, the ESP32 must connect by WiFi or Ethernet, or that wire moves to a
   different Port to use USB. Before the load, turn off the power to
   whatever is on GPIO 3 of an ESP32: it carries the USB link while the board is loaded, so it can switch by itself.

If a board can't be loaded, the switch stops and says so. Don't brew until every board has the Skynet firmware: open
**🔁 Switch every board…** again and it goes on with the boards still to do.

## Going back

Once a board has the Skynet firmware, the program it ran before can no longer use it. There are three ways back.

**↩ Put the old firmware back…** (Admin only, on the Interfaces page, under the switch) puts back the backups this Brain made. It is there only when your brewery came from an import:

- **All or none.** Every board Skynet switched must have a backup on this Brain. One without = nothing is put back.
- **Version 46 only.** Skynet can't tell which version of the old firmware a backup holds, so you tick that every board ran
  version 46 before it was switched. If one ran another version, use the other way below.
- **One board at a time, over USB.** Stop every Process first. Everything is switched off (heaters first, valves closed), the
  backup is checked, then written and read back. The bootloader is never touched.
- **Afterwards** Skynet turns off that board's Interface, so the old program can use its USB Port. Its Devices and Ports stay as
  they were. Set each board up again in the old program from the settings you wrote down. A Mega with an Ethernet shield may need
  its network settings set again, because a Mega keeps them in a small memory the backup does not hold.
- To use Skynet again, open **🔁 Switch every board…**: the boards are switched again and their Interfaces turned back on.
- Putting the old firmware back has not been tested on a real board yet.

Or put the old firmware back with that program's own firmware tool, then set each board up again from the settings you wrote down.

Or keep the old boards as they are: buy new boards for Skynet, put the Skynet firmware on them, and wire them in place of the old
ones. Going back is then a swap of boards, which is easy on a Mega with a screw shield.

- **Never have both sets of boards wired to the same equipment and powered.** Two systems could fight over one heater or valve.
- A new board needs a free network address of its own, or the old board's address while the old board is off.
- All or none still holds: every board Skynet uses has the Skynet firmware.
