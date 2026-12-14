# Skynet in its own clean window

On Windows, Skynet Brewer opens the panel in **your default browser**, the one Windows uses for web links (Skynet Rule 2.36). Skynet never opens Microsoft Edge unless Edge is your default browser.

## How it works

- Double-click **Skynet Brewer** on the Desktop. It starts the Brain in the Background (no black window stays open, Skynet Rule 6.32), and a few seconds later the panel opens. **Skynet Panel** in the Start menu (Skynet Brewer folder) opens just the panel (it starts the Brain first if it is not running).
- **Chrome, Edge, Brave or Vivaldi** as your default browser: the panel opens in **a clean window of its own**, with **no address bar, no bookmarks bar and no tabs**, filling the screen.
- **Any other default browser** (DuckDuckGo, Firefox, Opera and others): the panel opens in **a normal tab** of that browser. These browsers cannot make a clean window for a web page.
- To change which browser opens Skynet, change your default browser in Windows: **Settings > Apps > Default apps**. The next time you double-click **Skynet Brewer**, the new one opens it.
- It works whatever .bat you start the panel with, your own .bat in C:\Brewing too.

## The beer mug on the taskbar

The clean window shows the **Skynet Brewer beer mug** (the same mug as the Desktop shortcut) on the Windows taskbar, so when Skynet is minimized you click the beer mug to bring it back. The mug is also in the window's title bar, on the Sign in page and on the Help window. In a normal tab, the mug is on the tab.

If the taskbar still shows the browser's own icon the first time, close the clean window and double-click **Skynet Brewer** again: the window picks up the mug when the panel page loads.

## Your normal browser is not changed

The clean window uses **its own small browser profile**, kept in `%LOCALAPPDATA%\SkynetBrewer\AppWindow`. Nothing in your normal browser is touched: its bookmarks bar, settings, tabs and sign-ins look exactly as before, while Skynet runs and after it closes.

Because it has its own profile, **sign in once** in the clean window the first time. It remembers you after that. If you let it save your password, it is kept only in the clean window: the window never syncs with your Microsoft or Google account, and the installer's **Start Fresh** deletes it.

In a **normal tab**, Skynet is just one more web page in your browser: your browser keeps your sign-in and any password you let it save, like any other site.

## Closing

- **☰ Menu > ⏻ Close Skynet Panel and the Brain** stops the Brain and closes the clean window too (see [Closing Skynet Brewer and Standby](95-closing-skynet-brewer)). A normal tab is not closed: it shows "Skynet Brewer is closed", and you close it yourself.
- Closing the **clean window** or the tab with its X does **not** stop the panel (a brew must never stop because a window was closed). To open it again, double-click **Skynet Brewer** again: the panel is still running, so it just opens again.

## Other computers and phones

Phones, tablets and other computers open the panel in their own browser, as before (for example over Tailscale on an iPhone).
