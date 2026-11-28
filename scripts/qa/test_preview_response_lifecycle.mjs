// F06 only: current component/repository/client with deferred synthetic transport.
// No browser, backend, credentials, runtime process or business-record access.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const load = (path, imports, globals = {}) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(path, 'utf8'), { compilerOptions: {
    module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  } });
  const module = { exports: {} };
  vm.runInNewContext(outputText, { module, exports: module.exports, ...globals,
    require(name) { assert.ok(name in imports, `Unexpected import ${name}`); return imports[name]; },
  }, { filename: path });
  return module.exports;
};
const flush = () => new Promise(resolve => setImmediate(resolve));
const equalDeps = (a, b) => a && b && a.length === b.length && a.every((v, i) => Object.is(v, b[i]));
const children = node => [node?.props?.children].flat(Infinity);
function find(node, predicate) {
  if (!node || typeof node !== 'object') return null;
  if (predicate(node)) return node;
  for (const child of children(node)) { const match = find(child, predicate); if (match) return match; }
  return null;
}
const text = node => typeof node === 'string' ? node : children(node).filter(Boolean).map(text).join(' ');
const status = id => ({ previewUrl: `http://fixture.invalid/${id}`, status: 'running', health: 'healthy' });
const results = [];

function fixture() {
  let cursor = 0, pending = [], mounted = true, props, tree, frame, frameKey;
  const slots = [], effects = [], requests = [], mutations = [], listeners = new Set(), calls = [], timers = [];
  const stats = { lateWrites: 0, selected: null, hovered: null, reloads: 0, posts: [], errors: [], clearedIntervals: [] };
  const memo = (fn, deps) => {
    const i = cursor++;
    if (!equalDeps(slots[i]?.deps, deps)) slots[i] = { deps, value: fn() };
    return slots[i].value;
  };
  const React = {
    useState(initial) {
      const i = cursor++; if (!(i in slots)) slots[i] = initial;
      return [slots[i], next => { if (!mounted) stats.lateWrites++; slots[i] = typeof next === 'function' ? next(slots[i]) : next; }];
    },
    useRef(initial) { const i = cursor++; return slots[i] || (slots[i] = { current: initial }); },
    useMemo: memo,
    useCallback: (fn, deps) => memo(() => fn, deps),
    useEffect(fn, deps) { schedule('passive', fn, deps); },
    useLayoutEffect(fn, deps) { schedule('layout', fn, deps); },
  };
  function schedule(kind, fn, deps) {
    const i = cursor++;
    if (!equalDeps(effects[i]?.deps, deps)) pending.push({ i, kind, fn, deps });
  }
  const repository = {
    getPreviewStatus(id, signal) { return new Promise((resolve, reject) => requests.push({ id, signal, resolve, reject })); },
    mutateComposition(...args) { return new Promise((resolve, reject) => mutations.push({ args, resolve, reject })); },
  };
  const store = {
    selectedNodeIds: [], setSelectedNodes: value => { stats.selected = value; },
    setHoveredNode: value => { stats.hovered = value; },
  };
  const jsx = (type, props) => ({ type, props: props || {} });
  const { PreviewPanel } = load('src/features/workspace/components/PreviewPanel.tsx', {
    react: { __esModule: true, default: React, ...React },
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    'lucide-react': Object.fromEntries(['ExternalLink', 'RefreshCw', 'LayoutTemplate', 'Monitor', 'Tablet', 'Smartphone'].map(x => [x, x])),
    '../../../components/ui/Button': { Button: 'Button' }, '../../../components/ui/Badge': { Badge: 'Badge' },
    '../../../repositories/workspaceRepository': { workspaceRepository: repository },
    '../../../stores/builderStore': { useBuilderStore: selector => selector(store) },
    'react-hot-toast': { __esModule: true, default: Object.assign(() => {}, { error: (...args) => stats.errors.push(args) }) },
  }, { AbortController, URL, console, setInterval: fn => { timers.push(fn); return timers.length; }, clearInterval: id => stats.clearedIntervals.push(id),
    window: { addEventListener: (_, fn) => listeners.add(fn), removeEventListener: (_, fn) => listeners.delete(fn) },
  });
  function commit() {
    const iframe = find(tree, n => n.type === 'iframe');
    if (iframe) {
      if (!frame || frameKey !== iframe.props.src) {
        frame = { src: iframe.props.src, contentWindow: { postMessage: (...args) => stats.posts.push(args), location: { reload: () => stats.reloads++ } } };
        frameKey = iframe.props.src;
      }
      iframe.props.ref.current = frame;
    } else {
      if (frame) { for (const slot of slots) if (slot?.current === frame) slot.current = null; }
      frame = null; frameKey = null;
    }
    for (const kind of ['layout', 'passive']) for (const item of pending.filter(e => e.kind === kind)) {
      effects[item.i]?.cleanup?.();
      effects[item.i] = { ...item, cleanup: item.fn() };
    }
    pending = [];
  }
  function render(id, options = {}) {
    props = { session: { id, runtimeState: 'stopped' }, onMutationStart: () => 17,
      onMutationSuccess: id => calls.push(['success', id]), onMutationError: id => calls.push(['error', id]), ...options };
    cursor = 0; pending = []; tree = PreviewPanel(props); commit(); return tree;
  }
  return {
    render, requests, mutations, stats, calls,
    poll() { timers.at(-1)(); },
    refresh() { find(tree, n => n.props?.['aria-label'] === 'Refresh Preview').props.onClick(); },
    retry() { find(tree, n => n.type === 'Button' && text(n).includes('Retry Preview')).props.onClick(); },
    get tree() { return tree; }, get frame() { return frame; },
    rerender() { return render(props.session.id, props); },
    message(data, source = frame?.contentWindow, origin = 'http://fixture.invalid') { for (const fn of [...listeners]) fn({ data, source, origin }); },
    unmount() {
      mounted = false;
      for (const effect of effects.filter(Boolean)) effect.cleanup?.();
      for (const slot of slots) if (slot?.current === frame) slot.current = null;
      frame = null;
    },
  };
}
const iframeSrc = f => find(f.tree, n => n.type === 'iframe')?.props.src;

