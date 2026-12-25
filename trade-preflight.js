module.exports = async function checkTradeOffer(offer, tradeUrl, ownItems, theirItems, details) {
  const url = new URL(tradeUrl);
  const token = url.searchParams.get('token');
  if (url.username || url.password || url.hash || url.searchParams.getAll('partner').length !== 1 || url.searchParams.getAll('token').length > 1 || url.origin !== 'https://steamcommunity.com' || !/^\/tradeoffer\/new\/?$/.test(url.pathname) ||
      url.searchParams.get('partner') !== String(offer.partner.accountid) ||
      (offer._token ?? null) !== token ||
      (token !== null && !/^[A-Za-z0-9_-]{8}$/.test(token))) throw Error('Invalid Steam trade URL');
  const tf2 = i => i && [440, '440'].includes(i.appid) && [2, '2'].includes(i.contextid);
  const idOf = i => {
    const raw = i?.assetid ?? i?.id;
    if (typeof raw !== 'string' && !(typeof raw === 'number' && Number.isSafeInteger(raw))) return null;
    const id = String(raw);
    return /^[1-9][0-9]{0,19}$/.test(id) ? id : null;
  };
  const amountOf = i => {
    const raw = i.amount === undefined ? 1 : i.amount;
    if (typeof raw !== 'number' && !(typeof raw === 'string' && /^[1-9][0-9]*$/.test(raw))) return null;
    const amount = Number(raw);
    return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
  };
  const available = (items, selected) => {
    if (!Array.isArray(items) || !Array.isArray(selected)) return false;
    const rows = new Map();
    for (const item of items) {
      if (!tf2(item)) continue;
      const id = idOf(item);
      if (!id) continue;
      rows.set(id, rows.has(id) ? null : item);
    }
    const seen = new Set();
    return selected.every(i => {
      if (!tf2(i)) return false;
      const id = idOf(i), entry = rows.get(id), qty = amountOf(i);
      if (!entry || seen.has(id) || ![1, '1', true].includes(entry.tradable) || !qty || qty > (amountOf(entry) ?? 0)) return false;
      seen.add(id);
      return true;
    });
  };
  if (!Array.isArray(offer.itemsToGive) || !Array.isArray(offer.itemsToReceive) ||
      offer.itemsToGive.length + offer.itemsToReceive.length === 0) throw Error('Invalid or empty TF2 trade');
  if (!available(ownItems,offer.itemsToGive) || !available(theirItems,offer.itemsToReceive))
    throw Error('Asset is not present in the current tradable TF2 inventory');
  const [me,them] = details || await new Promise((resolve,reject) => offer.getUserDetails((err,me,them) =>
    err ? reject(Error('Steam did not confirm access to the trade page: ' + (err.eresult || err.statusCode || 'unknown'))) : resolve([me,them])));
  const permissions = [me,them].map(side => side.contexts?.[440]?.trade_permissions);
  const allowed = (permission, gives, receives) => permission === 'FULL' ||
    (!receives && ['SENDONLY','SENDONLY_FULLINVENTORY'].includes(permission)) ||
    (!gives && permission === 'RECEIVEONLY');
  if (!allowed(permissions[0],offer.itemsToGive.length,offer.itemsToReceive.length) ||
      !allowed(permissions[1],offer.itemsToReceive.length,offer.itemsToGive.length)) throw Error('TF2 trade permissions: ' + permissions.map(p=>p || 'unknown').join('/'));
  return {partner:offer.partner.accountid, permissions, tradePageAccessible:true, tokenPresent:!!token,
    checkedGive:offer.itemsToGive.length, checkedReceive:offer.itemsToReceive.length, checkedAt:new Date().toISOString()};
};
