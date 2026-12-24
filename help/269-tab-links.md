# Tab Links

A **Tab Link** joins a pipe or hose on one Tab to a pipe or hose on another Tab (Skynet Rule 5.53). Use it when one real pipe or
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

## One partner only

A Tab Link has exactly one partner. For several Fermentors, put Tees and a valve for each one after the Tab Link, as in a real
manifold, or move a Quick Disconnect hose from one to the next. A Manifold Set can open and close valves on both Tabs.

A Tab Link with **No partner** under it is shut like a cap: nothing flows through it. In Edit layout it has a red ring. Its Hover Help
says why:

- no other Tab has a Tab Link with that Link name;
- more than two Tab Links have that Link name;
- both are on the same Tab.

## Changing it

- **Link name**: change it in the Tab Link's Properties. Its partner gets the same new name.
- **Delete**: the other end stays, with **No partner**.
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

## Transfers and the hose

When a transfer goes into a Fermentor on a Tab with a Quick Disconnect hose, Skynet checks where the hose is before any pump starts:

- If the hose is drawn in another Fermentor, or loose, Skynet asks you to move it first, for example **Hose_1 is in FV 2, this transfer
  needs FV 1**. Move the real hose and press **Done**.
- Then the blue check, **Is it set correctly?**, lists the hose too: **Hose_1 is in FV 1**. The pump waits for **Yes**.

A Transfer row with no Manifold Set shows this blue check too when a Quick Disconnect hose is on its way.

With two or more Quick Disconnect hoses on that Tab and none in the Fermentor, Skynet uses the one hanging from a Tab Link. If it still
can't tell which one, it moves none, and the blue check says **No QD hose is shown in FV 1. Connect one before the pump starts.** The
pump waits for **Yes**.

See also: Quick Disconnect hoses, Manifold Sets.
