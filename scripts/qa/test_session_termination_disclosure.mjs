// F15: real React SSR and actual components/handlers/hooks/repository code.
// Hook/DOM lifecycle, query/mutation and HTTP boundaries are explicitly mocked.
// No browser, service, deletion, runtime stop or filesystem fixture is invoked.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';

const results = [];
const test = async (name, run) => { await run(); results.push(name); console.log(`PASS ${name}`); };
const flush = () => new Promise(resolve => setImmediate(resolve));
const load = (path, imports, globals = {}) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  });
  const module = { exports: {} };
  vm.runInNewContext(outputText, { module, exports: module.exports,
    require: name => { assert.ok(name in imports, `Unexpected import ${name}`); return imports[name]; },
    ...globals }, { filename: path });
  return module.exports;
};
const reactImport = react => ({ __esModule: true, default: react, ...react });
const realImports = { react: reactImport(React), 'react/jsx-runtime': jsxRuntime };
const icons = new Proxy({}, { get: () => () => React.createElement('svg', { 'aria-hidden': true }) });
const { Button } = load('src/components/ui/Button.tsx', realImports);
const types = load('src/types/session.ts', {});
const { SessionCard } = load('src/features/sessions/components/SessionCard.tsx', {
  ...realImports, 'lucide-react': icons, '../../../types/session': types,
  '../../../components/ui/Button': { Button },
  '../../../components/ui/Badge': { Badge: ({ children }) => React.createElement('span', null, children) },
});
const { ConfirmDialog } = load('src/components/ui/ConfirmDialog.tsx', { ...realImports, './Button': { Button } });
const children = node => [node?.props?.children].flat(Infinity);
const text = node => typeof node === 'string' ? node : children(node).filter(Boolean).map(text).join(' ');
const find = (node, predicate) => {
  if (!node || typeof node !== 'object') return null;
  if (predicate(node)) return node;
  for (const child of children(node)) { const result = find(child, predicate); if (result) return result; }
  return null;
};
const report = (cleanup, session_id = 41) => ({
  status: cleanup === 'failed' ? 'partial' : 'success', action: 'terminate', session_id, cancelled: true, cleanup,
  reason: { completed: 'cleanup_completed', not_required: 'no_workspace', failed: 'cleanup_failed' }[cleanup],
});
const session = { id: '41', name: 'SIMULATED Session A', status: 'generating', runtimeState: 'running' };

function page() {
  const otherSession = { ...session, id: "42", name: "SIMULATED Session B" };
  const calls = [], toasts = [], invalidations = [], slots = [];
  let cursor = 0, tree;
  const fakeReact = { useState(initial) {
    const i = cursor++;
    if (!(i in slots)) slots[i] = initial;
    return [slots[i], next => { slots[i] = typeof next === 'function' ? next(slots[i]) : next; }];
  }, useRef(initial) {
    const i = cursor++;
    if (!(i in slots)) slots[i] = { current: initial };
    return slots[i];
  } };
  const apiClient = {
    post: url => new Promise((resolve, reject) => calls.push({ method: 'POST', url, resolve, reject })),
    delete: url => { throw new Error(`Unexpected DELETE ${url}`); },
    get: () => { throw new Error('Unexpected query execution'); },
  };
  const repository = load('src/repositories/sessionRepository.ts', { '../api/client': { apiClient } });
  const hooks = load('src/hooks/queries/useSessions.ts', {
    '@tanstack/react-query': {
      useQuery: options => ({ data: options.queryKey[0] === 'sessions' ? { data: [session, otherSession], total: 2 } : { data: [] },
        isLoading: false, isFetching: false, error: null, refetch() {} }),
      useQueryClient: () => ({ invalidateQueries: value => invalidations.push(value) }),
      useMutation: options => ({ isPending: false, mutateAsync: async value => {
        const result = await options.mutationFn(value);
        await options.onSuccess?.(result);
        return result;
      } }),
    },
    '../../repositories/sessionRepository': repository,
    '../../constants/queryKeys': { QUERY_KEYS: { SESSIONS: 'sessions', BUILDER_CONFIGURATIONS: 'configurations' } },
  });
  const jsx = (type, props) => ({ type, props: props || {} });
  const { Sessions } = load('src/features/sessions/Sessions.tsx', {
    react: reactImport(fakeReact), 'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    '../../types/session': types,
    '../../components/layout/PageLayout': { PageLayout: 'PageLayout' },
    '../../components/layout/PageHeader': { PageHeader: 'PageHeader' },
    '../../components/feedback/LoadingSkeleton': { LoadingSkeleton: 'LoadingSkeleton' },
    './components/SessionCard': { SessionCard: 'SessionCard' },
    '../../components/ui/SearchBar': { SearchBar: 'SearchBar' },
    '../../components/ui/FilterPanel': { FilterPanel: 'FilterPanel' },
    '../../components/ui/Button': { Button: 'Button' },
    '../../components/ui/ConfirmDialog': { ConfirmDialog: 'ConfirmDialog' },
    'lucide-react': icons, '../../hooks/queries/useSessions': hooks,
    'react-hot-toast': { __esModule: true, default: Object.assign(
      value => toasts.push({ kind: 'warning', value }), {
        success: value => toasts.push({ kind: 'success', value }), error: value => toasts.push({ kind: 'error', value }),
      }) },
  }, { confirm: () => { throw new Error('Unexpected native confirmation'); } });
  const render = () => { cursor = 0; tree = Sessions(); };
  const card = (id = session.id) => find(tree, node => node.type === 'SessionCard' && node.props.session.id === id).props;
  const dialog = () => find(tree, node => node.type === 'ConfirmDialog').props;
  render();
  return { calls, toasts, invalidations, card, dialog, render,
    open(id) { card(id).onTerminate(); render(); },
    async settle() { await flush(); render(); } };
}

