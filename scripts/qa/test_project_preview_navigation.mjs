// F14: actual component/repository code, synthetic DTOs and mocked hooks/HTTP/navigation.
// React SSR is labelled separately. No browser, service or lifecycle action runs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
const results = [];
const test = async (name, fn) => { await fn(); results.push(name); console.log(`PASS ${name}`); };
const flush = () => new Promise(resolve => setImmediate(resolve));
const load = (path, imports, globals = {}) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  });
  const module = { exports: {} };
  vm.runInNewContext(outputText, { module, exports: module.exports,
    require: name => { assert.ok(name in imports, `Unexpected import ${name}`); return imports[name]; },
    AbortController, ...globals }, { filename: path });
  return module.exports;
};
const reactImport = react => ({ __esModule: true, default: react, ...react });
const children = node => [node?.props?.children].flat(Infinity);
const text = node => typeof node === 'string' ? node : children(node).filter(Boolean).map(text).join(' ');
const find = (node, predicate) => {
  if (!node || typeof node !== 'object') return null;
  if (predicate(node)) return node;
  for (const child of children(node)) { const found = find(child, predicate); if (found) return found; }
  return null;
};
const icons = new Proxy({}, { get: () => () => React.createElement('svg', { 'aria-hidden': true }) });
const owned = (id = '101', projectRecordId = '10') => ({ id, projectRecordId, projectId: 'SIMULATED text only', runtimeState: 'running' });
const running = { status: 'running', health: 'healthy', previewUrl: 'http://127.0.0.1:3999/' };
const list = (...data) => ({ data, total: data.length });

function importsFor(react, jsx, route, project, navigate, repositories, toasts) {
  return {
    react: reactImport(react), 'react/jsx-runtime': jsx,
    'react-router-dom': { useParams: () => ({ id: route() }), useNavigate: () => navigate },
    '../../stores/lifecycleStore': { useLifecycleStore: () => ({ getProjectState: () => null }) },
    '../../hooks/queries/useProjects': { useProject: () => ({ data: project(), isLoading: false, error: null }) },
    '../../components/ui/Card': { Card: 'div' }, '../../components/ui/StatusChip': { StatusChip: () => null },
    '../../components/ui/Tabs': { Tabs: ({ children }) => children, TabsList: 'div', TabsTrigger: () => null, TabsContent: ({ children }) => children },
    'lucide-react': icons,
    './components/LifecycleTimeline': { LifecycleTimeline: () => null },
    './components/GenerationMonitor': { GenerationMonitor: () => null },
    './components/OperationsPanel': { OperationsPanel: () => null },
    '../../components/ui/Button': { Button: 'Button' }, '../../components/ui/Badge': { Badge: 'span' },
    './components/EnvironmentStatusSection': { EnvironmentStatusSection: () => null },
    './components/CreateSessionModal': { CreateSessionModal: () => null },
    '../../stores/webSocketStore': { useWebSocketStore: () => ({ connect: stableConnect }) },
    '../../hooks/useWebSocketSubscription': { useWebSocketSubscription() {} },
    'react-hot-toast': { __esModule: true, default: Object.assign(value => toasts.push({ kind: 'info', value }), {
      error: value => toasts.push({ kind: 'error', value }),
    }) },
    '../../repositories/sessionRepository': { sessionRepository: repositories.session },
    '../../repositories/workspaceRepository': { workspaceRepository: repositories.workspace },
    '../../constants/routes': { ROUTES: { PRIVATE: { SESSIONS: '/sessions' } } },
  };
}
const stableConnect = () => {};
const sameDeps = (a, b) => a && b && a.length === b.length && a.every((value, i) => Object.is(value, b[i]));

