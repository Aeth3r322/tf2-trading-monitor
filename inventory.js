'use strict';

// Adapted from the inventory helpers in the deployed TF2 bot v2.
// All values are represented as integer scrap, not floating-point refined metal.
const keyName = 'Mann Co. Supply Crate Key';
const key = i => Number(i.appid) === 440 && String(i.contextid) === '2' &&
  (i.market_hash_name || i.name) === keyName &&
  /^\d+$/.test(i.assetid || i.id) && Number(i.amount ?? 1) === 1;

function metal(i) {
  return Number(i.appid) === 440 && String(i.contextid) === '2'
    ? ({'Refined Metal': 9, 'Reclaimed Metal': 3, 'Scrap Metal': 1}[i.market_hash_name || i.name] || 0)
    : 0;
}

function funds(items) {
  return { keys: items.filter(key).length, scrap: items.reduce((n, i) => n + metal(i), 0) };
}

function payment(items, amount) {
  if (!Number.isSafeInteger(amount) || amount < 0) return null;
  const result = [];
  const seen = new Set();
  for (const value of [9, 3, 1]) {
    for (const i of items) {
      const id = String(i.assetid ?? i.id ?? '');
      if (!/^[1-9]\d*$/.test(id) || seen.has(id)) continue;
      if (amount >= value && Number(i.tradable) === 1 && metal(i) === value) {
        result.push(i);
        seen.add(id);
        amount -= value;
      }
    }
  }
  return amount ? null : result;
}
module.exports = { key, metal, funds, payment };
