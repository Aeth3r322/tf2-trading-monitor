const {test}=require('node:test');
const assert=require('node:assert/strict');
const {funds,payment}=require('./inventory');
const {adminText}=require('./admin-view');
const metal=(id,name,extra={})=>({assetid:id,appid:440,contextid:'2',market_hash_name:name,amount:1,tradable:1,...extra});
const ref=metal('1','Refined Metal'), rec=metal('2','Reclaimed Metal'), scrap=metal('3','Scrap Metal');
test('denominations and keys tally in integer scrap',()=>assert.deepEqual(funds([ref,rec,scrap,metal('4','Mann Co. Supply Crate Key'),metal('5','Refined Metal',{appid:730})]),{keys:1,scrap:13}));
test('selects exact payment',()=>assert.deepEqual(payment([scrap,rec,ref],12),[ref,rec]));
test('rejects incomplete payment or untradable metal',()=>assert.equal(payment([ref,{...rec,tradable:0}],12),null));
test('does not select repeated asset ID',()=>assert.equal(payment([ref,ref],18),null));
test('rejects invalid amount',()=>assert.equal(payment([ref],-1),null));
test('renders English dashboard and unavailable values',()=>{
  const text=adminText({steam:false,scrap:9,busy:true,phase:'selling'});
  assert.match(text,/Steam: Offline/);
  assert.match(text,/Metal: 1.00 ref/);
  assert.match(text,/Busy \(selling\)/);
  assert.match(text,/Realized profit: unknown/);
});
