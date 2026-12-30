# Manifold Grid

Draw your Manifold the easy way: put **circles** on a grid, each with a code (EV for a Motorized Valve, MV for a Manual Valve ...),
and draw **lines** between them. **🔨 Build** then lays it out on the 🔨 Build Tab with real pipes, Tees, Elbows, valves and pumps.
You never have to draw a Tee or an Elbow: when a Pipe turns, Skynet puts an Elbow circle at the turn, and where three Pipes meet it
shows a Tee, so you can see them on the grid. Four Pipes on one point make a Cross.

## Opening it

- **Edit layout > Vessel > User Template > ▦ Manifold from a grid (circles and lines) ...**
- **Setup Interview > Manifold > Pre-Made Manifolds > Draw my Own > ▦ Draw it on the Manifold Grid…** (🔨 Save and Build all builds it)

The grid is kept: it opens again the way you left it, from either place.

## The Setup Interview's grid: placing only

The grid you open from the Setup Interview (Draw my Own) is only for the first placement. It shows your vessels, pumps, Manual
Valves and Motorized Valves (the imported ones and any extra ones) from your answers. You don't draw pipes or add anything there: click
a circle, then click a grey dot to move it to the general area where it sits, and press **H** or **V** to turn a valve. A double-click opens nothing there: Labels, Interfaces and
Ports are set later on the Build Tab. Nothing else is at the top: only **✔ Placement Good**, which
keeps the places (Delete, Ctrl+Z, H and V work as keys). **🔨 Save and Build all** puts each one on the 🔨 Build Tab
at its approximate place, under its own vessel (the vessels go left to right as on the grid, each at its size; the pumps already
made for the Interview move to the pump circles), and you draw the pipes there. The grid from **Add equipment ➕** on the Build Tab still draws pipes and hoses, as below.

## Filled from your answers

The first time the grid opens (nothing drawn on it yet), Skynet fills it from your Setup Interview answers. You only draw the lines:

- Your Hot Side vessels are spread over the top row. A classic 3 vessel brewery sits like this: the HLT at the left, the Mash Tun in
  the middle, the Boil Kettle at the right. No vessels yet: an HLT, a Mash Tun and a Boil Kettle are guessed.
- The Manual Valves (Manifold step: How many Manual Valves?) go two under each vessel, filled from the left, set Vertical. More than that go on the same row, at the next free points.
- The Motorized Valves go under them. One from the Importer's file goes under the vessel its name says (HLT, Mash, Kettle or the
  vessel's Label), else under the vessel it sat nearest. This is a guess: move it if it is wrong.
- The pumps of your Manifold go near the bottom, one to the left under each vessel, with their Labels (and an imported pump's Port).

Before it fills the Hot Side with two or more vessels, **Order your vessels** opens: your vessels in a row, as on the Build Tab.
Move each one with **◀** and **▶** until they stand the way yours do, then **✔ OK** (Close keeps the order as it was).

**🪄 Fill from my answers** does it again at any time, in place of what is drawn (it asks first; **↶ Undo** brings your drawing back).
A grid you already drew is never filled by itself.

## Hot Side and Fermentors

The grid is for the **Hot Side**. With fermentors, the grid has two tabs: **🔥 Hot Side** and **🧊 Fermentors**. The Fermentors tab is
their own grid, with each fermentor on the top row by its Label, ready for its own manifold. Each tab keeps its own drawing (↶ Undo
works on the tab you are on). **🔨 Build** (or 🔨 Save and Build all) builds the Hot Side on the 🔨 Build Tab and the Fermentors'
manifold on the Fermentor Tab, under the fermentors; the Ports pop-up then lists the valves and pumps of both.

**Moving a circle to the other tab:** click a valve or pump to pick it (a yellow ring), then click the other tab. It goes to the
same spot on that grid. If that spot is taken, it goes to the nearest open dot on the same row, Right or Left, whichever is closer
(Right when both are as close). A vessel stays on its own tab.

## The circles

| Code | What it builds |
|---|---|
| **EV** | A Motorized (electronic) Valve: a Skynet Motorized Ball Valve. It needs a Port. |
| **MV** | A Manual Valve Widget (no Port: you turn it by hand). |
| **CV** | A Check Valve (liquid goes one way only). Flip it if its arrow points the wrong way. |
| **P** | A Pump, joined by hoses to the lines on its circle. It needs a Port. |
| **FM** | A Flow Meter (a TC fitting) in the line. |
| **Import hint** | With an Importer's file, a line over the grid names an imported RIMS or wort chiller item, to place a RIMS Tube or Counterflow Chiller circle (on the Setup Interview's grid, which only places: to add it on the Build Tab after Save and Build all). Nothing is added by itself. |
| **TP** | A Temperature Probe Tee in the line: an Instrument Tee with a Thermowell in its branch. An imported probe with its Label (a HERMS probe on no vessel) goes in it. |
| **CH** | A Counterflow Chiller, joined by hoses (on the Hot Side it can make a modified HERMS). |
| **RIMS** | A RIMS tube, joined by hoses. |
| **HB** | A Hose Bib (tap water), one line only. |
| **HLT**, **MT**, **BK**, **FV** | A vessel end: Hot Liquor Tank, Mash Tun, Boil Kettle, Fermentor. No vessel is built: the line is joined to that vessel. |
| **•** Joint | A plain point where lines meet: it becomes a Tee, an Elbow or a Cross. |
| **T** Tee, **E** Elbow | Placed by hand. Its picture turns to its lines: a Tee's branch goes up, or down when its third line comes from below. A right angle join of a plain Joint still becomes an Elbow by itself. |