// Ignore late results even when a mocked transport deliberately ignores abort.
for (const lateFails of [false, true]) {
  const f = fixture(); f.render('A'); f.render('B');
  assert.equal(f.requests[0].signal.aborted, true);
  f.requests[1].resolve(status('B')); await flush(); f.rerender();
  if (lateFails) f.requests[0].reject(Error('obsolete A')); else f.requests[0].resolve(status('A'));
  await flush(); f.rerender();
  assert.equal(iframeSrc(f), status('B').previewUrl); assert.ok(!text(f.tree).includes('could not'));
  f.unmount(); results.push(`late A ${lateFails ? 'failure' : 'success'} cannot replace B`);
}
{
  const f = fixture(); f.render('A'); f.render('B');
  f.requests[0].reject(Error('obsolete A while B is pending')); await flush(); f.rerender();
  assert.ok(text(f.tree).includes('Loading preview status')); assert.equal(iframeSrc(f), undefined);
  f.requests[1].resolve(status('B')); await flush(); f.rerender();
  assert.equal(iframeSrc(f), status('B').previewUrl); f.unmount(); results.push('obsolete failure cannot clear current loading state');
}
{
  const f = fixture(); f.render('A'); f.render('B'); f.requests[1].reject(Error('current B'));
  await flush(); f.rerender(); f.requests[0].resolve(status('A')); await flush(); f.rerender();
  assert.ok(text(f.tree).includes('Preview status could not be loaded')); assert.equal(iframeSrc(f), undefined);
  f.retry(); f.requests[2].resolve(status('B-retry')); await flush(); f.rerender();
  assert.equal(iframeSrc(f), status('B-retry').previewUrl); f.unmount(); results.push('B failure survives late A; current retry recovers');
}
{
  const f = fixture(); f.render('A'); f.requests[0].resolve(status('A-initial')); await flush(); f.rerender();
  f.refresh(); f.refresh(); assert.equal(f.requests[1].signal.aborted, true);
  f.requests[2].resolve(status('A-latest')); await flush(); f.rerender();
  f.requests[1].resolve(status('A-older')); await flush(); f.rerender();
  assert.equal(iframeSrc(f), status('A-latest').previewUrl);
  f.render('B'); assert.equal(iframeSrc(f), undefined, 'session change removes preceding iframe before fetching B');
  assert.ok(text(f.tree).includes('Loading preview status')); f.unmount(); results.push('same-session latest request wins; session change hides old iframe');
}
{
  const f = fixture(); f.render('A'); f.render('B'); f.render('A');
  f.requests[2].resolve(status('A-return')); await flush(); f.rerender();
  f.requests[0].resolve(status('A-original')); f.requests[1].reject(Error('old B')); await flush(); f.rerender();
  assert.equal(iframeSrc(f), status('A-return').previewUrl); f.unmount(); results.push('A to B to A has a fresh ownership scope');
}
for (const rejects of [false, true]) {
  const f = fixture(); f.render('A'); f.unmount(); assert.equal(f.requests[0].signal.aborted, true);
  if (rejects) f.requests[0].reject(Error('obsolete unmounted request')); else f.requests[0].resolve(status('A'));
  await flush(); assert.equal(f.stats.lateWrites, 0); results.push(`unmount aborts and ignores pending ${rejects ? 'failure' : 'success'}`);
}
{
  const f = fixture(); f.render('A'); assert.ok(text(f.tree).includes('Loading preview status'));
  f.requests[0].resolve({ previewUrl: null, status: 'stopped', health: 'unknown' }); await flush(); f.rerender();
  assert.ok(text(f.tree).includes('Preview Unavailable')); f.unmount(); results.push('ordinary loading and empty state');
}
{
  const f = fixture(); f.render('A', { session: { id: 'A', runtimeState: 'running' } });
  f.poll(); assert.equal(f.requests.length, 2); assert.equal(f.requests[0].signal.aborted, true);
  f.requests[1].resolve(status('A-polled')); await flush(); f.rerender();
  f.requests[0].resolve(status('A-obsolete')); await flush(); f.rerender();
  assert.equal(iframeSrc(f), status('A-polled').previewUrl);
  f.unmount(); assert.ok(f.stats.clearedIntervals.includes(1)); results.push('normal running-session polling uses the same ownership guard and cleans up');
}
{
  const f = fixture(); f.render('A'); f.requests[0].resolve(status('A')); await flush(); f.rerender();
  const oldFrame = f.frame; const oldLoad = find(f.tree, n => n.type === 'iframe').props.onLoad;
  f.message({ type: 'ELEMENT_SELECTED', instanceId: 'inst_valid' }); assert.equal(f.stats.selected[0], 'inst_valid');
  f.stats.selected = null;
  f.message({ type: 'ELEMENT_SELECTED', instanceId: 'inst_invalid_source' }, {});
  f.message({ type: 'ELEMENT_SELECTED', instanceId: 'inst_invalid_origin' }, f.frame.contentWindow, 'http://other.invalid');
  assert.equal(f.stats.selected, null);
  f.message({ type: 'ELEMENT_RESIZED', instanceId: 'inst_valid', width: 800 }); assert.equal(f.mutations.length, 1);
  f.render('B'); f.requests[1].resolve(status('B')); await flush(); f.rerender();
  f.stats.hovered = 'current B'; f.stats.selected = null;
  oldLoad({ currentTarget: oldFrame });
  f.message({ type: 'ELEMENT_SELECTED', instanceId: 'inst_old' }, oldFrame.contentWindow);
  assert.equal(f.stats.hovered, 'current B'); assert.equal(f.stats.selected, null);
  f.mutations[0].reject(Error('obsolete resize')); await flush();
  assert.equal(f.calls.length, 0); assert.equal(f.stats.errors.length, 0); assert.equal(f.stats.reloads, 0);
  f.message({ type: 'ELEMENT_SELECTED', instanceId: 'inst_B' }); assert.equal(f.stats.selected[0], 'inst_B');
  f.message({ type: 'ELEMENT_RESIZED', instanceId: 'inst_B', width: 800 }); f.mutations[1].resolve(); await flush();
  assert.equal(f.calls[0][0], 'success'); f.unmount(); results.push('iframe source/origin/load and async resize callbacks stay in current context');
}