function fixture() {
  let id = '10', cursor = 0, dirty = false, mounted = true, tree, pending = [], lateWrites = 0;
  let projectOverride;
  const slots = [], effects = [], requests = [], navigation = [], toasts = [], forbidden = [];
  const apiClient = new Proxy({ get: (url, config) => new Promise((resolve, reject) => requests.push({ url, config, resolve, reject })) }, {
    get(target, key) { return key in target ? target[key] : () => { forbidden.push(key); throw new Error('Forbidden lifecycle transport'); }; },
  });
  const session = load('src/repositories/sessionRepository.ts', { '../api/client': { apiClient } }).sessionRepository;
  const workspace = load('src/repositories/workspaceRepository.ts', { '../api/client': { apiClient } }).workspaceRepository;
  const fakeReact = {
    useState(initial) { const i = cursor++; if (!(i in slots)) slots[i] = initial;
      return [slots[i], value => { if (!mounted) { lateWrites++; return; }
        slots[i] = typeof value === 'function' ? value(slots[i]) : value; dirty = true; }]; },
    useRef(initial) { const i = cursor++; return slots[i] || (slots[i] = { current: initial }); },
    useMemo(fn, deps) { const i = cursor++; if (!sameDeps(slots[i]?.deps, deps)) slots[i] = { deps, value: fn() }; return slots[i].value; },
  };
  for (const kind of ['useEffect', 'useLayoutEffect']) fakeReact[kind] = (fn, deps) => {
    const i = cursor++; if (!sameDeps(effects[i]?.deps, deps)) pending.push({ i, fn, deps, kind });
  };
  const jsx = (type, props) => ({ type, props: props || {} });
  const component = load('src/features/projects/ProjectDetail.tsx', importsFor(fakeReact,
    { jsx, jsxs: jsx }, () => id, () => projectOverride || { id, name: 'SIMULATED Project', status: 'active', previewUrl: 'javascript:untrusted' },
    value => navigation.push(value), { session, workspace }, toasts)).ProjectDetail;
  const render = nextId => {
    if (nextId !== undefined) id = nextId;
    cursor = 0; dirty = false; pending = []; tree = component();
    const commit = [...pending.filter(e => e.kind === 'useLayoutEffect'), ...pending.filter(e => e.kind === 'useEffect')];
    for (const e of commit) { effects[e.i]?.cleanup?.(); effects[e.i] = { ...e, cleanup: e.fn() }; }
  };
  const settle = async () => { await flush(); if (dirty && mounted) render(); };
  render();
  return { requests, navigation, toasts, forbidden, render, settle,
    click() { const button = find(tree, n => n.type === 'Button' && (text(n).includes('Preview (dev)') || text(n).includes('Checking preview')));
      assert.ok(button); button.props.onClick(); if (dirty) render(); },
    async respond(request, value) { request.resolve({ data: value }); await settle(); },
    async fail(request) { request.reject(new Error('SIMULATED read error')); await settle(); },
    unmount() { mounted = false; for (const effect of effects) effect?.cleanup?.(); },
    lateWrites: () => lateWrites,
    tree: () => tree,
    projectOverride(value) { projectOverride = value; render(); },
    finish() { this.unmount(); assert.equal(forbidden.length, 0);
      assert.ok(requests.every(r => r.url === '/sessions' || /^\/sessions\/\d+\/preview$/.test(r.url))); },
  };
}

await test('Actual repositories + mocked hooks: one explicit owned preview opens existing workspace, never a project URL', async () => {
  const f = fixture(); f.click();
  await f.respond(f.requests[0], list(owned(), owned('202', '20')));
  assert.equal(f.requests.length, 2); assert.equal(f.requests[1].url, '/sessions/101/preview');
  await f.respond(f.requests[1], running);
  assert.deepEqual(f.navigation, ['/workspace/101']); assert.equal(f.toasts.length, 0); f.finish();
});