## Drawing

The top row shows each piece with its Skynet picture: **Vertical Motorized Valve**, **Horizontal Motorized Valve**, **Vertical Manual
Valve**, **Horizontal Manual Valve**, **Manual Hose Bib**, **Brew Pump**, **RIMS Tube**, **Flow Meter**, **Temperature Probe Tee**, **Tee** and **Elbow**. The less common ones are
in two lists after them: **Select Device** (Check Valve, Counterflow Chiller, Joint) and **Select Widget** (your vessels, by their
Label: the ones on the Build Tab and the ones the Setup Interview made; a line joins that vessel, no vessel is built here). Each
circle on the grid shows the same picture. When the grid opens, each of those vessels is already on the top row by its Label, ready
for its lines (the fermentors are on their own **🧊 Fermentors** tab). A vessel on the top row picked: **◀ Move** and **Move ▶**
swap it with the next vessel to the left or right, its lines going with it. On the Setup Interview's grid, **Select Widget > ➕ Build a vessel…** adds one more Hot Side vessel: its pages
open, then the grid comes back with your drawing kept. The Manifold Grid uses the whole screen under the top bar: the grid grows to fill it, keeping its shape.

**One thing is picked at a time**: **⚙ Properties**, a picture, **▬ Pipe** or **〰 Hose**, outlined in yellow. It stays picked until you pick
something else, and the yellow line over the grid says what to click next.

1. Click a picture (or pick from a list), then click a grey dot of the grid to put it there. Keep clicking to put more. You do not have to hit the dot itself: a click anywhere near it counts, and a green ring shows which dot it is.
2. **Move a circle**: click it (it gets a yellow ring), then click another grey dot: it moves there, its lines with it. Click it
   again to take the yellow ring off. (Not while ▬ Pipe or 〰 Hose is picked: then clicks are for lines.) Picking a picture or a tool above
   also takes the yellow ring off, so the next click puts the picture and never moves the circle.
3. Click **▬ Pipe** (or **〰 Hose**), then **double-click** where it starts and **double-click** where it ends, as on the Build Tab: each
   end jumps to the nearest circle or grey dot (a grey dot becomes a Joint), and a dashed line follows the mouse in between. With a line picked, Pipe or Hose
   changes that line too. A Hose line is green and dashed, and is built as a hose. A line between two circles that are not on one row or column turns once:
   a Pipe gets an **Elbow** circle at the turn by itself (a Hose bends, so it gets none). Draw a third Pipe to an Elbow and it becomes a
   **Tee**; move a circle so its Pipes run straight again and the Elbow goes. Esc stops a line.
4. Click a circle or a line to pick it, then **🗑 Delete** (or the Delete key). A circle's lines go with it.
   **↶ Undo** (or **Ctrl+Z**, **⌘+Z** on a Mac) puts back the last change: a Delete, a move, a line, a Clear or a file opened. Press it
   again to go back one more step (up to 50, while the grid is open). A vessel deleted by mistake comes back with its lines.
5. A valve (EV, MV, CV) picked: **↔ Horizontal** or **↕ Vertical** sets which way it sits (an arrow shows by its circle). Its lines
   leave it that way: a line that has to turn turns after the valve. Press it again to let its lines decide. The **H** and **V** keys do the same,
   on the valve picked or on the valve under the mouse: **H** = Horizontal, **V** = Vertical. The Hover Help over a valve says so.
6. With **⚙ Properties** picked, **double-click** a circle to see and set its properties: its **Label**, which way a valve sits, and a
   Motorized Valve (EV) or a Pump (P) its **Interface** and **Port**. The Port list shows the
   Ports from the Importer's file for that Interface first (marked imported), then its other free Ports. **No Port** takes it off.

What is still wrong shows under the grid with a ⚠, and **🔨 Build** waits until it is fixed: pressing it then shows every problem on a
red pop-up that stays until **✔ Acknowledge**, and each circle with a problem gets a blinking red ring. A Motorized or Manual Valve
(EV, MV) may sit where a Pipe turns: 🔨 Build puts an Elbow at the turn and the valve on the straight Pipe beside it (the way its ↔ or ↕
says, else the longer Pipe), as on the Build Tab. Between two Hoses a valve stays on its point, because a Hose bends. A Check Valve or
Flow Meter or Temperature Probe Tee (CV, FM, TP) must sit where the Pipe runs straight: move it, or put a Joint at the corner.

## What Build does

