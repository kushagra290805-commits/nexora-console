// F13 selection: persisted components/repository/helper; synthetic query data.
// Two actual React SSR groups; all interaction/transport evidence is mocked.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';

const results = [];
const test = async (name, fn) => { await fn(); results.push(name); console.log(`PASS ${name}`); };
const load = (path, imports = {}) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  });
  const module = { exports: {} };
  vm.runInNewContext(outputText, { module, exports: module.exports,
    require: name => { assert.ok(name in imports, `Unexpected import ${name}`); return imports[name]; },
  }, { filename: path });
  return module.exports;
};
const sessionTypes = load('src/types/session.ts');
const config = (id = '102', status = 'draft', metadataValidation = { status: 'valid' }) => ({
  id, status, metadataValidation, name: 'SIMULATED configuration', semanticVersion: '1.0.0',
  environment: 'development', configurationUuid: 'SIMULATED', description: '',
});
const invalid = () => ({ ...config('101', 'draft', {
  status: 'invalid', reason: 'Semantic version must follow X.Y.Z format (e.g., 1.0.0).',
}), name: 'SIMULATED historical invalid', semanticVersion: '1.0' });
const historical = () => ({ id: '201', name: 'SIMULATED historical session', projectId: 'SIMULATED',
  builderConfigurationId: '101', builderConfigurationName: 'SIMULATED historical invalid',
  status: 'running', runtimeState: 'running', createdAt: '', updatedAt: '' });
const defaultQuery = configurations => ({ data: { data: configurations }, isLoading: false,
  isFetching: false, isError: false, refetch() {} });
const reactImport = react => ({ __esModule: true, default: react, ...react });
const children = node => [node?.props?.children].flat(Infinity);
const text = node => typeof node === 'string' ? node : children(node).filter(Boolean).map(text).join(' ');
const findAll = (node, predicate) => {
  if (!node || typeof node !== 'object') return [];
  return [...(predicate(node) ? [node] : []), ...children(node).flatMap(child => findAll(child, predicate))];
};
const find = (node, predicate) => findAll(node, predicate)[0];
const forbidden = () => { throw new Error('Forbidden planning/generation/lifecycle/configuration-write action'); };

function importsFor(kind, react, jsx, state) {
  const mutation = () => ({ mutateAsync: forbidden, isPending: false });
  const hooks = {
    useBuilderConfigurations: () => state.query,
    useCreateSession: () => ({ isPending: false, mutateAsync: async payload => {
      state.created.push(JSON.parse(JSON.stringify(payload))); return { id: '301' };
    } }),
    useSessions: () => ({ data: { data: state.sessions, total: state.sessions.length }, refetch() {} }),
    useResumeSession: mutation, usePauseSession: mutation, useTerminateSession: mutation, useDeleteSession: mutation,
  };
  const prefix = kind === 'modal' ? '../../../' : '../../';
  const imports = {
    react: reactImport(react), 'react/jsx-runtime': jsx,
    [`${prefix}hooks/queries/useSessions`]: hooks,
    [`${prefix}types/session`]: sessionTypes,
    'react-router-dom': { useNavigate: () => value => state.navigation.push(value) },
    'react-hot-toast': { __esModule: true, default: {
      error: value => state.toasts.push({ kind: 'error', value }),
      success: value => state.toasts.push({ kind: 'success', value }),
    } },
    'lucide-react': new Proxy({}, { get: () => 'svg' }),
  };
  for (const [path, name] of (kind === 'modal' ? [
    ['../../../components/ui/Modal', 'Modal'], ['../../../components/ui/Button', 'Button'],
  ] : [
    ['../../components/layout/PageLayout', 'PageLayout'], ['../../components/layout/PageHeader', 'PageHeader'],
    ['../../components/feedback/LoadingSkeleton', 'LoadingSkeleton'], ['./components/SessionCard', 'SessionCard'],
    ['../../components/ui/SearchBar', 'SearchBar'], ['../../components/ui/FilterPanel', 'FilterPanel'],
    ['../../components/ui/Button', 'Button'], ['../../components/ui/ConfirmDialog', 'ConfirmDialog'],
  ])) imports[path] = { [name]: name };
  return imports;
}

