'use strict';
const { funds, payment } = require('./inventory');
const { adminText } = require('./admin-view');
const checkTradeOffer = require('./trade-preflight');
const item = (id, name) => ({assetid: id, appid: 440, contextid: '2', market_hash_name: name, tradable: 1, amount: 1});
async function main() {
  const inventory = [item('1', 'Refined Metal'), item('2', 'Reclaimed Metal'), item('3', 'Scrap Metal')];
  const balance = funds(inventory);
  const selected = payment(inventory, 12);
  const received = [item('4', 'Example TF2 item')];
  const permission = {contexts: {440: {trade_permissions:'FULL'}}};
  const offer = {partner:{accountid:12},itemsToGive:selected,itemsToReceive:received};
  const preflight = await checkTradeOffer(offer, 'https://steamcommunity.com/tradeoffer/new/?partner=12', inventory, received, [permission,permission]);
  console.log('OFFLINE DEMO — SYNTHETIC DATA ONLY');
  console.log(adminText({...balance, refs:1,recs:1,scraps:1,steam:false,busy:false,cycles:0,soldKeys:0,profit:0}));
  console.log('Exact simulated payment: 12 scrap ('+ selected.length +' assets)');
  console.log('Trade preflight: passed ('+preflight.checkedGive+' outgoing, '+preflight.checkedReceive+' incoming)');
  console.log('No live trade or network call was performed.');
}
main().catch(err => { console.error(err.message); process.exitCode=1; });
