// F05: actual React SSR, actual TanStack cache, mocked hook lifecycle/HTTP.
// No browser, backend, credentials, filesystem services or inference access.
import assert from 'node:assert/strict';
import fs from 'node:fs';import vm from 'node:vm';import ts from 'typescript';
import React from 'react';import * as jsxRuntime from 'react/jsx-runtime';
import {renderToStaticMarkup} from 'react-dom/server';
import {QueryClient,QueryObserver} from '@tanstack/react-query';
const results=[];const flush=()=>new Promise(r=>setImmediate(r));
const load=(path,imports,globals={})=>{const {outputText}=ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}});const module={exports:{}};vm.runInNewContext(outputText,{module,exports:module.exports,require:n=>{assert.ok(n in imports,`Unexpected import ${n}`);return imports[n]},...globals},{filename:path});return module.exports};
const types=load('src/types/session.ts',{});
const review={decision:'accepted',reason:'accepted',contract_valid:true,simulated:true,artifact_review_state:'reviewed_accepted',artifact_identity:'a'.repeat(64),applies_to_current_artifact:true,canonical_version_id:'11',canonical_snapshot_hash:'b'.repeat(64)};
const session=(id='A',approved=true)=>({id,name:'Synthetic',projectId:'',status:'completed',runtimeState:'stopped',createdAt:'',updatedAt:'',startedAt:'',activeVersionId:approved?'11':'12',review:approved?review:null});
const clientStub={invalidateQueries:()=>{},cancelQueries:()=>{},setQueryData:()=>{}};
const icons=Object.fromEntries(['Play','Pause','RotateCw','Square','Settings','Activity','ArrowLeft','Undo','Redo','CheckCircle','Circle','XCircle','Layout','Server','Compass','FileText'].map(n=>[n,()=>null]));
const toolbar=load('src/features/workspace/components/TopToolbar.tsx',{
 react:{__esModule:true,default:React,...React},'react/jsx-runtime':jsxRuntime,
 '../../../types/session':types,'../../../components/ui/Badge':{Badge:({children})=>React.createElement('span',null,children)},
 '../../../components/ui/Button':{Button:({children,...p})=>React.createElement('button',p,children)},
 'lucide-react':icons,'../../../repositories/sessionRepository':{sessionRepository:{}},
 '@tanstack/react-query':{useQueryClient:()=>clientStub},'react-hot-toast':{__esModule:true,default:{error:()=>{}}},
 'react-router-dom':{useNavigate:()=>()=>{}},'../../../constants/routes':{ROUTES:{PRIVATE:{SESSIONS:'/synthetic'}}},
});
const markup=(s,pending=false)=>renderToStaticMarkup(React.createElement(toolbar.TopToolbar,{session:s,reviewPending:pending}));
async function test(name,fn){await fn();results.push({name,result:'PASS'})}
await test('REAL React SSR: reviewed A approved',()=>assert.match(markup(session()),/Supervisor approved/));
for(const [name,s,pending] of [
 ['changed B',session('A',false),false],['pending A',session(),true],
 ['wrong version',{...session(),activeVersionId:'12'},false],
 ['legacy unbound review',{...session(),review:{...review,applies_to_current_artifact:undefined}},false],
 ['malformed identity',{...session(),review:{...review,artifact_identity:'bad'}},false],
 ['rejected',{...session(),review:{...review,decision:'rejected',artifact_review_state:'reviewed_rejected'}},false],
 ['invalid',{...session(),review:{...review,decision:'failed',reason:'invalid_contract',contract_valid:false}},false],
 ])await test(`REAL React SSR: ${name} cannot display approval`,()=>assert.doesNotMatch(markup(s,pending),/Supervisor approved/));