await test('Canonical FK ownership: matching free-text project labels cannot select another project', async () => {
  const f = fixture(); f.click();
  await f.respond(f.requests[0], list({ ...owned('202', '20'), projectId: '10' }));
  assert.equal(f.requests.length, 1); assert.equal(f.navigation.length, 0);
  assert.match(f.toasts[0].value, /No associated builder session was returned/); f.finish();
});

await test('Multiple eligible previews require explicit existing Builder Sessions selection', async () => {
  const f = fixture(); f.click(); await f.respond(f.requests[0], list(owned(), owned('102')));
  await f.respond(f.requests[2], running); assert.equal(f.navigation.length, 0);
  await f.respond(f.requests[1], running); assert.deepEqual(f.navigation, ['/sessions']);
  assert.match(f.toasts[0].value, /Choose the intended session/); assert.match(f.toasts[0].value, /#101, #102/); f.finish();
});

await test('Complete empty session snapshot reports only returned association absence', async () => {
  const f = fixture(); f.click(); await f.respond(f.requests[0], list());
  assert.equal(f.navigation.length, 0); assert.match(f.toasts[0].value, /No associated builder session was returned/); f.finish();
});

await test('Stopped preview with stale URL opens owned workspace with accurate stopped feedback', async () => {
  const f = fixture(); f.click(); await f.respond(f.requests[0], list(owned()));
  await f.respond(f.requests[1], { ...running, status: 'stopped' });
  assert.deepEqual(f.navigation, ['/workspace/101']); assert.match(f.toasts[0].value, /reported stopped/); f.finish();
});

await test('Unavailable/degraded/URL-missing snapshots do not claim live preview health', async () => {
  for (const preview of [{ status: 'unknown', previewUrl: null }, { ...running, health: 'degraded' }, { ...running, previewUrl: null }]) {
    const f = fixture(); f.click(); await f.respond(f.requests[0], list(owned())); await f.respond(f.requests[1], preview);
    assert.deepEqual(f.navigation, ['/workspace/101']); assert.match(f.toasts[0].value, /availability is unverified/); f.finish();
  }
});

await test('Session read failure remains an error, not confirmed absence', async () => {
  const f = fixture(); f.click(); await f.fail(f.requests[0]);
  assert.equal(f.navigation.length, 0); assert.equal(f.toasts[0].kind, 'error');
  assert.match(f.toasts[0].value, /Could not load complete/); f.finish();
});

await test('Any preview read failure prevents claiming an unambiguous candidate', async () => {
  const f = fixture(); f.click(); await f.respond(f.requests[0], list(owned(), owned('102')));
  await f.respond(f.requests[1], running); await f.fail(f.requests[2]);
  assert.equal(f.navigation.length, 0); assert.equal(f.toasts[0].kind, 'error'); f.finish();
});

await test('Incomplete, unassociated legacy or malformed snapshots stay unknown rather than no-preview', async () => {
  for (const snapshot of [{ data: [owned()], total: 2 }, list({ id: '101', projectId: '10' }), list(owned('../foreign')), list(owned(), owned())]) {
    const f = fixture(); f.click(); await f.respond(f.requests[0], snapshot);
    assert.equal(f.navigation.length, 0); assert.equal(f.requests.length, 1); assert.equal(f.toasts[0].kind, 'error'); f.finish();
  }
});

await test('Project switch rejects late list success and preserves new project ownership', async () => {
  const f = fixture(); f.click(); const old = f.requests[0]; f.render('20'); f.click(); const current = f.requests[1];
  assert.equal(old.config.signal.aborted, true); await f.respond(old, list(owned()));
  assert.equal(f.requests.length, 2); await f.respond(current, list(owned('202', '20')));
  await f.respond(f.requests[2], running); assert.deepEqual(f.navigation, ['/workspace/202']); f.finish();
});

await test('Project switch rejects late preview success and late read error', async () => {
  for (const outcome of ['success', 'error']) {
    const f = fixture(); f.click(); await f.respond(f.requests[0], list(owned())); const old = f.requests[1]; f.render('20');
    assert.equal(old.config.signal.aborted, true);
    if (outcome === 'success') await f.respond(old, running); else await f.fail(old);
    assert.equal(f.navigation.length, 0); assert.equal(f.toasts.length, 0); f.finish();
  }
});

await test('Superseded same-project request cannot navigate after newer request', async () => {
  const f = fixture(); f.click(); const old = f.requests[0]; f.click();
  assert.equal(old.config.signal.aborted, true); await f.respond(f.requests[1], list(owned('102')));
  await f.respond(f.requests[2], running); await f.respond(old, list(owned()));
  assert.deepEqual(f.navigation, ['/workspace/102']); assert.equal(f.requests.length, 3); f.finish();
});

await test('Unmount aborts outstanding reads and suppresses late navigation/errors/state writes', async () => {
  const f = fixture(); f.click(); await f.respond(f.requests[0], list(owned())); const request = f.requests[1]; f.unmount();
  assert.equal(request.config.signal.aborted, true); await f.fail(request);
  assert.equal(f.navigation.length, 0); assert.equal(f.toasts.length, 0); assert.equal(f.lateWrites(), 0); f.finish();
});

await test('Existing list callers retain ordinary configuration; F14 reads forward cancellation', async () => {
  const calls = [];
  const repo = load('src/repositories/sessionRepository.ts', { '../api/client': { apiClient: { get: async (...args) => { calls.push(args); return { data: list() }; } } } }).sessionRepository;
  await repo.getSessions({ search: 'SIMULATED', status: 'active' });
  assert.deepEqual(JSON.parse(JSON.stringify(calls[0])), ['/sessions', { params: { search: 'SIMULATED', status: 'active' } }]);
  const controller = new AbortController(); await repo.getSessions(undefined, controller.signal);
  assert.equal(calls[1][1].signal, controller.signal); assert.equal(calls[1][1].headers['X-Suppress-Toast'], 'true');
});

await test('Ordinary Back navigation remains available; stale project data cannot initiate reads', () => {
  const f = fixture(); find(f.tree(), n => n.type === 'button' && text(n).includes('Back to Projects')).props.onClick();
  assert.deepEqual(f.navigation, [-1]); f.projectOverride({ id: '20', name: 'SIMULATED stale project' }); f.click();
  assert.equal(f.requests.length, 0); assert.match(f.toasts[0].value, /Current project details are unavailable/); f.finish();
});

await test('Actual React SSR: Preview action no longer contains the fixed no-preview claim', () => {
  const repositories = { session: new Proxy({}, { get: () => () => { throw new Error('Unexpected SSR read'); } }), workspace: {} };
  const imports = importsFor(React, jsxRuntime, () => '10', () => ({ id: '10', name: 'SIMULATED Project' }),
    () => {}, repositories, []);
  imports['../../components/ui/Button'] = { Button: ({ children, ...props }) => React.createElement('button', props, children) };
  const component = load('src/features/projects/ProjectDetail.tsx', imports).ProjectDetail;
  const markup = renderToStaticMarkup(React.createElement(component));
  assert.match(markup, /Preview \(dev\)/); assert.doesNotMatch(markup, /No active preview server running/);
});

await test('One eligible preview among multiple owned sessions selects only that eligible workspace', async () => {
  const f = fixture(); f.click(); await f.respond(f.requests[0], list(owned(), owned('102')));
  await f.respond(f.requests[1], { ...running, status: 'stopped' });
  await f.respond(f.requests[2], running);
  assert.deepEqual(f.navigation, ['/workspace/102']); assert.equal(f.toasts.length, 0); f.finish();
});

await test('Multiple unavailable previews use explicit Sessions selection without choosing a workspace', async () => {
  const f = fixture(); f.click(); await f.respond(f.requests[0], list(owned(), owned('102')));
  await f.respond(f.requests[1], { status: 'stopped' });
  await f.respond(f.requests[2], { ...running, health: 'degraded' });
  assert.deepEqual(f.navigation, ['/sessions']);
  assert.match(f.toasts[0].value, /Choose a project session/); f.finish();
});

await test('Malformed preview payload is a read error, never confirmed absence or a workspace choice', async () => {
  for (const preview of [null, {}, { status: 42 }]) {
    const f = fixture(); f.click(); await f.respond(f.requests[0], list(owned()));
    await f.respond(f.requests[1], preview);
    assert.equal(f.navigation.length, 0); assert.equal(f.toasts[0].kind, 'error'); f.finish();
  }
});

await test('Unmount during list read suppresses late success without creating preview reads', async () => {
  const f = fixture(); f.click(); const request = f.requests[0]; f.unmount();
  assert.equal(request.config.signal.aborted, true); await f.respond(request, list(owned()));
  assert.equal(f.requests.length, 1); assert.equal(f.navigation.length, 0);
  assert.equal(f.toasts.length, 0); assert.equal(f.lateWrites(), 0); f.finish();
});

await test('Actual React SSR: Overview distinguishes no session, read error, loading and missing URL', () => {
  const forbidden = () => { throw new Error('Unexpected SSR transport or lifecycle action'); };
  const mutation = () => ({ mutateAsync: forbidden, isPending: false });
  let preview = {}, queryOptions;
  const component = load('src/features/projects/components/EnvironmentStatusSection.tsx', {
    react: reactImport(React), 'react/jsx-runtime': jsxRuntime,
    '../../../components/ui/Badge': { Badge: ({ children }) => React.createElement('span', null, children) },
    '../../../components/ui/Card': { Card: ({ children }) => React.createElement('div', null, children) },
    '../../../components/ui/Button': { Button: ({ children }) => React.createElement('button', null, children) },
    '../../../components/feedback/LoadingSkeleton': { LoadingSkeleton: () => null },
    '../../../components/ui/Modal': { Modal: () => null },
    '../../../hooks/queries/useClientEnvironment': {
      useClientEnvironments: () => ({ data: { data: [] } }), useProjectCapabilities: () => ({}),
      useProvisionEnvironment: mutation, useDeleteEnvironment: mutation, useCreateEnvironment: mutation,
      useProvisionModules: mutation, useConfigureLeadEnvironment: () => ({ issue: mutation(), rotate: mutation() }),
      useLeadEnvironmentBinding: () => ({}),
    },
    '../../../repositories/workspaceRepository': { workspaceRepository: { getPreviewStatus: forbidden } },
    '@tanstack/react-query': { useQuery: options => { queryOptions = options; return preview; } },
    '../../../stores/authStore': { useAuthStore: selector => selector({ user: { role: 'developer' } }) },
    'react-hot-toast': { __esModule: true, default: forbidden },
  }).EnvironmentStatusSection;
  let markup = renderToStaticMarkup(React.createElement(component, { projectId: '10' }));
  assert.equal(queryOptions.enabled, false); assert.match(markup, /Use Preview \(dev\)/);
  assert.doesNotMatch(markup, /No preview URL|start a session runtime/);
  for (const [state, message] of [
    [{ isError: true }, /Preview status could not be loaded/],
    [{ isLoading: true }, /Loading preview status/],
    [{ data: { status: 'stopped', previewUrl: null } }, /A preview URL is not currently reported/],
  ]) {
    preview = state;
    markup = renderToStaticMarkup(React.createElement(component, { projectId: '10', sessionId: '101' }));
    assert.equal(queryOptions.enabled, true); assert.match(markup, message);
    assert.doesNotMatch(markup, /href=|start a session runtime/);
  }
});

console.log(JSON.stringify({ passed: results.length, evidence: '2 actual React SSR groups; 19 explicitly mocked hook/transport/navigation groups using actual action/repositories; no browser/API/lifecycle actions', tests: results }));