function fixture(kind, configurations = [invalid(), config()]) {
  const state = { query: defaultQuery(configurations), sessions: [historical()], created: [], navigation: [], toasts: [], closed: 0 };
  const slots = [], effects = [];
  let cursor = 0, tree, pending = [], dirty = false;
  const react = {
    useState(initial) { const i = cursor++; if (!(i in slots)) slots[i] = initial;
      return [slots[i], value => { slots[i] = typeof value === 'function' ? value(slots[i]) : value; dirty = true; }]; },
    useRef(initial) { const i = cursor++; return slots[i] || (slots[i] = { current: initial }); },
    useEffect(fn, deps) { const i = cursor++;
      if (!effects[i] || !deps.every((value, index) => Object.is(value, effects[i][index]))) {
        effects[i] = deps; pending.push(fn);
      }
    },
  };
  const jsx = (type, props) => ({ type, props: props || {} });
  const path = kind === 'modal' ? 'src/features/projects/components/CreateSessionModal.tsx' : 'src/features/sessions/Sessions.tsx';
  const exports = load(path, importsFor(kind, react, { jsx, jsxs: jsx }, state));
  const component = kind === 'modal' ? exports.CreateSessionModal : exports.Sessions;
  const render = () => {
    cursor = 0; dirty = false; pending = [];
    tree = component({ isOpen: true, projectId: '20', projectName: 'SIMULATED Project', onClose: () => state.closed++ });
    for (const effect of pending) effect();
    if (dirty) { cursor = 0; dirty = false; pending = [];
      tree = component({ isOpen: true, projectId: '20', projectName: 'SIMULATED Project', onClose: () => state.closed++ });
    }
  };
  render();
  if (kind === 'sessions') {
    find(tree, n => n.type === 'Button' && text(n).includes('New Session')).props.onClick(); render();
    find(tree, n => n.type === 'input' && n.props.placeholder?.startsWith('e.g. Feature')).props.onChange({ target: { value: 'SIMULATED Session' } }); render();
  }
  return { state, render, tree: () => tree,
    choose(id) { find(tree, n => n.type === 'select').props.onChange({ target: { value: id } }); render(); },
    query(query) { state.query = { ...query, refetch() {} }; render(); },
    async submit() {
      const button = find(tree, n => n.type === 'Button' && text(n).trim() === 'Create Session');
      assert.ok(button); await button.props.onClick(); render();
    },
    submitDisabled() { return find(tree, n => n.type === 'Button' && text(n).trim() === 'Create Session').props.disabled; },
  };
}

await test('Actual configuration repository preserves canonical valid/invalid metadata without lifecycle calls', async () => {
  const calls = [];
  const repository = load('src/repositories/sessionRepository.ts', { '../api/client': { apiClient: {
    get: async url => { assert.equal(url, '/builder-configurations'); calls.push(url); return { data: { data: [invalid(), config()] } }; },
  } } }).builderConfigurationRepository;
  const snapshot = await repository.getAll();
  assert.equal(snapshot.data[0].semanticVersion, '1.0'); assert.equal(snapshot.data[0].metadataValidation.status, 'invalid');
  assert.equal(snapshot.data[1].metadataValidation.status, 'valid'); assert.equal(calls.length, 1);
});

await test('Actual read repository rejects malformed/incomplete/duplicate DTO snapshots', async () => {
  for (const payload of [null, {}, { data: null }, { data: [null] }, { data: [{ id: '102' }] },
    { data: [config(), config()] }, { data: [config('102', 'draft', { status: 'ready' })] },
    { data: [{ ...config(), semanticVersion: '' }] }]) {
    const repository = load('src/repositories/sessionRepository.ts', { '../api/client': { apiClient: {
      get: async () => ({ data: payload }),
    } } }).builderConfigurationRepository;
    await assert.rejects(repository.getAll(), /could not be loaded completely/);
  }
});

