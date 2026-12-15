// Graphs of imported BruControl Charts (Rule 1.26, OakBarn Brewery, 2026-12-15: "So get it and the chart fixes ready"): a Channel may
// draw a hydrometer's temperature (BruControl's Index 0 on a Tilt). The database then sends that temperature beside the gravity,
// and the Graph asks for "Name|temperature".
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import assert from 'node:assert/strict';
import { Store } from '../lib/store.js';
import { Logger } from '../lib/logger.js';
import { chartSettings, chKey } from '../public/chart.js';

const d = fs.mkdtempSync(path.join(os.tmpdir(), 'graphtemp'));
fs.mkdirSync(path.join(d, 'scripts'));
const cfg = path.join(d, 'c.json');
fs.writeFileSync(cfg, JSON.stringify({ elements: [
  { name: 'Tilt_Red', type: 'hydrometer', model: 'tilt', tempUnits: '°F', database: { frequency: 'ondemand' } },
  { name: 'Tilt_Blue', type: 'hydrometer', model: 'tilt', tempUnits: '°F', database: { frequency: 'ondemand' } },
  { name: 'wgt_GPH_Red_FE', type: 'chart', ch1Element: 'Tilt_Red', ch2Element: 'Tilt_Red', ch2Value: 'temperature' },
] }));
const store = new Store(cfg, path.join(d, 'data')); store.load();
const logger = new Logger(store, path.join(d, 'data', 'brewlog.db'));

store.setProp('Tilt_Red', 'value', 1.05, 'hw'); store.setProp('Tilt_Red', 'temperature', 66, 'hw');
store.setProp('Tilt_Blue', 'value', 1.04, 'hw'); store.setProp('Tilt_Blue', 'temperature', 64, 'hw');
logger.logNow('Tilt_Red'); logger.logNow('Tilt_Blue');

const s = chartSettings(store.get('wgt_GPH_Red_FE'));
assert.deepEqual(s.channels.map(chKey), ['Tilt_Red', 'Tilt_Red|temperature']);
assert.equal(chartSettings({ ch1Element: 'X', ch1Value: 'nonsense' }).channels[0].value, '', 'only a known reading');
const out = logger.chartSeries({ names: s.channels.map(chKey), from: 0, to: Date.now() + 1000 });
assert.deepEqual(out.Tilt_Red.map(p => p[1]), [1.05], 'Channel 1: the gravity only');
assert.deepEqual(out['Tilt_Red|temperature'].map(p => p[1]), [66], 'Channel 2: the temperature sent beside it');
assert.equal(logger.query({ name: 'Tilt_Blue' }).length, 1, 'a hydrometer no Graph draws the temperature of: gravity only');
assert.deepEqual(logger.query({ name: 'Tilt_Red' }).map(r => r.name).sort(), ['Tilt_Red', 'Tilt_Red.temperature'], 'a CSV file keeps them apart');
assert.equal(store.values?.wgt_GPH_Red_FE?.ch2value ?? store.getProp('wgt_GPH_Red_FE', 'ch2value'), 'temperature', 'a Process can read .ch2value');

logger.close(); clearTimeout(store._persistTimer);

// the Importer: a Tilt Chart's Index 0 line is its temperature, its axis in °F comes over in °C; Index 1 stays its gravity
{
  const { importBruControl } = await import('../lib/bruimport.js');
  const xml = `<?xml version="1.0"?><Configuration xmlns:i="http://www.w3.org/2001/XMLSchema-instance"><Devices><Device><Name>Tilts</Name><Interface>Tcp</Interface><Ports>
<DevicePort i:type="HydrometerPort"><ID>h1</ID><Number>220</Number><Color>Red</Color></DevicePort></Ports></Device></Devices>
<Workspaces><Workspace><Name>Fermentation</Name><Elements>
<Element i:type="DeviceElement"><DisplayName>Hydrometer 1</DisplayName><ID>e1</ID><Name>Hydrometer 1</Name><Width>100</Width><Height>60</Height><X>0</X><Y>0</Y><PortID>h1</PortID></Element>
<Element i:type="ChartElement"><DisplayName></DisplayName><Height>348</Height><ID>c1</ID><Name>Red Tilt</Name><Width>296</Width><X>5</X><Y>553</Y>
<Channels><ChartChannelOptions><Appearance><AxisColor i:nil="true"/><LineColor>-11235884</LineColor></Appearance><AutoScale>false</AutoScale><AxisYMax>1.07</AxisYMax><AxisYMin>1.005</AxisYMin>
<ChannelID><ElementID>h1</ElementID><Index>1</Index></ChannelID></ChartChannelOptions>
<ChartChannelOptions><Appearance><AxisColor i:nil="true"/><LineColor>-6998220</LineColor></Appearance><AutoScale>false</AutoScale><AxisYMax>80</AxisYMax><AxisYMin>40</AxisYMin>
<ChannelID><ElementID>h1</ElementID><Index>0</Index></ChannelID></ChartChannelOptions></Channels>
<ChartAppearance><HGridLines>2</HGridLines><VGridLines>0</VGridLines></ChartAppearance><RefreshInterval>10</RefreshInterval><SpanSeconds>604800</SpanSeconds></Element>
</Elements></Workspace></Workspaces></Configuration>`;
  const r = importBruControl(xml, { names: 'skynet' });
  const ch = r.conv.elements.find(e => e.type === 'chart'), hy = r.conv.elements.find(e => e.type === 'hydrometer');
  assert.ok(hy, 'the Tilt is a Hydrometer');
  assert.equal(ch.ch1Element, hy.name); assert.equal(ch.ch2Element, hy.name);
  assert.equal(ch.ch1Value, undefined, 'Index 1: its gravity'); assert.equal(ch.ch1YMin, 1.005); assert.equal(ch.ch1YMax, 1.07);
  assert.equal(ch.ch2Value, 'temperature', 'Index 0: its temperature');
  assert.equal(ch.ch2YMin, 4.4444); assert.equal(ch.ch2YMax, 26.6667, '40 to 80 °F is kept as °C');
}
console.log('graph temperature tests passed');
