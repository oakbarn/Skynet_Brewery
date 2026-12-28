# API (other programs)

Other programs, such as Node-RED, Home Assistant, a spreadsheet or a phone app, can read and change **any Device or Widget whose .API setting is on** (its Properties, **Database and .API** box):

- **Off** (the start): not in the API at all.
- **Get only**: other programs can read it.
- **Get and Put**: other programs can read it and change it.

Programs send the **API key** from **Settings** in the header `X-API-Key: <key>` (or `?key=<key>` at the end of the address). Without a key, reading only works from your own network, and changes are refused.

| Request | Does |
|---|---|
| `GET /api/items` | Everything whose .API is on, with its main value |
| `GET /api/items/<name>` | One item: its main value and all its attributes |
| `GET /api/items/<name>/<attribute>` | One attribute, for example `/api/items/HLT%20Element/setpoint` |
| `PUT /api/items/<name>` with `152` or `{"value": 152}` | Change its main value (Get and Put only) |
| `PUT /api/items/<name>` with `{"setpoint": 152, "enabled": true}` | Change several attributes |
| `PUT /api/items/<name>/<attribute>` with `152` | Change one attribute |
| `POST /api/items` with `{"name1": v1, "name2": v2}` | Change several main values |
| `POST /api/import/beerxml` with the XML file | Import a recipe: it becomes the Recipe (its values are the `skn_rcp_` names) |
| `POST /api/log/<name>` | Send its reading to the database now |
| `GET /api/log?name=&from=&to=&limit=` | Readings in the database (an item's older names included) |
| `GET /api/log.csv?...` | The same as CSV |

## Use the Voice Command, not the Device name

In `GET`, `PUT` and `POST` calls to `/api/items`, call an item by its **Voice Command**, not by its Device name. A Device name such as `MB_26_DO@Pump_Pump~1_BH` can change (a new Label, a new Tab, another Port), and then every program that used it stops working. A Voice Command such as `Red Pump` stays the same, is not cryptic and is a lot less typing. The Device name still works too.

- **Type the Voice Command yourself, with Voice Command same as Label not ticked.** A Voice Command that follows the Label changes when the Label changes, and so does every Voice Command when **Use Voice Commands** is off (Skynet then keeps them for you behind the scenes). Type it once and it stays.
- **A blank Voice Command can't be used.** The API does not find an item by its Label, only by its Voice Command or its Device name.
- **A space in a web address is sent as `%20`**: `/api/items/Strike%20volume`. An `_` also stands for a space (`/api/items/Strike_volume`). Capitals and extra spaces don't count.
- **Node-RED:** in an **http request** node, type the address with `%20` and no quotes, such as `http://<Brain address>:8080/api/items/Strike%20volume`. In a **function** node, build it with `encodeURIComponent("Strike volume")`. In a `POST /api/items` body, the Voice Command is written as it is, space and all: `{"Strike volume": 33}`.

`/api/gapi` and `/api/globals` are gone: a program that used them changes to `/api/items`.

## Safeguards

- Readings that come from a board (a probe's temperature, an input) are never changed from outside, and neither is a **Manual Valve Widget** (only a click on its Tab turns it).
- Only attributes can be changed, never a name, Tab, Interface, port or picture.
- **Ten wrong API keys** from one address within 10 minutes shut that address out for 15 minutes, so a bot can't guess the key.
- Every change from outside is written in the Processes console (`API (address): name.attribute = value`), so you can see what a program did.
- Reach the Brain from outside your home only through Tailscale (never open a port on the router).
