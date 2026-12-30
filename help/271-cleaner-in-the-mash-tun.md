# Cleaner in the Mash Tun

With a Mash Tun of its own, you can clean the Mash Tun while the wort boils. The Hot Liquor Tank only ever holds water, and the Mash Tun
is done once the last runnings are in the Boil Kettle. Skynet watches for one mistake: a valve that would let the cleaner reach the beer.

## When the guard is on

Skynet can't tell whether there is cleaner in the Mash Tun, so the guard turns on by itself:

- **On** when the last runnings are in the Boil Kettle (the start of the Boil step of the Brew Day).
- **Off** when the wort is in the Fermentor (the end of the Transfer to Fermentor step), on **New Brew Day**, when the Brew Day is
  stopped, and when it is given up after an error.
- A restart of the Brain in the middle of the boil keeps it on.

A brewery with no Mash Tun of its own (an All in One, a BIAB pot) has no guard.

## Which valves ask first

Only a valve whose opening would **join the Mash Tun to the wort** by open pipes. Skynet follows the pipes and hoses from the Mash Tun,
through fittings, pumps and Tab Links, and through the valves that are open now. It asks when opening the valve would reach the Boil
Kettle, a Fermentor or any other vessel but the Hot Liquor Tank.

These never ask:

- a drain, or anything that only lets the cleaner out to an open end;
- the Mash Tun's own loop through its pump and back into the Mash Tun, when nothing else is open to the wort;
- the Hot Liquor Tank (water, not beer);
- a valve when the Mash Tun and the wort are joined already.

## The red pop-up

The valve stays closed and a red pop-up comes up on every screen: "If there is cleaner in the Mash Tun, opening this valve will
contaminate the beer." When a pump on the way is running, it says so, because the cleaner would move at once.

- **Do Not Open** (the first button) keeps the valve closed.
- **Open Anyway** brings the same red pop-up a second time, marked **SECOND CHANCE**. Only Open Anyway on the second one opens the
  valve. Do Not Open there keeps it closed.

It asks for a click on the valve on its Tab, a Voice Command, MQTT, an outside program and an Alarm that switches the valve. Voice and
MQTT can't answer it: answer on a screen.

## Processes

Skynet's own Brew Day steps are never asked: the Brew Day Process that turned the guard on, and every Process it starts (the
Manifold push, a late runoff, the whirlpool, the chill and the transfer to the Fermentor).

A Process you start yourself while the guard is on (a Process Widget, a Process of your own) is asked like a click. It waits on the red
pop-up, and only that Process waits: the boil timer, the hop alerts and every other Process run on.

Do Not Open keeps the valve closed and **stops that Process** there, with the red error pop-up saying why. That way a pump or a timed
transfer after it never runs as if the valve were open. A transfer turns off the pump it started first. In the error pop-up you pick
what happens next, as for any error: **🔧 Try again** (the red pop-up comes back), **▶ Resume at the next line** (the valve stays
closed and the lines after it run), or close it to leave the Process stopped.

Only the buttons on a screen answer it. A voice or MQTT Done doesn't, the pop-up has no ✕, and a Process stopped while it waits leaves
the valve closed.

## Manual valves and pumps

Skynet can't hold a Manual valve shut. It goes by what the Manual valve shows on its Tab. A click to open one asks first, before the
"open it by hand" pop-up; Open Anyway twice shows it open, and you open the real valve by hand. A Process that asks for a Manual valve
to be opened is asked first too, and Do Not Open means no "open it by hand" pop-up.

Skynet never stops a pump for this. A pump that is running stays running; only the valve is held.

You, and not Skynet, are always the Main Safety and Control.
