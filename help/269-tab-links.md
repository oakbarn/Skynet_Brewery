# Tab Links

A **Tab Link** joins a pipe or hose on one Tab to a pipe or hose on another Tab. Use it when one real pipe or
hose runs between equipment you show on two Tabs, for example from the chiller on the Hot Side to the Fermentors on the Fermentor
Tab, or from a Tab for your other vessels to the Hot Side.

Two Tab Links with the same **Link name**, one on each Tab, are one pipe or hose. Flow goes in on one Tab and comes out on the
other, so the flow colors carry on to the other Tab. Skynet draws no spray at a Tab Link.

## Adding a pair

1. In Edit layout, pick **Tab Link** in **Add equipment** (or in the list of IPs, couplings and caps). It starts on the 🔨 Build Tab
   with a Link name such as **Link_1**. Put it on its Tab with **Finish Build**.
2. Add a second Tab Link and put it on the other Tab. When one Tab Link has no partner yet, the new one takes its Link name.
3. Join a pipe or hose to each one, like any IP.

Under each Tab Link Skynet shows the Tab it goes on to. On a running Tab, click it to open that Tab.

## Drawing a hose to another Tab

While you draw a hose, click the button of another Tab at the top (or drag a hose's loose end onto that button). Skynet:

- ends the hose on this Tab at a new Tab Link on the nearer side;
- opens the other Tab, with the partner Tab Link on the opposite side, in a clear stretch;
- draws the same hose coming in from there, with enough hose to grab its loose end and put it where it goes.

A Quick Disconnect hose stays a Quick Disconnect hose on the other Tab. **Undo** (Ctrl+Z) takes it all back.

A long Quick Disconnect hose gets a blue bend dot every 200 px, so there is always one near to grab and drag. Change how often in
☰ Menu > Default settings, **QD Hose Bend Dot every (px)**.

## One partner only

A Tab Link has exactly one partner. For several Fermentors, put Tees and a valve for each one after the Tab Link, as in a real
manifold, or move a Quick Disconnect hose from one to the next. A Manifold Set can open and close valves on both Tabs.

A Tab Link with **⚠ Open end** under it has no partner. It is drawn as an open end, like a hose hanging there: flow that reaches it
pours out. A shut valve or a check valve before it stops the flow, and an End Cap on it closes it. It has an amber ring (red in Edit
layout). Nothing is asked and no pump is stopped. Its Hover Help says why it has no partner:

- no other Tab has a Tab Link with that Link name;
- more than two Tab Links have that Link name;
- both are on the same Tab.

## Changing it

- **Link name**: change it in the Tab Link's Properties. Its partner gets the same new name.
- **Delete**: the other end stays, as an **⚠ Open end**.
- **Copy**: give the copy a Link name of its own.

## A Quick Disconnect hose on a Tab Link

A Quick Disconnect hose can hang from a Tab Link and be moved from Fermentor to Fermentor, or be connected to a Tab Link by a Process,
the same as to a Quick Disconnect or a vessel:

```
Hose_1.connect = FV_1
Hose_1.connect = Link_2
```

The first line puts the hose's free end in the top of FV_1, the second onto the Tab Link named Link_2.

The hose and the Tab Link must be on the same Tab. Brew Day waits for you to press **Done** after you move the hose.

## The Fermentor check and the hose

When a Fermentor's Tab has a Quick Disconnect hose, the **Fermentor check** on the Hot Side, before the wort is sent, has one line for it
(see the Brew Process page):

- **Hose_1 (Quick Disconnect hose) is connected to FV 1's fitting QD_1.** or **... is inside the top of FV 1.** when it is drawn
  there. On a fitting or inside the top are both in place;
- **Hose_1 is inside the top of FV 2: put it on FV 1's fitting QD_1.** when it is drawn somewhere else (with no Quick Disconnect on
  the Fermentor: **put it inside the top of FV 1**). Move the real hose and press **Done**: Skynet moves its drawing too.

Hoses, pipes, valves and fittings work the same on every Tab: a Quick Disconnect hose connects to a Fermentor's
Quick Disconnect just as it does on the Hot Side.

With two or more Quick Disconnect hoses on that Tab and none in the Fermentor, Skynet uses the one hanging from a Tab Link. If it still
can't tell which one, the line says **No Quick Disconnect hose is shown in FV 1:** and where to put one.

**Done** always goes on. A transfer has no hose question of its own: it starts its pump as before.

See also: Quick Disconnect hoses, Manifold Sets.