await test('Actual repository/hook/TanStack: abort, refresh, reverse responses and session ownership',async()=>{
 const requests=[];const repository=load('src/repositories/sessionRepository.ts',{'../api/client':{apiClient:{get:(url,config)=>new Promise((resolve,reject)=>requests.push({url,signal:config.signal,resolve,reject}))}}}).sessionRepository;
 const client=new QueryClient({defaultOptions:{queries:{retry:false,gcTime:0}}});let latest;
 const observer=new QueryObserver(client,{queryKey:['sessions','A'],queryFn:({signal})=>repository.getSession('A',signal)});
 const unsubscribe=observer.subscribe(value=>{latest=value});await flush();
 const hooks=load('src/hooks/queries/useSessions.ts',{'@tanstack/react-query':{useQuery:()=>latest},'../../repositories/sessionRepository':{sessionRepository:repository},'../../constants/queryKeys':{QUERY_KEYS:{SESSIONS:'sessions'}}});
 requests[0].resolve({data:session()});await flush();await flush();assert.match(markup(hooks.useSession('A').data),/Supervisor approved/);
 void client.invalidateQueries({queryKey:['sessions','A']});await flush();const old=requests.at(-1);
 assert.equal(hooks.useSession('A').data.review,null);await client.cancelQueries({queryKey:['sessions','A']});assert.equal(old.signal.aborted,true);
 client.setQueryData(['sessions','A'],{...session(),review:null});void client.invalidateQueries({queryKey:['sessions','A']});await flush();
 requests.at(-1).resolve({data:session('A',false)});await flush();await flush();old.resolve({data:session()});await flush();await flush();
 assert.equal(hooks.useSession('A').data.activeVersionId,'12');assert.equal(hooks.useSession('A').data.review,null);
 assert.equal(hooks.useSession('B').data,undefined);
 void client.invalidateQueries({queryKey:['sessions','A']});await flush();requests.at(-1).reject(Error('Synthetic HTTP failure'));await flush();await flush();
 assert.equal(hooks.useSession('A').data.review,null);unsubscribe();client.clear();
});

