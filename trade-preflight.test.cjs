const { test } = require('node:test');
const assert = require('node:assert/strict');
const preflight = require('./trade-preflight.js');
const item=(id, extra={})=>({assetid:id,appid:440,contextid:'2',amount:1,tradable:1,...extra});
const url='https://steamcommunity.com/tradeoffer/new/?partner=12&token=12345678';
const auth={contexts:{440:{trade_permissions:'FULL'}}};
function check({give=[item('1')], receive=[item('2')], own=[item('1')], other=[item('2')], u=url, details=[auth,auth]}={}) {
  return preflight({partner:{accountid:12},_token:'12345678',itemsToGive:give,itemsToReceive:receive},u,own,other,details);
}
test('accepts a valid bilateral exchange', async()=>assert.equal((await check()).checkedReceive,1));
test('rejects repeated asset IDs even with one valid inventory entry',()=>assert.rejects(check({give:[item('1'),item('1')]})));
test('rejects amount exceeding inventory',()=>assert.rejects(check({give:[item('1',{amount:2})]})));
test('rejects duplicate inventory evidence for selected asset',()=>assert.rejects(check({own:[item('1'),item('1')]})));
test('rejects false app/context on outgoing selected asset',()=>assert.rejects(check({give:[item('1',{appid:730})]})));
test('rejects duplicate query fields',()=>assert.rejects(check({u:url+'&partner=13'})));
test('rejects credentials embedded in trade URL',()=>assert.rejects(check({u:url.replace('https://','https://other@')})));
test('rejects a vacuous empty trade',()=>assert.rejects(check({give:[],receive:[]})));
test('rejects zero, unsafe or malformed selected amount',async()=>{
  for(const amount of [0,1.5,Number.MAX_SAFE_INTEGER+1,'01',true]) await assert.rejects(check({give:[item('1',{amount})]}));
});
test('rejects read-only sender permission for a bilateral trade',()=>assert.rejects(check({details:[{contexts:{440:{trade_permissions:'SENDONLY'}}},auth]})));
test('rejects empty query token',()=>assert.rejects(check({u:url.replace('12345678','')})));
