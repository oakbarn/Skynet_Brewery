# Add a Sample Schema

The Schema dropdown (on the Menu Bar, the ☰ Menu > Schema tab and the About tab) has a section at the bottom called **Add a Sample Schema**. It lists the ready-made sample breweries that come with Skynet. For now there are seven:

- **Three vessels, one pump** (also the Schema a new panel starts with)
- **Three vessels, two pumps (Fly Sparge)**: an HLT, a mash tun and a boil kettle on a manifold with two pumps, motorized valves,
  two flow meters and a float in the mash tun. Its Brew Day fly sparges (or batch sparges, by the Recipe).
- **Two vessels, one pump**: one pot is both the HLT and the boil kettle, beside a mash tun, on a manifold with one pump and
  motorized valves. The kettle heats the strike and the sparge water together; after the mash all of the sparge water goes onto
  the grain and all of the wort comes back to the kettle for the boil (batch sparge).
- **Brewzilla 3**: a 65 L Brewzilla all in one with no automation, everything set by hand. Skynet tells you what to set on
  the Brewzilla (power, set point, heaters, pump) and waits for your **Done**. It also has the **Water Tab** of the 3 Vessel
  sample: its two water valves are automated, but you still start them with a button.
- **BrewZilla Gen 4**: the same, for a Gen 4. Skynet tells you what to set in the RAPT App or on its Control Panel.
- **All in One**: any electric all in one, set on its own Control Panel. Change its Label and its settings in its Properties to
  your own unit, and the Brew Day follows them.
- **DigiBoil BIAB**: a DigiBoil used as a BIAB vessel (brew in a bag), with no pump.

The last four run the same Brew Day: only the words change, from each vessel's own settings.

The 3 Vessel sample is kept up to every new Rule, so it is the place to try new things. More samples come, one at a time,
with the next **Update Setup**, once each is brought up to the current Rules (see [The Skynet Sample Schemas](184-skynet-sample-schemas-setup)).
Samples from that Setup are listed here too, after the 3 Vessel sample. (Some may also come back as Schema Templates, see
[New Schema from a Skynet Template](157-schema-templates).)

## Videos: the 3 Vessel sample, step by step

- ▶ **How to use the 3 Vessel sample, step by step** (video coming soon)
- ▶ **How to add another Pump and edit the manifold in the 3 Vessel sample** (video coming soon)

The links are added here as soon as the videos are on YouTube.

Only an Admin sees this section.

The same samples are on the **Schema** Menu tab: press **☰ Menu > Schema** (under **Menu tabs**), then **➕ Add This Schema Template** beside the sample under **Add a Sample Schema**.

## Adding one

1. Open the Schema dropdown.
2. Under **Add a Sample Schema**, pick the sample you want (each one starts with ➕).
3. The panel asks if it is OK to go on. If Processes are running it lists them, because switching Schemas stops them and switches every output off.
4. Press **OK**. A copy of the sample is added as a **new Schema** and loaded.

The new Schema is named after the sample. If you already have a Schema with that name, a number is added (for example "Three vessels, one pump 2"), so you can add the same sample more than once.

## Your own Schemas are never written over

A sample always comes in as a Schema of its own. The Schema you were using is saved just as it was and stays in the Schema list: pick it to go back. You can rename, clone or delete the sample copy like any other Schema.

## Nothing real is switched

- Every Interface (board) in a Sample Schema has **Connection Simulator**, so it talks to a pretend board, never a real one.
- The whole panel also goes to **Simulator mode** (🧪 beside ☰ Menu), the same as a new empty Schema. A pop-up tells you when this happens.

To run a sample on your own boards later: open each Interface (☰ Menu > 🔌 Interfaces), set its real connection (USB or network) and port, then press **🔌 Real** beside ☰ Menu. See [Simulator or Real boards](77-simulator-or-real-boards).

## Also in Settings

Settings > **Start from a sample Schema** shows the same samples as cards. Loading one there also adds it as a new Schema and goes to Simulator mode.