const equalDeps=(a,b)=>a&&b&&a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));
const children=n=>[n?.props?.children].flat(Infinity);const text=n=>typeof n==='string'?n:children(n).filter(Boolean).map(text).join(' ');
const find=(node,fn)=>{if(!node||typeof node!=='object')return null;if(fn(node))return node;for(const c of children(node)){const found=find(c,fn);if(found)return found}return null};
function harness(path,imports,initial){
 let cursor=0,pending=[],dirty=false,mounted=true,props=initial,tree,lateWrites=0;const slots=[],effects=[],intervals=new Map();let timer=0;
 const memo=(fn,deps)=>{const i=cursor++;if(!equalDeps(slots[i]?.deps,deps))slots[i]={deps,value:fn()};return slots[i].value};
 const react={useState(value){const i=cursor++;if(!(i in slots))slots[i]=value;return [slots[i],next=>{if(!mounted){lateWrites++;return}const v=typeof next==='function'?next(slots[i]):next;if(!Object.is(v,slots[i])){slots[i]=v;dirty=true}}]},useRef(value){const i=cursor++;return slots[i]||(slots[i]={current:value})},useCallback:(fn,deps)=>memo(()=>fn,deps),useEffect(fn,deps){const i=cursor++;if(!equalDeps(effects[i]?.deps,deps))pending.push({i,fn,deps})}};
 const jsx=(type,props)=>({type,props:props||{}});
 const component=Object.values(load(path,{react:{__esModule:true,default:react,...react},'react/jsx-runtime':{jsx,jsxs:jsx,Fragment:'Fragment'},...imports},
   {AbortController,console:{error:()=>{}},setInterval:fn=>{intervals.set(++timer,fn);return timer},clearInterval:id=>intervals.delete(id),setTimeout:()=>++timer,clearTimeout:()=>{}}))[0];
 const render=next=>{if(next)props=next;cursor=0;pending=[];dirty=false;tree=component(props);for(const e of pending){effects[e.i]?.cleanup?.();effects[e.i]={...e,cleanup:e.fn()}}};
 const settle=async()=>{for(let n=0;n<12;n++){await flush();if(dirty)render();else break}};
 render();
 return {render:async next=>{render(next);await settle()},settle,tree:()=>tree,text:()=>text(tree),
  call:async(label)=>{const button=find(tree,n=>n.type==='Button'&&text(n).includes(label));assert.ok(button,`Missing button ${label}`);void button.props.onClick();await settle()},
  poll:async()=>{for(const fn of intervals.values())void fn();await settle()},
  unmount(){mounted=false;for(const e of effects)e?.cleanup?.()},lateWrites:()=>lateWrites};
}
function planner(){
 const requests=[],executions=[],events=[];let completed=0;
 const callback=()=>{completed++};const props={sessionId:'A',onReturnToIDE:()=>{},onGenerationComplete:callback};
 const f=harness('src/features/workspace/components/PlanningWorkspace.tsx',{
  'lucide-react':icons,'../../../components/ui/Button':{Button:'Button'},
  '../../../repositories/plannerRepository':{plannerRepository:{getPlanStatus:(id,signal)=>new Promise((resolve,reject)=>requests.push({id,signal,resolve,reject}))}},
  '../../../repositories/executionRepository':{executionRepository:{startExecution:id=>new Promise(resolve=>executions.push({id,resolve}))}},
  '../hooks/useRuntimeEvents':{useRuntimeEvents:()=>events},'../../../types/session':types,
  'react-hot-toast':{__esModule:true,default:{success:()=>{},error:()=>{}}},
 },props);
 return {...f,requests,executions,props,completed:()=>completed,respond:async(row,value)=>{row.resolve(value);await f.settle()}};
}
const ready={status:'validated',session_status:'developer_review',has_active_version:true};
await test('Mock hook lifecycle: planner requires bound current review after successful execution RPC',async()=>{
 const f=planner();await f.respond(f.requests[0],ready);await f.call('Start Generation');await f.respond(f.executions[0],{status:'success'});assert.equal(f.completed(),0);
 await f.respond(f.requests.at(-1),{status:'completed',session_status:'completed',has_active_version:true,activeVersionId:'11',review});assert.equal(f.completed(),1);f.unmount();
});
await test('Mock hook lifecycle: planner rejects historical accepted response',async()=>{
 const f=planner();await f.respond(f.requests[0],ready);await f.call('Start Generation');await f.respond(f.executions[0],{status:'success'});
 await f.respond(f.requests.at(-1),{status:'completed',session_status:'completed',has_active_version:true,review:{decision:'accepted',contract_valid:true}});
 assert.equal(f.completed(),0);assert.match(f.text(),/approval is unverified/);f.unmount();
});
await test('Mock hook lifecycle: session navigation and unmount ignore obsolete status',async()=>{
 const f=planner(),old=f.requests[0];await f.render({...f.props,sessionId:'B'});assert.equal(old.signal.aborted,true);
 await f.respond(f.requests.at(-1),ready);await f.respond(old,{status:'completed',session_status:'completed',activeVersionId:'11',review});assert.equal(f.completed(),0);
 const pending=f.requests.at(-1);f.unmount();await f.respond(pending,{status:'completed',activeVersionId:'11',review});assert.equal(f.lateWrites(),0);
});
await test('Mock hook lifecycle: reverse current-session status cannot restore obsolete acceptance',async()=>{
 const f=planner();await f.respond(f.requests[0],ready);await f.call('Start Generation');await f.respond(f.executions[0],{status:'success'});const old=f.requests.at(-1);
 await f.poll();assert.equal(old.signal.aborted,true);await f.respond(f.requests.at(-1),{status:'completed',session_status:'completed',review:null});
 await f.respond(old,{status:'completed',session_status:'completed',activeVersionId:'11',review});assert.equal(f.completed(),0);f.unmount();
});
await test('Mock hook lifecycle: callback refresh does not discard current execution outcome',async()=>{
 const f=planner();await f.respond(f.requests[0],ready);await f.call('Start Generation');let currentCompleted=0;
 await f.render({...f.props,onGenerationComplete:()=>{currentCompleted++}});await f.respond(f.executions[0],{status:'success'});
 await f.respond(f.requests.at(-1),{status:'completed',session_status:'completed',has_active_version:true,activeVersionId:'11',review});assert.equal(currentCompleted,1);f.unmount();
});
await test('Mock hook lifecycle: F03 persistence failure stays a failure',async()=>{
 const f=planner();await f.respond(f.requests[0],ready);await f.call('Start Generation');await f.respond(f.executions[0],{status:'error',error:'Canonical artifact persistence failed; generation did not complete.'});
 assert.equal(f.completed(),0);assert.match(f.text(),/Canonical artifact persistence failed/);f.unmount();
});
await test('Mock hook lifecycle: historical plan completion cannot override failed session',async()=>{
 const f=planner();await f.respond(f.requests[0],ready);await f.call('Start Generation');await f.respond(f.executions[0],{status:'success'});
 await f.respond(f.requests.at(-1),{status:'completed',session_status:'failed',has_active_version:true,activeVersionId:'11',review});
 assert.equal(f.completed(),0);assert.match(f.text(),/generation failed on the server/);f.unmount();
});

