// Low Oxygen brewing (Rule 17.34; OakBarn Brewery, 2026-12-29: "If some use it, we will offer it as a choice"; BIAB and All in One too,
// never an Extract or No Boil Recipe; "Seems like the method of draining wort prevents low oxygen", so their lift is worded slow): a Recipe
// tick (skn_rcp_Low_Oxygen). Only the dough-in is a real change (underlet or a gentle stir under the surface); the rest is words added to
// the Brew Day's own steps: the lid on and an oxygen scavenger at the strike, no splashing in the runnings, a slow lift. The sample Brew Days
// have them; a BrewDay_Flow on a Brain gets them once, in each of these sections it still has (catchUpFlow)
const LO = 'if skn_rcp_Low_Oxygen == true\n';
const add = w => `//Low Oxygen (Rule 17.34): ${w[0]}\n${LO}\tvSMsg = ${w[1]}\nendif\n`;
const STRIKE = ['the lid on, an oxygen scavenger', 'vSMsg + " Low Oxygen: keep the lid on, and add your oxygen scavenger (such as sodium metabisulfite) the way your method says."'];
const RUN = ['no splashing', 'vSMsg + " Low Oxygen: keep the hose end under the wort in the kettle, no splashing."'];
export const LOW_OXYGEN_SECTIONS = {
  three: { show: 'wgt_TXT_Step~Text~Top_BH = vSMsg\n', sections: {
    Strike_Water_Ready: STRIKE,
    Add_Grain: ['underlet or a gentle stir', '"Low Oxygen: underlet (the strike water in from below), or add the grain gently and stir slowly under the surface, no splashing. Put the mash cap on."'],
    Transfer_1st_Run: RUN, Transfer_2nd_Run: RUN } },
  aio: { show: 'wgt_TXT_Step~text_BH = vSMsg\n', sections: {
    Heat_Strike_Water: STRIKE,
    Dough_In: ['a gentle stir', 'vSMsg + " Low Oxygen: stir slowly under the surface, no splashing."'],
    Lift_And_Sparge: ['a slow lift', 'vSMsg + " Low Oxygen: lift slowly and let it drain, with little splashing."'] } },
};
// the words go right before the section's first line that shows vSMsg
export function lowOxygenFlowText(text) {
  let t = String(text ?? ''); const done = [];
  for (const { show, sections } of Object.values(LOW_OXYGEN_SECTIONS)) for (const [name, w] of Object.entries(sections)) {
    const a = t.indexOf(`\n[${name}]\n`); if (a < 0) continue;
    const end = t.indexOf('\n[', a + 2), sec = t.slice(a, end < 0 ? t.length : end);
    if (sec.includes('//Low Oxygen (Rule 17.34)')) continue;
    const k = sec.indexOf('\n' + show); if (k < 0) continue;
    t = t.slice(0, a + k + 1) + add(w) + t.slice(a + k + 1); done.push(`Low Oxygen: ${name}`);
  }
  return { text: t, done };
}
