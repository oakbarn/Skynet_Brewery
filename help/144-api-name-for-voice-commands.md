# API_Name: the name a Voice Command says

Every Device and Widget that has a value has an API_Name box, called **Voice Command**, on the third line of its Properties, right
under **Label Visible**. On a new item it fills in as you type the Label: Skynet's easier suggestion when it has one, else the Label's
own words. Once the item is saved, its Voice Command stays as it is, even when the Label changes later, so Home Assistant, Node-RED and
the API keep working; to change it, type in the Voice Command box. If the Voice Command a new item gets is already used, Skynet gives it
the next free number at the end (Red Pump 2) with a purple ring around the box. All of this shows only while **Use Voice Commands** is ticked (☰ Menu > Settings > MQTT and voice, or the Setup Interview); not ticked, Skynet keeps each Voice Command for you behind the scenes (see [MQTT and voice](15-mqtt-and-voice)). With **Use Voice Commands** ticked, a new Device or Widget also starts with its **.API** at **Read & Control** (a board reading at Read Only), so a Voice Command works at once. It is a String (text), and it is the name a **Voice Command** uses.

## Unique

**An API_Name must be Unique.** Two items in the same Schema can't have the same API_Name. Capitals and extra spaces don't
count, so `Mash Temp`, `mash temp` and `Mash  Temp` are the same API_Name. Saving one that is already used says which item
has it, and nothing is saved until it is changed. This counts every Device and every Widget on every Tab, those on the Build Tab not
saved yet, a Hose Bib too, and Skynet's own Voice Commands. One you type that is already used turns the box red; leaving the box or
**Save** opens one large pop-up, "The Voice Command must be Unique", that says which item has it and on which Tab, and puts the cursor
back in the box. **Close** always works.

**Every Voice Command is Unique too**. An item with no API_Name is called by its Label. When two items have
the same Label (or a Label is another item's API_Name), a voice assistant could not tell them apart, so each of them is called by
its own Name instead, which is always Unique. To give it a name you can say, fill in its API_Name.

Name it the way you will say it. For example, a pump with the API_Name **Red Pump** is switched by saying
**"Turn on Red Pump"**. Others: `Hot Liquor`, `Mash Temp`. Spaces are fine. These characters are not allowed:
`< > : " / \ | ? *`. At most 60 characters.

## Blank

The API_Name can be left blank. Then the Properties show a warning under it:

> ⚠ API_Name is blank: a Voice Command can't be used for this item.

The item still works on its Tab, in Processes, in the database and in the web API by its Name. Only a Voice Command can't
reach it.

## Where it is used

- **Home Assistant (Alexa, Google Home, Siri)**: the API_Name is the name the item gets there and on your speakers. With
  no API_Name its Label is used, unless another item has the same Label (then its Name). The item must still have its **.API** on (Read Only to read it, Read & Control to
  change it): the API_Name does not open anything by itself.
- **The web API** (`/api/items`): an item can be asked for by its Name or by its API_Name, for example
  `/api/items/Red%20Pump` or `/api/items/Red_Pump` (an `_` in the address stands for a space). The list shows each item's
  `apiName`.
- **Voice Commands** in Skynet itself are a later step; they will use the API_Name.

The API_Name is not the item's Name: the Name is still what Processes use, and changing the API_Name
never changes a Process.

A reserved Voice Command name (Done, Override, Stop all processes ...) can't be an API_Name: saving one is refused. See
[Reserved Voice Commands](251-reserved-voice-commands).

See also [Database and .API](98-database-and-api).

## ☰ Menu > Voice Commands

While **Use Voice Commands** is on, ☰ Menu has **Voice Commands** (Admins): every Voice Command of the Schema in one table, its Devices,
Widgets, Graphs and Tabs, the same as the Importer's Voice Commands page. **▶** says each one out loud, a row that may be hard to say
gets a suggestion in a second box to its right, after a gap: each version has its own **Use** Tick Box right after it, then its own ▶, and the ticked one is used and saved (the saved one starts ticked), and a red row is one that is the same as another or not allowed. A Gas Valve's own Voice Command is never offered its burner's words (Mash Tun Burner is the Burner Voice Command); if it has them, its row is red and offers **Use "Mash Tun Gas Valve"**. **💾 Save** keeps them. It is the
same Voice Command as in the item's Properties: a change in one place shows in the other and goes on to Home Assistant. Changing only the
Voice Command leaves the Label as it is. Skynet can't guarantee that Alexa, Google Home or Siri
will understand a Voice Command.