function builder(){
 let cache=session(),fetchStatus='idle',store={selectedNodeIds:[],hoveredNodeId:null},storeWrites=0;const requests=[],calls=[];
 const queryClient={getQueryState:()=>({status:'success',fetchStatus}),getQueryData:()=>cache,
  cancelQueries:()=>{calls.push('cancel');return Promise.resolve()},setQueryData:(_key,update)=>{calls.push('clear');cache=update(cache)},
  invalidateQueries:()=>{calls.push('invalidate');fetchStatus='fetching';return Promise.resolve()}};
 const children=Object.fromEntries(['TopToolbar','FileExplorer','EditorArea','BottomPanelArea','PreviewPanel','AIAssistantPanel','PlanningWorkspace','ActivityBar','SourceControlPanel','InspectorPanel'].map(n=>[`./components/${n}`,{[n]:n}]));
 const f=harness('src/features/workspace/BuilderWorkspace.tsx',{
  ...children,'@tanstack/react-query':{useQueryClient:()=>queryClient},
  '../../stores/builderStore':{useBuilderStore:{setState:next=>{storeWrites++;store={...store,...(typeof next==='function'?next(store):next)}}}},
  '../../repositories/workspaceRepository':{workspaceRepository:{getComposition:()=>new Promise(resolve=>requests.push({resolve})),undoComposition:async()=>{},redoComposition:async()=>{}}},
  '../../constants/queryKeys':{QUERY_KEYS:{SESSIONS:'sessions'}},'react-hot-toast':{__esModule:true,default:{error:()=>{},success:()=>{}}},'./IDEWorkspace.css':{},
 },{session:cache});
 return {...f,calls,requests,top:()=>find(f.tree(),n=>n.type==='TopToolbar').props,
  inspector:()=>find(f.tree(),n=>n.type==='InspectorPanel').props,
  respond:async(row)=>{row.resolve({layout_data:{},component_tree_data:{},theme_data:{}});await f.settle()},
  confirm:async(value)=>{cache=value;fetchStatus='idle';await f.render({session:value})},writes:()=>storeWrites};
}
await test('Mock hook lifecycle: mutation clears query approval before awaiting and requires confirmed refresh',async()=>{
 const f=builder();await f.respond(f.requests[0]);assert.equal(f.top().reviewPending,false);
 const op=f.inspector().onMutationStart();await f.settle();assert.deepEqual(f.calls.slice(0,2),['cancel','clear']);assert.equal(f.top().reviewPending,true);
 f.inspector().onMutationSuccess(op);await f.settle();assert.equal(f.top().reviewPending,true);
 await f.confirm(session('A',false));assert.equal(f.top().session.review,null);f.unmount();
});
await test('Mock hook lifecycle: failed mutation cannot restore old prop approval until fresh A is confirmed',async()=>{
 const f=builder();await f.respond(f.requests[0]);const op=f.inspector().onMutationStart();await f.settle();
 f.inspector().onMutationError(Error('Synthetic'),op);await f.settle();assert.equal(f.top().reviewPending,true);
 await f.confirm({...session(),review:{...review}});assert.equal(f.top().reviewPending,false);f.unmount();
});
await test('Mock hook lifecycle: unmount discards pending composition updates',async()=>{
 const f=builder(),pending=f.requests[0];f.unmount();const count=f.writes();await f.respond(pending);assert.equal(f.lateWrites(),0);assert.equal(f.writes(),count);
});

const output={kind:'Actual React server rendering + actual TanStack cache/HTTP promises; explicitly mocked component hook lifecycle; browser not executed',results,total:results.length,passed:results.length,real_backend_calls:0,real_inference_calls:0};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(output,null,2));
console.log(JSON.stringify({tests:results.length,passed:results.length,kind:output.kind}));
