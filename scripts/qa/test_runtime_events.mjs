import assert from 'node:assert/strict';
// Actual hook, synthetic React hook renderer + deferred HTTP/store mocks. No live backend.
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {runScenarios} from './runtime_history_scenarios.mjs';
const source=ts.transpileModule(fs.readFileSync('src/features/workspace/hooks/useRuntimeEvents.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
const same=(a,b)=>a&&b&&a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));
async function createFixture(){
 let slots=[],effects=[],pending=[],cursor=0,mounted=true,session=null,dirty=false,value=[],status=null,late=0;
 const requests=[],transport={connected:true,recentEvents:[]};
 const memo=(fn,deps)=>{const i=cursor++;if(!same(slots[i]?.deps,deps))slots[i]={deps,value:fn()};return slots[i].value};
 const schedule=(kind,fn,deps)=>{const i=cursor++;if(!same(effects[i]?.deps,deps))pending.push({i,kind,fn,deps})};
 const React={useState(initial){const i=cursor++;if(!(i in slots))slots[i]=initial;return[slots[i],next=>{if(!mounted)late++;slots[i]=typeof next==='function'?next(slots[i]):next;dirty=true}]},useRef(initial){const i=cursor++;return slots[i]||(slots[i]={current:initial})},useMemo:memo,useEffect:(fn,deps)=>schedule('passive',fn,deps),useLayoutEffect:(fn,deps)=>schedule('layout',fn,deps)};
 const module={exports:{}}; const onStatus=s=>{status=s};
 const fixture={handler:null,requests,events:()=>Array.from(value),status:()=>status,lateWrites:()=>late};
 vm.runInNewContext(source,{module,exports:module.exports,AbortController,console,Date,Set,Map,Math,Number,Error,
 require(name){if(name==='react')return React;if(name.endsWith('/api/client'))return{apiClient:{get:(url,options)=>new Promise((resolve,reject)=>{const r={url,...options,resolve:data=>resolve({data}),reject};requests.push(r);if(fixture.handler)queueMicrotask(()=>{try{r.resolve(fixture.handler(r))}catch(e){reject(e)}})})}};if(name.endsWith('/stores/webSocketStore'))return{useWebSocketStore:s=>s(transport)};throw Error(name)}});
 const render=()=>{cursor=0;pending=[];dirty=false;value=module.exports.useRuntimeEvents(session,onStatus);for(const kind of ['layout','passive'])for(const e of pending.filter(x=>x.kind===kind)){effects[e.i]?.cleanup?.();effects[e.i]={...e,cleanup:e.fn()}}};
 const flush=async()=>{for(let i=0;i<30;i++){await new Promise(r=>setImmediate(r));if(mounted&&session&&dirty)render()}};
 Object.assign(fixture,{async render(s){session=s;render();await flush()},async respond(i,data){requests[i].resolve(data);await flush()},async reject(i){requests[i].reject(Error('synthetic obsolete failure'));await flush()},async ws(events,s){transport.recentEvents=events.map(e=>({type:'RUNTIME_EVENT',timestamp:0,payload:{id:e.id,sessionId:s,message:e.message}}));render();await flush()},async setConnected(v){transport.connected=v;render();await flush()},async reconnect(){await fixture.setConnected(false);await fixture.setConnected(true)},async unmount(){if(!mounted)return;for(const e of effects)e?.cleanup?.();mounted=false;await flush()}});
 return fixture;
}
const results=await runScenarios(createFixture);
console.log(JSON.stringify({evidence:'Node VM synthetic hook renderer; actual hook with mocked HTTP/store',count:results.length,results},null,2));

// Actual store; all socket, timer, browser and Zustand boundaries are local fakes.
function createSocketFixture() {
 const sockets = [], timers = new Map(); let state, nextTimer = 0;
 class FakeSocket {
  static CONNECTING = 0; static OPEN = 1; static CLOSING = 2; static CLOSED = 3;
  readyState = FakeSocket.CONNECTING; closeCalls = 0;
  constructor(url) { this.url = url; sockets.push(this); }
  open() { this.readyState = FakeSocket.OPEN; this.onopen(); }
  close() { this.closeCalls++; this.readyState = FakeSocket.CLOSING; }
  deliverClose() { this.readyState = FakeSocket.CLOSED; this.onclose(); }
  send() { throw Error('Unexpected authentication/send in socket fixture'); }
 }
 const module = { exports: {} };
 const compiled = ts.transpileModule(fs.readFileSync('src/stores/webSocketStore.ts', 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
 vm.runInNewContext(compiled, { module, exports: module.exports, WebSocket: FakeSocket,
  window: { location: { protocol: 'http:', host: 'mock.invalid' } },
  localStorage: { getItem: () => null },
  setTimeout(fn, delay) { const id = ++nextTimer; timers.set(id, { fn, delay }); return id; },
  clearTimeout(id) { timers.delete(id); },
  require(name) {
   assert.equal(name, 'zustand');
   return { create(init) {
    const set = update => { state = { ...state, ...(typeof update === 'function' ? update(state) : update) }; };
    state = init(set, () => state); return { getState: () => state };
   } };
  },
 });
 return { sockets, timers, get: () => state, FakeSocket,
  fireTimer() { assert.equal(timers.size, 1); const [id, timer] = [...timers][0]; timers.delete(id); timer.fn(); } };
}
const socketResults = [];
function socketTest(name, run) { run(); socketResults.push(name); console.log(`PASS ${name}`); }
socketTest('Current socket close retains the existing single 3000ms retry', () => {
 const f = createSocketFixture(); f.get().connect(); f.sockets[0].open(); f.sockets[0].deliverClose();
 assert.equal(f.get().connected, false); assert.equal(f.get().ws, null);
 assert.equal(f.timers.size, 1); assert.equal([...f.timers.values()][0].delay, 3000);
 f.fireTimer(); assert.equal(f.sockets.length, 2); f.sockets[1].open();
 assert.equal(f.get().connected, true); assert.equal(f.get().ws, f.sockets[1]); assert.equal(f.timers.size, 0);
});
socketTest('Intentional disconnect closes its socket and suppresses late-close retry', () => {
 const f = createSocketFixture(); f.get().connect(); f.sockets[0].open(); f.get().disconnect();
 assert.equal(f.sockets[0].closeCalls, 1); assert.equal(f.get().ws, null); assert.equal(f.get().connected, false);
 f.sockets[0].deliverClose(); assert.equal(f.timers.size, 0);
 const pending = createSocketFixture(); pending.get().connect(); pending.sockets[0].deliverClose();
 assert.equal(pending.timers.size, 1); pending.get().disconnect(); assert.equal(pending.timers.size, 0);
});
for (const status of ['CLOSING', 'CLOSED']) {
 socketTest(`Late close from replaced ${status} socket cannot clear its open replacement`, () => {
  const f = createSocketFixture(); f.get().connect(); const old = f.sockets[0]; old.open();
  old.readyState = f.FakeSocket[status]; f.get().connect();
  assert.equal(f.sockets.length, 2); const replacement = f.sockets[1]; replacement.open();
  assert.equal(f.get().ws, replacement); assert.equal(f.get().connected, true);
  old.deliverClose();
  assert.equal(f.get().ws, replacement, 'obsolete close must retain replacement ownership');
  assert.equal(f.get().connected, true); assert.equal(f.timers.size, 0);
 });
}
console.log(JSON.stringify({ evidence: 'actual store with fake sockets, timers, browser globals and Zustand', count: socketResults.length, results: socketResults }));