// Exercise the actual optional repository contract and cancellation interceptor.
{
  let request;
  const repo = load('src/repositories/workspaceRepository.ts', { '../api/client': { apiClient: {
    get: async (...args) => { request = args; return { data: status('repository') }; },
  } } });
  const controller = new AbortController();
  await repo.workspaceRepository.getPreviewStatus('A', controller.signal);
  assert.equal(request[0], '/sessions/A/preview'); assert.equal(request[1].signal, controller.signal);
  await repo.workspaceRepository.getPreviewStatus('legacy-caller');
  assert.equal(request[1].headers, undefined, 'callers without cancellation retain their existing toast behavior');
  results.push('repository forwards AbortSignal without changing URL');
  const handlers = [], toasts = [], storageCalls = [];
  const instance = { interceptors: { request: { use() {} }, response: { use: (...args) => handlers.push(args) } } };
  const axios = { create: () => instance, isCancel: error => error.__CANCEL__ === true };
  load('src/api/client.ts', { axios: { __esModule: true, default: axios },
    'react-hot-toast': { __esModule: true, default: { error: message => toasts.push(message) } },
  }, { localStorage: { removeItem: key => storageCalls.push(key) }, window: { dispatchEvent() {} }, Event: class {} });
  await assert.rejects(handlers[0][1]({ __CANCEL__: true })); assert.equal(toasts.length, 0);
  await assert.rejects(handlers[0][1]({ response: { status: 401, data: {} }, config: { headers: { 'X-Suppress-Toast': 'true' } } }));
  assert.equal(storageCalls[0], 'nexora_token', '401 cleanup is retained');
  results.push('cancellation produces no network toast; existing 401 cleanup unchanged');
}
console.log(JSON.stringify({ evidence: 'Node VM hook/transport mocks; not browser React', scenarios: results }, null, 2));
