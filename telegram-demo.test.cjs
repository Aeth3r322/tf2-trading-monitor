const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHandler, createTransport, poll } = require('./telegram-demo');
const fakeChat = '12';
const fakeUser = {id:12};
const fixtureToken = ['123456','synthetic_test_token_only_123456789'].join(':');
const message = (text, chat={id:12,type:'private'},from=fakeUser) => ({message:{text,chat,from}});
const query = (data, id=12) => ({callback_query:{id:'fixture',data,from:{id},message:{chat:{id,type:'private'}}}});
function setup() {
  const calls = [];
  const handle = createHandler({allowedChatId:fakeChat,call:async (...args)=>calls.push(args)});
  return {calls,handle};
}
test('allowed user gets English fixture status and refresh button', async()=>{
  const {calls,handle}=setup();
  await handle(message('/start'));
  await handle(message('/status'));
  assert.equal(calls.length,2);
  assert.equal(calls[0][0],'sendMessage');
  assert.match(calls[0][1].text,/SYNTHETIC DATA ONLY/);
  assert.match(calls[0][1].text,/Steam: Offline/);
  assert.equal(calls[0][1].reply_markup.inline_keyboard[0][0].text,'Refresh status');
});
test('other users and group chats are ignored', async()=>{
  const {calls,handle}=setup();
  await handle(message('/status',{id:13,type:'private'},{id:13}));
  await handle(message('/status',{id:12,type:'group'}));
  await handle(message('/status',{id:12,type:'private'},{id:13}));
  await handle(query('refresh',13));
  assert.equal(calls.length,0);
});
test('buttons provide status or explanation, never trade actions', async()=>{
  const {calls,handle}=setup();
  await handle(query('refresh'));
  await handle(query('about'));
  await handle(query('withdraw'));
  assert.deepEqual(calls.map(x=>x[0]),['answerCallbackQuery','sendMessage','answerCallbackQuery','sendMessage','answerCallbackQuery']);
  assert.match(calls[3][1].text,/cannot send, accept, or cancel trades/);
});
test('malformed configuration is rejected', ()=>{
  assert.throws(()=>createTransport(''));
  assert.throws(()=>createHandler({allowedChatId:'bad',call:()=>{}}));
});
test('mock transport handles JSON; only safe allowlisted methods',async()=>{
  let called=0;
  const call=createTransport(fixtureToken,async(url,opts)=>{
    called++;
    assert.ok(url.endsWith('/sendMessage'));
    assert.equal(opts.method,'POST');
    assert.deepEqual(JSON.parse(opts.body),{text:'Fixture'});
    return {ok:true,json:async()=>({ok:true,result:'success'})};
  });
  assert.equal(await call('sendMessage',{text:'Fixture'}),'success');
  await assert.rejects(call('unsupported',{}),/Unsupported/);
  assert.equal(called,1);
});
test('transport errors avoid leaking sensitive URL details',async()=>{
  const call=createTransport(fixtureToken,async(url)=>{throw Error(url)});
  await assert.rejects(call('getUpdates',{}),err=>err.message==='Telegram transport unavailable.'&&!err.message.includes(fixtureToken));
});
test('polling resumes at next offset and backs off after failure',async()=>{
  const offsets=[], delays=[], handled=[];
  let attempts=0;
  await poll({
    call:async(method,data)=>{
      offsets.push(data.offset); attempts++;
      if (attempts===1) throw Error('mock failure');
      return attempts===2?[{update_id:42},{update_id:42},{update_id:43}]:[];
    },
    handle:async update=>handled.push(update.update_id),
    sleep:async delay=>delays.push(delay),
    shouldStop:()=>attempts>=3
  });
  assert.deepEqual(offsets,[0,0,44]);
  assert.deepEqual(handled,[42,43]);
  assert.deepEqual(delays,[1000]);
});