function dialogLifecycle(props) {
  const document = { activeElement: null }, focus = [], effects = [], refs = [];
  const trigger = { focus: () => { focus.push('trigger'); document.activeElement = trigger; } };
  document.activeElement = trigger;
  for (const label of ['cancel', 'confirm']) {
    const target = { focus: () => { focus.push(label); document.activeElement = target; } };
    refs.push({ current: target });
  }
  let index = 0;
  const fakeReact = { useId: () => 'SIMULATED-dialog', useRef: () => refs[index++], useEffect: fn => effects.push(fn) };
  const jsx = (type, value) => ({ type, props: value || {} });
  const { ConfirmDialog: Component } = load('src/components/ui/ConfirmDialog.tsx', {
    react: reactImport(fakeReact), 'react/jsx-runtime': { jsx, jsxs: jsx }, './Button': { Button: 'Button' },
  }, { document });
  const tree = Component(props);
  const cleanup = effects[0]();
  return { tree, document, focus, refs, cleanup };
}

await test('Actual React SSR: destructive action and separate workspace-preserving Stop Runtime labels', () => {
  const markup = renderToStaticMarkup(React.createElement(SessionCard, {
    session, onResume() {}, onPause() {}, onTerminate() {}, onDelete() {},
  }));
  assert.match(markup, /Delete workspace/);
  assert.match(markup, /aria-label="Delete workspace and end session"/);
  assert.match(markup, /Stop Runtime/);
  assert.match(markup, /keeps workspace files/);
});

await test('Mocked page hooks: opening disclosure issues no destructive request', () => {
  const f = page(); assert.equal(f.dialog().isOpen, false); f.open();
  assert.equal(f.dialog().isOpen, true); assert.equal(f.calls.length, 0);
  assert.match(f.dialog().title, /Delete workspace/);
  assert.match(f.dialog().description, /workspace directory and workspace record, including unversioned files/);
  assert.match(f.dialog().description, /session record and saved versions remain/);
  assert.match(f.dialog().description, /do not guarantee recovery/);
  assert.match(f.dialog().description, /no automatic restore/);
  assert.match(f.dialog().description, /Stop Runtime/);
});

await test('Actual React SSR: dialog title/body/button labels and accessible relationships', () => {
  const f = page(); f.open();
  const markup = renderToStaticMarkup(React.createElement(ConfirmDialog, f.dialog()));
  assert.match(markup, /role="alertdialog"/); assert.match(markup, /aria-modal="true"/);
  for (const attribute of ['aria-labelledby', 'aria-describedby']) {
    const id = markup.match(new RegExp(`${attribute}="([^"]+)"`))[1];
    assert.ok(markup.includes(`id="${id}"`));
  }
  assert.match(markup, /Delete workspace and end session<\/button>/);
  assert.match(markup, />Cancel<\/button>/);
  assert.match(markup, /nx-button--danger/);
  assert.equal(renderToStaticMarkup(React.createElement(ConfirmDialog, { ...f.dialog(), isOpen: false })), '');
});

