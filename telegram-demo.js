'use strict';
const { adminText } = require('./admin-view');

const fixture = Object.freeze({
  steam:false, keys:0, scrap:13, refs:1, recs:1, scraps:1,
  busy:false, cycles:0, soldKeys:0, profit:0
});
const statusOptions = {
  inline_keyboard: [[{ text:'Refresh status', callback_data:'refresh' }, { text:'About demo', callback_data:'about' }]]
};
const statusMessage = () => 'OFFLINE DEMO — SYNTHETIC DATA ONLY\n\n' + adminText(fixture);
const aboutMessage = 'This is an offline portfolio sample. All inventory and trade information is synthetic. The bot has no access to Steam and cannot send, accept, or cancel trades.';

function allowed(chat, user, allowedChatId) {
  return chat?.type === 'private' && String(chat.id) === allowedChatId && String(user?.id) === allowedChatId;
}

function createHandler({ allowedChatId, call }) {
  if (!/^[1-9]\d*$/.test(allowedChatId)) throw new Error('Set TELEGRAM_ALLOWED_CHAT_ID to your own private chat ID.');
  if (typeof call !== 'function') throw new TypeError('A Telegram transport is required.');
  const send = (text) => call('sendMessage', { chat_id: allowedChatId, text, reply_markup: statusOptions });

  return async (update) => {
    const message = update.message;
    if (message && allowed(message.chat, message.from, allowedChatId)) {
      const command = (message.text || '').trim().split(/\s+/)[0];
      if (command === '/start' || command === '/status') return send(statusMessage());
      if (command === '/help') return send(aboutMessage);
    }
    const query = update.callback_query;
    if (!query || !allowed(query.message?.chat, query.from, allowedChatId)) return;
    await call('answerCallbackQuery', { callback_query_id: query.id });
    if (query.data === 'refresh') return send(statusMessage());
    if (query.data === 'about') return send(aboutMessage);
  };
}

function createTransport(token, fetcher = globalThis.fetch) {
  // Validate shape only; never include a token or request URL in error messages.
  if (!/^\d{6,15}:[A-Za-z0-9_-]{20,150}$/.test(token || '')) {
    throw new Error('Set TELEGRAM_BOT_TOKEN to a valid bot token.');
  }
  const methods = new Set(['getUpdates','sendMessage','answerCallbackQuery']);
  return async (method, data) => {
    if (!methods.has(method)) throw new Error('Unsupported Telegram action.');
    let response, body;
    try {
      response = await fetcher('https://api.telegram.org/bot' + token + '/' + method, {
        method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify(data),
        signal:AbortSignal.timeout(35_000)
      });
      body = await response.json();
    } catch {
      throw new Error('Telegram transport unavailable.');
    }
    if (!response.ok || !body?.ok) throw new Error('Telegram returned an error.');
    return body.result;
  };
}

async function poll({call, handle, sleep = ms => new Promise(resolve => setTimeout(resolve, ms)), shouldStop = () => false}) {
  let offset = 0;
  let failureDelay = 1000;
  while (!shouldStop()) {
    try {
      const updates = await call('getUpdates', {offset, timeout:25, allowed_updates:['message','callback_query']});
      if (!Array.isArray(updates)) throw new Error('Unexpected Telegram response.');
      for (const update of updates) {
        if (!Number.isSafeInteger(update?.update_id) || update.update_id < offset) continue;
        await handle(update);
        offset = update.update_id + 1;
      }
      failureDelay = 1000;
    } catch {
      // Throttles transient failures without exposing token, chat or message data.
      await sleep(failureDelay);
      failureDelay = Math.min(failureDelay * 2, 30000);
    }
  }
}

async function main() {
  const transport = createTransport(process.env.TELEGRAM_BOT_TOKEN);
  const handler = createHandler({allowedChatId:process.env.TELEGRAM_ALLOWED_CHAT_ID || '',call:transport});
  let stop = false;
  process.once('SIGINT', () => { stop = true; });
  process.once('SIGTERM', () => { stop = true; });
  console.log('Read-only Telegram demo started. Press Ctrl+C to stop.');
  await poll({call:transport,handle:handler,shouldStop:() => stop});
}

if (require.main === module) {
  main().catch(() => { console.error('Telegram demo could not start. Check the local environment settings.'); process.exitCode=1; });
}
module.exports = { createHandler, createTransport, poll };