await test('Configuration read transport failure remains an error', async () => {
  const repository = load('src/repositories/sessionRepository.ts', { '../api/client': { apiClient: { get: async () => { throw new Error('SIMULATED failed read'); } } } }).builderConfigurationRepository;
  await assert.rejects(repository.getAll(), /failed read/);
});

await test('Shared selection helper consumes canonical metadata status without imposing locked-state policy', () => {
  for (const status of ['draft', 'locked', 'archived']) assert.equal(sessionTypes.getConfigurationSelectionIssue(config('102', status)), null);
  for (const semanticVersion of ['01.002.0003', '1.٢.3']) {
    assert.equal(sessionTypes.getConfigurationSelectionIssue({ ...config(), semanticVersion }), null);
  }
  assert.match(sessionTypes.getConfigurationSelectionIssue(invalid()), /X.Y.Z/);
  assert.match(sessionTypes.getConfigurationSelectionIssue({ ...config(), metadataValidation: undefined }), /unverified/);
  assert.match(sessionTypes.getConfigurationSelectionIssue(undefined), /unavailable/);
});

await test('Both actual selectors disable known-invalid options and reject forged invalid submission', async () => {
  for (const kind of ['modal', 'sessions']) {
    const f = fixture(kind);
    const option = find(f.tree(), n => n.type === 'option' && n.props.value === '101');
    assert.equal(option.props.disabled, true); assert.match(text(option), /X.Y.Z/);
    f.choose('101'); assert.ok(f.submitDisabled()); await f.submit();
    assert.equal(f.state.created.length, 0); assert.match(text(f.tree()), /Review it in Odoo/);
  }
});

await test('Valid draft, locked and archived metadata remain selectable and submit through existing create owner', async () => {
  for (const kind of ['modal', 'sessions']) for (const status of ['draft', 'locked', 'archived']) {
    const f = fixture(kind, [config('102', status)]);
    assert.equal(find(f.tree(), n => n.type === 'option' && n.props.value === '102').props.disabled, false);
    f.choose('102'); assert.equal(f.submitDisabled(), false); await f.submit();
    assert.equal(f.state.created.length, 1); assert.equal(f.state.created[0].builderConfigurationId, '102');
    if (kind === 'modal') assert.deepEqual(f.state.navigation, ['/workspace/301']);
    else assert.equal(f.state.toasts[0].kind, 'success');
  }
});

await test('Stale selected configuration becoming invalid cannot submit or silently switch to another choice', async () => {
  for (const kind of ['modal', 'sessions']) {
    const f = fixture(kind); f.choose('102');
    f.query(defaultQuery([{ ...invalid(), id: '102' }, config('103')]));
    assert.equal(find(f.tree(), n => n.type === 'select').props.value, '102');
    await f.submit(); assert.equal(f.state.created.length, 0); assert.ok(f.submitDisabled());
  }
});

await test('Missing selected configuration blocks submission without selecting the remaining configuration', async () => {
  for (const kind of ['modal', 'sessions']) {
    const f = fixture(kind); f.choose('102'); f.query(defaultQuery([config('103')]));
    assert.equal(find(f.tree(), n => n.type === 'select').props.value, '102');
    const retained = find(f.tree(), n => n.type === 'option' && n.props.value === '102');
    assert.equal(retained.props.disabled, true); assert.match(text(retained), /unavailable/);
    await f.submit(); assert.equal(f.state.created.length, 0); assert.match(text(f.tree()), /unavailable/);
  }
});

await test('Loading, background refresh, failed read and incomplete query data cannot use cached selected validity', async () => {
  for (const kind of ['modal', 'sessions']) for (const update of [
    { isLoading: true }, { isFetching: true }, { isError: true }, { data: undefined }, { data: {} },
  ]) {
    const f = fixture(kind); f.choose('102'); f.query({ ...defaultQuery([config()]), ...update });
    assert.ok(f.submitDisabled()); await f.submit(); assert.equal(f.state.created.length, 0);
    assert.doesNotMatch(text(f.tree()), /No Builder Configurations were returned|No builder configurations were returned/);
  }
});

