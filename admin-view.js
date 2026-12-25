'use strict';

// English rendering of the deployed bot's Telegram admin status view.
// This function is pure; it does not send messages or connect to Telegram.
function adminText(snapshot) {
  const s = snapshot || {};
  const number = n => Number.isFinite(n) ? n : 'unknown';
  const ref = n => Number.isFinite(n) ? (n / 9).toFixed(2) : 'unknown';
  const phase = ({buying: 'buying', selling: 'selling', withdraw: 'withdrawal'})[s.phase] || 'offer';
  const queue = s.busy === false ? 'Available' : s.busy ? 'Busy (' + phase + ')' : 'unknown';
  const sign = Number.isFinite(s.profit) && s.profit >= 0 ? '+' : '';
  return [
    'Steam: ' + (s.steam === true ? 'Online' : s.steam === false ? 'Offline' : 'unknown'),
    'Inventory keys: ' + number(s.keys),
    'Metal: ' + ref(s.scrap) + ' ref (' + number(s.refs) + ' refined, ' + number(s.recs) + ' reclaimed, ' + number(s.scraps) + ' scrap)',
    'Offer queue: ' + queue,
    '',
    'Historical totals:',
    'Completed cycles: ' + number(s.cycles) + ' (keys: ' + number(s.soldKeys) + ')',
    'Realized profit: ' + sign + ref(s.profit) + ' ref'
  ].join('\n');
}
module.exports = { adminText };
