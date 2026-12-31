# Import my Workspaces and Scripts

After the Setup Interview has built your brewery from your **.brucfg import** (your vessels, Interfaces and manifolds), this brings in the
rest of your old setup: your own Tabs and your Scripts, turned into Skynet Processes. It makes a **new** Schema. The Schema you have is not
changed.

Open it from **☰ Menu > 📥 Import my Workspaces and Scripts** (Admins). Your Workspaces come in as Tabs and your Scripts as Processes.
It is on the Menu only if you imported your brewery with the Importer.

## Page 1: the name

- **New Schema name** starts as your .brucfg file's name (mybrewery.brucfg gives mybrewery). Change it to what you like.
- **Start from** is the Schema the new one is a copy of: its vessels, Interfaces, manifolds, pipes and Processes. It starts on the one
  loaded now, the one the Setup Interview built.

## Page 2: Tabs and Scripts

A tick for each of your Tabs and each Script. Untick one to leave it out.

## Page 3: Globals

Each Global starts on what its use suggests. Pick what it **Becomes**:

- **gGlobal**: a value only Processes use.
- **Both**: a gGlobal shown on its Tab, where it was.
- **Widget**: shown on its Tab, where it was, for you to see or type.
- **Leave out**: not brought in.

The **gGlobal name** starts with its Kind (gV_ gS_ gT_ gD_ gB_); change the rest if you like.

Click **✔ Make the Schema**.

## What you get

- Each of your Tabs is a new Tab. A name already used gets a number (Brew Day 2).
- A Device on the same Interface and Port as one in the Schema you started from **is** that Device: a Clone of it stands where yours
  was. Everything else comes in as the Importer made it.
- Each Script is a **Process**, made by fixed rules. A line Skynet can't read yet, or one that names an item the new Schema does not have,
  is kept as a comment marked **⚠** with the reason. An **if** on such a line becomes **if false**, so what it guarded does not run. Open
  the Process and search for ⚠ to fix them.
- **Flow meters:** a line that started the count again (enabled = true) becomes **.total = 0**. A number compared with the total was
  pulses, so it becomes the same amount in the meter's units (qt, gal or L); the old number is in a comment above. Any other use of the
  total gets a ⚠ line above it: check the numbers it is used with.
- **Buttons:** their lines work as they are. A tap turns the Button ON; your Process turns it OFF.
- **Inspectors:** Skynet has none. An Inspector showed a variable of its Script, so it becomes the Widget for that kind of variable,
  where the Inspector was:
  - a **value** becomes a **Value Widget**, a **string** a **Text Widget**, a **time** a **Time Widget**, a **datetime** a
    **DateTime Widget**, and an **onoff** an **LED Widget**.
  - one whose Script only copies a Device into it becomes a **Clone** of that Device.
  - one that only showed its Label over a background picture becomes a **Picture Widget** with that picture.

  The Process made from its Script sets the Widget each time it sets the variable.
- **Graphs:** your first setup put every Graph on the one **Graphs** Tab. In the new Schema each one moves back to its own Tab,
  where your old setup had it, and its name ends in that Tab's ID. A Graphs Tab left empty is not kept. The Schema you have
  keeps its Graphs Tab.
- **Auto Start is never turned on.** The Scripts that had it are listed: add them to Auto Start once they are checked.

Page 4 lists it all, each Inspector too, with **Load it now**. Check each Process, then test it with **Testing** on before a real brew.

## Voice Commands

With Use Voice Commands on, the button reads **Load it now and set the Voice Commands**. It loads the new Schema and opens
**☰ Menu > Voice Commands**: every Device and Widget with the words you say to Alexa, Google Home or Siri. **▶** says them out loud,
**Hard to say?** and **Easier to say** offer plainer words, a red row is used twice or can't be used, and **Save** keeps them. You can
open the same table from the Menu any time.

## Clear what the import holds for later

Never going back to your old program? **☰ Menu > 🗑 Clear the import items held for later** (Admins) deletes what your import file still holds
for this page: the Workspaces not made into Tabs, the Scripts, Globals and Inspectors, and the items kept to bring in later.

- A red warning comes first. It lists how many of each, and says it **can't be undone**. **Go back** changes nothing; **Yes, delete them**
  clears them.
- **These stay:** your Devices, Tabs and Processes, your old program's own files, and the firmware backups that
  **↩ Put the old firmware back** uses. The Setup Interview can still read your Interfaces and Ports from the import file.
- Afterwards both Menu items are gone. A new export from the Importer brings the items back.