await test('Older projection without metadata validation remains unknown and is never auto-selected', async () => {
  for (const kind of ['modal', 'sessions']) {
    const f = fixture(kind, [{ ...config(), metadataValidation: undefined }]);
    assert.equal(find(f.tree(), n => n.type === 'select').props.value, '');
    assert.equal(find(f.tree(), n => n.type === 'option' && n.props.value === '102').props.disabled, true);
    f.choose('102'); await f.submit(); assert.equal(f.state.created.length, 0);
    assert.match(text(f.tree()), /unverified/);
  }
});

await test('Historical invalid binding stays visible and unchanged with a metadata warning during valid and failed reads', () => {
  const f = fixture('sessions'); const before = JSON.stringify(f.state.sessions);
  let card = find(f.tree(), n => n.type === 'SessionCard');
  assert.equal(card.props.session.builderConfigurationId, '101'); assert.match(card.props.configurationWarning, /X.Y.Z/);
  f.query({ ...defaultQuery([]), isError: true });
  card = find(f.tree(), n => n.type === 'SessionCard');
  assert.equal(card.props.session.name, 'SIMULATED historical session');
  assert.match(card.props.configurationWarning, /could not be loaded/);
  assert.equal(JSON.stringify(f.state.sessions), before); assert.equal(f.state.created.length, 0);
});

await test('Actual React SSR: project selector renders invalid reason/disabled option and preserves valid choices', () => {
  const state = { query: defaultQuery([invalid(), config()]), sessions: [], created: [], navigation: [], toasts: [] };
  const imports = importsFor('modal', React, jsxRuntime, state);
  imports['../../../components/ui/Modal'] = { Modal: ({ children }) => React.createElement('div', null, children) };
  imports['../../../components/ui/Button'] = { Button: ({ children, disabled }) => React.createElement('button', { disabled }, children) };
  const component = load('src/features/projects/components/CreateSessionModal.tsx', imports).CreateSessionModal;
  const markup = renderToStaticMarkup(React.createElement(component, { isOpen: true, projectId: '20', projectName: 'SIMULATED', onClose: forbidden }));
  assert.match(markup.match(/<option[^>]*value="101"[^>]*>/)[0], /disabled/);
  assert.doesNotMatch(markup.match(/<option[^>]*value="102"[^>]*>/)[0], /disabled/);
  assert.match(markup, /X.Y.Z/); assert.match(markup, /Metadata checks only/); assert.equal(state.created.length, 0);
});

await test('Actual React SSR: existing SessionCard retains historical configuration name and adds bounded metadata explanation', () => {
  const imports = { react: reactImport(React), 'react/jsx-runtime': jsxRuntime,
    '../../../types/session': sessionTypes, 'lucide-react': new Proxy({}, { get: () => 'svg' }),
    '../../../components/ui/Badge': { Badge: ({ children }) => React.createElement('span', null, children) },
    '../../../components/ui/Button': { Button: ({ children }) => React.createElement('button', null, children) },
  };
  const component = load('src/features/sessions/components/SessionCard.tsx', imports).SessionCard;
  const session = historical(), before = JSON.stringify(session);
  const markup = renderToStaticMarkup(React.createElement(component, { session,
    configurationWarning: sessionTypes.getConfigurationSelectionIssue(invalid()),
    onResume: forbidden, onPause: forbidden, onTerminate: forbidden, onDelete: forbidden,
  }));
  assert.match(markup, /SIMULATED historical invalid/); assert.match(markup, /X.Y.Z/);
  assert.match(markup, /role="note"/); assert.equal(JSON.stringify(session), before);
});

console.log(JSON.stringify({ passed: results.length, evidence: '2 actual React SSR groups; 11 mocked component/helper/repository groups; no live HTTP/ORM/planning/generation/lifecycle actions', tests: results }));