await test('Mocked dialog lifecycle: Cancel invokes no request', () => {
  const f = page(); f.open(); const modal = dialogLifecycle(f.dialog());
  find(modal.tree, node => node.type === 'Button' && text(node) === 'Cancel').props.onClick();
  f.render(); modal.cleanup(); assert.equal(f.dialog().isOpen, false); assert.equal(f.calls.length, 0);
});

await test('Mocked dialog lifecycle: Escape and backdrop close without destructive request', () => {
  for (const close of ['escape', 'backdrop']) {
    const f = page(); f.open(); const modal = dialogLifecycle(f.dialog());
    if (close === 'escape') {
      find(modal.tree, node => node.props.role === 'alertdialog').props.onKeyDown({
        key: 'Escape', preventDefault() {}, stopPropagation() {},
      });
    } else { const target = {}; modal.tree.props.onClick({ target, currentTarget: target }); }
    f.render(); modal.cleanup(); assert.equal(f.dialog().isOpen, false); assert.equal(f.calls.length, 0);
  }
});

await test('Mocked DOM lifecycle: focus starts on Cancel, Tab wraps and close restores focus', () => {
  const f = page(); f.open(); const modal = dialogLifecycle(f.dialog());
  const handler = find(modal.tree, node => node.props.role === 'alertdialog').props.onKeyDown;
  assert.equal(modal.focus[0], 'cancel');
  let prevented = 0;
  handler({ key: 'Tab', shiftKey: true, preventDefault() { prevented++; } });
  assert.equal(modal.document.activeElement, modal.refs[1].current);
  handler({ key: 'Tab', shiftKey: false, preventDefault() { prevented++; } });
  assert.equal(modal.document.activeElement, modal.refs[0].current);
  assert.equal(prevented, 2); modal.cleanup(); assert.equal(modal.focus.at(-1), 'trigger');
});

await test('Actual handlers/hooks/repository with mocked HTTP: Confirm calls only existing terminate once', async () => {
  const f = page(); f.open(); const modal = dialogLifecycle(f.dialog());
  find(modal.tree, node => node.type === 'Button' && text(node).startsWith('Delete workspace')).props.onClick();
  f.render(); modal.cleanup(); assert.equal(f.dialog().isOpen, false);
  assert.equal(f.calls.length, 1); assert.equal(f.calls[0].method, 'POST');
  assert.equal(f.calls[0].url, '/sessions/41/terminate');
  assert.equal(f.toasts.length, 0); assert.equal(f.invalidations.length, 0);
  f.calls[0].resolve({ data: report('completed') }); await f.settle();
  assert.equal(f.calls.length, 1); assert.equal(f.invalidations.length, 1);
  assert.deepEqual(f.toasts, [{ kind: 'success', value: 'Session cancelled; workspace cleanup completed. Runtime stop is not verified.' }]);
});

await test('Actual handler with mocked rejection: no success while pending or after failure', async () => {
  const f = page(); f.open(); f.dialog().onConfirm(); f.render();
  assert.equal(f.toasts.length, 0); f.calls[0].reject(new Error('SIMULATED failure')); await f.settle();
  assert.deepEqual(f.toasts, [{ kind: 'error', value: 'Termination outcome is unverified because the request failed or its reply is unavailable. Files may be partially or already removed. Runtime stop is not verified.' }]);
  assert.equal(f.invalidations.length, 0); assert.equal(f.calls.length, 1);
});

await test('Actual handler/hooks/repository: Stop Runtime uses pause without termination', async () => {
  const f = page(); f.card().onPause(); assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].url, '/sessions/41/pause'); assert.equal(f.dialog().isOpen, false);
  f.calls[0].resolve({}); await f.settle(); assert.equal(f.calls.length, 1);
});


