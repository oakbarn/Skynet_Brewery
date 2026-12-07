# Shortcut keys

These keys work in **every text and string box** in Skynet Brewer: Properties dialogs, Labels, Texts, Names, the String
Entry Dialogs (the red ⬆ Up Arrow, Rule 18.1), the Process editor and Schema.json. (Rule 2.32)

## Skynet keys

| Windows and Linux | Mac | What it does |
|---|---|---|
| **Shift + Enter** | **Shift + Enter** | Types `\n`, the new line code. The text goes onto a new line where it is shown. |
| **Ctrl + B** | **⌘ + B** | Bold. With words picked, puts `\b` before and after them. With nothing picked, types `\b\b` with the cursor in between, so you type the bold words there. |
| **Ctrl + Shift + D** | **⌘ + Shift + D** | Types **°F** or **°C**, whichever **Temperatures** is set to on the ☰ Menu > **Default** tab. |
| **Z** | **Z** | **Manifold Zoom.** In Edit layout, on the 🔨 Build Tab or any Tab: point at a pipe, valve or fitting and press **Z**. The Zoom box shows the whole manifold joined to it 2.5 times bigger. **Z** or **Esc** closes it. Not while typing in a box. See [Zoom in on a join](153-move-alone-swap-put-back). |

`\n` and `\b` are Rich Text Embedded Codes: see [Text boxes](49-text-boxes) and [Rich Text Embedded Code](90-rich-text-embedded-code).
Everything these keys type can be taken back with Undo, like any other typing.

## Find and Replace: Ctrl + F and Ctrl + H

> ⚠ **Big warning: Ctrl + H works only inside a big text editor.** Click in the text of the Process Editor, Schema.json,
> the Process Template editor or the Help text editor first, then press **Ctrl + H** to open Find and Replace. Anywhere else
> the browser keeps Ctrl + H for itself: in Edge and Chrome it opens the browser's **History**. Nothing is lost; close the
> History and click back in the text. (Panel Update 9, item 9; Rule 2.65)

| Windows and Linux | Mac | What it does |
|---|---|---|
| **Ctrl + F** | **⌘ + F** | In a big text editor: Find. **Anywhere else: the Skynet search box** at the top middle, which searches the Tab you are on and Help |
| **Ctrl + H** | **Ctrl + H** | Find and Replace (in a big text editor only, see the warning) |

**The Skynet search box (Ctrl + F).** Type a word: it lists the Devices, Widgets and Vessels on the Tab you are on that have it in
their Label or Name, and the Help pages that have it. Click one: a Device or Widget lights up on the Tab, a Help page opens. **Enter**
opens the first one, **Esc** or **✕** closes the box. A search never changes anything.

## Common keys

| | Windows and Linux | Mac |
|---|---|---|
| Copy | Ctrl + C | ⌘ + C |
| Cut | Ctrl + X | ⌘ + X |
| Paste | Ctrl + V | ⌘ + V |
| Paste as plain text | Ctrl + Shift + V | ⌘ + Shift + V |
| Undo | Ctrl + Z | ⌘ + Z |
| Redo | Ctrl + Shift + Z or Ctrl + Y | ⌘ + Shift + Z or ⌘ + Y |

- Every Skynet text box holds plain text, so a normal Paste is already plain text. Safari has no ⌘ + Shift + V of its
  own, so Skynet does it there (Safari may show a small **Paste** button to tap first).
- **Ctrl + Y / ⌘ + Y** is Redo inside a text box. Outside a text box the browser keeps its own use for it (on a Mac, ⌘ + Y
  opens History).
- Plain **Enter** still does what it did before (in a one-line box it often presses OK or Save).
- Phones and tablets with no keyboard do not have these keys; type `\n` and `\b` by hand.
