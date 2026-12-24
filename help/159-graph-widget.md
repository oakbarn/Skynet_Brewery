# Graph Widget

A **Graph Widget** draws a **line graph over time** on a Tab, for example your fermenter temperature over the last 5 days, or an
iSpindel's gravity over 2 weeks (Skynet Rule 1.26). It used to be called the Chart Widget.
Each Graph draws up to **two** Devices or Widgets:

- **Channel 1** uses the **left** axis.
- **Channel 2** uses the **right** axis, so a temperature and a gravity can share one Graph.

The lines come from the readings kept in the **brew database** (see [Database and API](98-database-and-api)). A Device or Widget
must be **sent to the database** (its **Database** box, for example Every 1 minute), or its line stays empty, and the Graph says so.

## Add one

**Edit layout > Add Widget > On-screen controls > Graph (a line graph of recorded readings)**. It starts 610 x 190 pixels with a
1 hour Span. Double-click it for its Properties.

## Its Properties

| Properties | What it does | Process attribute |
|---|---|---|
| **1. Label** | The title over the graph (never blank) | `.label` |
| **Channel 1 (left axis)** | The Device or Widget drawn. The ⬢ beside it: **Draws** (its reading, or a hydrometer's temperature), **Auto scale** (the axis fits the readings), **Axis lowest** and **Axis highest** (when Auto scale is off), **Line color**, **Axis color** | `.ch1element`, `.ch1value`, `.ch1autoscale`, `.ch1ymin`, `.ch1ymax`, `.ch1linecolor`, `.ch1axiscolor` |
| **Channel 2 (right axis)** | The same for the second line | `.ch2element` ... `.ch2axiscolor` |
| **Span (seconds)** | How far back the graph goes: 3600 = 1 hour, 86400 = 1 day, 432000 = 5 days. The ⬢ beside it: **Grid lines across**, **Grid lines up and down** (0 = none) and the **Time axis color** | `.spanseconds`, `.hgridlines`, `.vgridlines`, `.xaxiscolor` |
| **Refresh interval (seconds)** | How often the graph is drawn again with the newest readings | `.refreshinterval` |

Like every Widget it also has a Tab, X, Y, Width, Height, Visible, Hidden Locked and Lock.

## Temperatures

A temperature line and its axis show in your **Units** (☰ Menu > Settings > Units): °F in US Standard, °C in Metric. You type
**Axis lowest** and **Axis highest** in your Units too; Skynet keeps them in °C, like every number it keeps (Rule 2.59), so
switching Units never moves the line.

A **hydrometer** has two readings. Its gravity is drawn unless the Channel's **Draws** is set to **A hydrometer's temperature**.
While a Graph draws a hydrometer's temperature, that temperature is sent to the database beside its gravity, at the same times.
One hydrometer on both Channels draws its gravity on the left and its temperature on the right.

A Process can change a Graph while it runs, for example:

```
wgt_GPH_Conical_CT.spanseconds = 86400
wgt_GPH_Conical_CT.ch1element = "BS_62_AI_S_Ferm~Temp_CT"
wgt_GPH_Conical_CT.ch1linecolor = "#00B050"
```

A Graph made before the new name keeps its old name (`wgt_CHT_...`) and works the same; names already made never change by
themselves (Rule 3.5).

## Fill the Tab, and Download CSV

Each Graph has two small buttons at its bottom right (not while you edit the layout):

- **⛶** fills the Tab's area with that Graph, so its lines are easy to read. **⛶** again, **✕** or **Esc** brings the Tab back. It changes
  only what this screen shows, never the saved layout.
- **⬇ CSV** downloads that Graph's own lines over the time it shows, as a .csv file: one row for each even time step, every value filled
  in on every row (so a spreadsheet's line has no gaps), each reading in your Units with its unit in the heading.

## Your imported Graphs

When your brewery is set up from the Importer's file, **🔨 Save and Build all** also makes one **Graphs** Tab with the Graphs
(Charts) from your imported file: each one with its own lines, time span, size and name. Only Graphs whose items were imported are made; a line whose item
is not in the Schema is left empty. A Graph whose name does not match its lines keeps its name: change its Label if you like. A Graph
already made is not made twice, also by ☰ Menu > Import my Workspaces and Scripts later.

## By voice

A Graph with its .API on gets a Voice Command: **Open** and its Voice Command, like **Open Blue Tilt Graph** (the word Graph is not said
twice). Every screen showing the Tabs goes to its Tab and the Graph fills the Tab. **Close Graph** brings the Tab back
([Reserved Voice Commands](251-reserved-voice-commands)).