await test('Pending termination: repeated confirmation, reopening and selection changes cannot resend', async () => {
  const f = page(); f.open();
  const staleConfirm = f.dialog().onConfirm;
  staleConfirm(); staleConfirm();
  assert.equal(f.calls.length, 1, 'rapid confirmation must dispatch once before rerender');
  f.render(); f.dialog().onCancel(); f.render(); f.open();
  assert.equal(f.dialog().isOpen, false, 'pending session must not reopen');
  staleConfirm(); assert.equal(f.calls.length, 1);
  f.open('42'); assert.equal(f.dialog().isOpen, true);
  f.dialog().onCancel(); f.render();
  staleConfirm(); assert.equal(f.calls.length, 1, 'cancelling another selection must not release A');
  f.open('42'); f.dialog().onConfirm(); f.render();
  assert.equal(f.calls.length, 2);
  assert.equal(f.calls[1].url, '/sessions/42/terminate');
  f.calls[1].resolve({}); await f.settle();
  f.open(); assert.equal(f.dialog().isOpen, false, 'B completion must not release A');
  f.calls[0].resolve({}); await f.settle();
  f.open(); assert.equal(f.dialog().isOpen, true);
  f.dialog().onConfirm(); assert.equal(f.calls.length, 3, 'success must release A');
  f.calls[2].resolve({}); await f.settle();
});

await test('Pending termination: rejection releases only its captured session for fresh confirmation', async () => {
  const f = page(); f.open(); f.dialog().onConfirm(); f.render();
  f.calls[0].reject(new Error('SIMULATED failure')); await f.settle();
  assert.deepEqual(f.toasts, [{ kind: 'error', value: 'Termination outcome is unverified because the request failed or its reply is unavailable. Files may be partially or already removed. Runtime stop is not verified.' }]);
  f.open(); assert.equal(f.dialog().isOpen, true);
  f.dialog().onConfirm(); assert.equal(f.calls.length, 2);
  f.calls[1].resolve({}); await f.settle();
});

await test('Verified no-workspace and failed cleanup propagate through repository/hook/UI with one invalidation', async () => {
  for (const cleanup of ['not_required', 'failed']) {
    const f = page(); f.open(); f.dialog().onConfirm();
    f.calls[0].resolve({ data: { ...report(cleanup), secret: 'PRIVATE-path-token-exception' } }); await f.settle();
    assert.equal(f.calls.length, 1); assert.equal(f.invalidations.length, 1);
    assert.equal(f.toasts.length, 1);
    assert.equal(f.toasts[0].kind, cleanup === 'failed' ? 'warning' : 'success');
    assert.ok(f.toasts[0].value.includes(cleanup === 'failed' ? 'Files may be partially or already removed' : 'no associated workspace'));
    assert.ok(!JSON.stringify(f.toasts).includes('PRIVATE-path-token-exception'));
  }
});

await test('Legacy, malformed, missing, mismatched and inconsistent normal replies remain unverified without resend', async () => {
  const values = [undefined, null, true, {}, [], 'PRIVATE-path-token-exception',
    report('completed', 42), { ...report('completed'), cancelled: false },
    { ...report('completed'), session_id: '41' }, { ...report('completed'), reason: 'PRIVATE-path-token-exception' },
    { ...report('failed'), status: 'success' }, { ...report('completed'), cleanup: 'toString' },
    { ...report('completed'), action: 'delete' }, { ...report('completed'), cleanup: [] }];
  for (const data of values) {
    const f = page(); f.open(); f.dialog().onConfirm();
    f.calls[0].resolve({ data }); await f.settle();
    assert.equal(f.calls.length, 1); assert.equal(f.invalidations.length, 1);
    assert.equal(f.toasts.length, 1); assert.equal(f.toasts[0].kind, 'warning');
    assert.ok(f.toasts[0].value.includes('outcome is unverified'));
    assert.ok(!JSON.stringify(f.toasts).includes('PRIVATE-path-token-exception'));
  }
});

await test('Unavailable reply warns without raw exception or automatic resend', async () => {
  const f = page(); f.open(); f.dialog().onConfirm();
  f.calls[0].reject(new Error('PRIVATE-path-token-exception')); await f.settle();
  assert.equal(f.calls.length, 1); assert.equal(f.invalidations.length, 0);
  assert.equal(f.toasts.length, 1); assert.equal(f.toasts[0].kind, 'error');
  assert.ok(f.toasts[0].value.includes('outcome is unverified'));
  assert.ok(!JSON.stringify(f.toasts).includes('PRIVATE-path-token-exception'));
});

console.log(JSON.stringify({ passed: results.length, evidence: 'Actual React SSR/components/handlers/hooks/repository with mocked DOM/query/HTTP; no browser or deletion', tests: results }));