- The Manifold goes under the vessels, in the Manifold Area of the 🔨 Build Tab.
- Each vessel on the 🔨 Build Tab moves left or right so its Outlet line drops straight down to its line, and the Manifold takes only the room it needs: no long pipes back across to the vessels. A locked vessel, or one already piped to something else, stays where it is.
- A vessel circle's line is joined to that vessel's **Outlet**, or its **Return** when the line comes from above (or is its second
  line). With two vessels of the same kind, the first circle is the vessel on the left. A vessel not on the Build Tab yet leaves the
  line open (a red end).
- Then one pop-up, **🔌 Ports for the new Manifold**, lists each Motorized Valve and Pump with an **Interface** and a **Port**
  dropdown beside it. Each one starts on the Interface and Port you gave it with a double-click. 💾 Save gives each one its Port and its Suggested Name. Close leaves them with no Port: set it later in its
  Properties or the Wiring Table.
- Save layout keeps it, as for anything else on the Build Tab.

## From the import

When you opened the Importer's file with **📥** on the Setup Interview's Interfaces page, the grid has a **📥 From the import**
button. It puts each motorized valve and pump of that file on the grid **where it sat on its Tab**, and each vessel you ticked on
Vessel parts on the top row over its Temperature Probe. The file has no pipes, so there are no lines: you draw them.

Not imported yet? On the Setup Interview's grid, **📥 Importer's file…** opens the Importer's file right there: its Interfaces come into the
Interview (the Interface step finds them already in), then the valves and pumps go on the grid.

- Hover a circle (or click it) to see its **Label** and its **Interface and Port**.
- Two that sat on the same spot: the second one is put on the nearest free point. Move any circle by clicking it, then another grey dot.
- After **🔨 Build**, the 🔌 Ports pop-up starts each of them on **its own Interface and Port** (the row is shaded: check it). A
  valve with two Ports (Dual Throw) keeps its second Port too. A Port another Device already has is left for you to pick.
- What was drawn on the grid is replaced, after you say Yes.

## The Manifold Grid file

**💾 Save file** saves the grid as a small text file (Manifold_Grid.json); **📂 Open file…** puts one on the grid. You can write
one yourself, or have an outside AI write it from a picture of your drawing. It looks like this:

```json
{ "skynetManifoldGrid": 1,
  "circles": [
    { "name": "HLT1", "code": "HLT", "col": 2, "row": 0 },
    { "name": "EV1",  "code": "EV",  "col": 2, "row": 3, "dir": "V" },
    { "name": "J1",   "code": "J",   "col": 2, "row": 6 },
    { "name": "P1",   "code": "P",   "col": 6, "row": 6 }
  ],
  "lines": [ ["HLT1", "EV1"], ["EV1", "J1"], ["J1", "P1"] ] }
```

- **col** is 0 to 31, left to right; **row** is 0 to 11, top to bottom. One circle on a point.
- Each **name** is used once; each line joins two names.
- **dir** (a valve only, and only when you want it): **H** for Horizontal, **V** for Vertical.
- A line with a third word **"hose"** is built as a hose: `["P1", "CH1", "hose"]`.

## Instructions for an outside AI

Draw your Manifold on paper: circles with their codes, joined by lines. Take a picture of it, then give the picture to an AI (ChatGPT,
Claude, Gemini ...) with the words below. Save its answer as a file ending in .json and open it with **📂 Open file…**. Check the
grid before you build: an AI can misread a drawing.

```text
Turn the drawing in the picture into a Skynet Manifold Grid file. Answer with the JSON only, nothing else.

The drawing has circles, each with a code written in it, joined by lines.
Codes: EV = motorized valve, MV = manual valve, CV = check valve, FM = flow meter, P = pump, CH = chiller, RIMS = RIMS tube,
HB = hose bib (tap water), HLT = hot liquor tank, MT = mash tun, BK = boil kettle, FV = fermentor,
J = a joint (a dot or a place where lines meet or branch, with no code).
T = a tee, E = an elbow (when the drawing names them).

Rules:
1. Put the circles on a grid of 32 columns (col 0 to 31, left to right) and 12 rows (row 0 to 11, top to bottom),
   keeping their places in the drawing: circles that line up in the drawing share a row or a column.
2. Only one circle on a grid point.
3. Where three or four lines meet and there is no circle, add a J circle there.
4. EV, MV and CV have at most two lines, in a straight line through them; HB has one line; J has two to four.
5. Give each circle a name used only once: its code and a number (EV1, EV2, J1 ...).
   For a valve (EV, MV, CV) add "dir": "H" when it sits on a level line, "V" when on an up and down line.
6. Each line joins two names. A line may bend once with no circle at the bend; where it bends more than once, add a J
   at each bend after the first. A line that ends on another line gets a J where they meet.
   A line drawn as a hose (wavy, dashed or marked hose) is written with a third word: ["P1", "CH1", "hose"].

The format:
{ "skynetManifoldGrid": 1,
  "circles": [ { "name": "HLT1", "code": "HLT", "col": 2, "row": 0 } ],
  "lines": [ ["HLT1", "EV1"] ] }
```

When the file is opened, anything that could not be put on the grid (a name used twice, a code Skynet does not know, a line to a
circle that is not there) is listed in a message; the rest is on the grid to fix by hand.
