// F08: actual repository/hook and AST-selected UI handlers; fake HTTP/React only.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';

const preimageIndex = process.argv.indexOf('--preimage-dir');
const preimages = preimageIndex >= 0 ? process.argv[preimageIndex + 1] : null;
const results = [];
const test = async (name, fn) => { await fn(); results.push(name); console.log(`PASS ${name}`); };
const source = (file, before = false) => fs.readFileSync(before
  ? path.join(preimages, `nexora-console__${file.replaceAll('/', '__')}.before`) : file, 'utf8');
const evaluate = (text, filename, imports, globals = {}) => {
  const { outputText } = ts.transpileModule(text, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2023,
  } });
  const module = { exports: {} };
  vm.runInNewContext(outputText, { module, exports: module.exports,
    require: name => { assert.ok(name in imports, `Unexpected import ${name}`); return imports[name]; }, ...globals },
  { filename });
  return module.exports;
};
const handler = (file, globals, before) => {
  const text = source(file, before);
  const tree = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let expression;
  const visit = node => {
    if (ts.isVariableDeclaration(node) && node.name.getText(tree) === 'handleAction') expression = node.initializer;
    ts.forEachChild(node, visit);
  };
  visit(tree);
  assert.ok(expression, 'Actual handleAction must exist');
  return evaluate(`module.exports = ${expression.getText(tree)};`, file, {}, globals);
};
const clone = value => JSON.parse(JSON.stringify(value));
const report = (status = 'unverified') => ({ session_id: 41, action: 'pause', status,
  reason: status === 'failed' ? 'stop_path_error' : 'stop_unverified', runtime_state: 'unverified' });
const unknownMessage = 'Stop outcome is unverified. Runtime state is unverified.';
const failedMessage = 'Stop request encountered an error. Runtime state is unverified.';
const unavailableMessage = 'Stop outcome is unverified because the request failed or its reply is unavailable.';

function page(view, before = false) {
  const calls = [], toasts = [], invalidations = [], pending = [], trace = [];
  const apiClient = {
    post: url => new Promise((resolve, reject) => {
      trace.push(['post', url]); calls.push({ url, resolve, reject });
    }),
    get: () => { throw Error('Queries forbidden'); },
    delete: () => { throw Error('Deletion forbidden'); },
  };
  const file = 'src/repositories/sessionRepository.ts';
  const { sessionRepository } = evaluate(source(file, before), file, { '../api/client': { apiClient } });
  const queryClient = { invalidateQueries: query => {
    const value = clone(query); trace.push(['invalidate', value]); invalidations.push(value);
  } };
  const hookFile = 'src/hooks/queries/useSessions.ts';
  const hooks = evaluate(source(hookFile), hookFile, {
    '@tanstack/react-query': {
      useQueryClient: () => queryClient,
      useMutation: options => ({ mutateAsync: async id => {
        const result = await options.mutationFn(id);
        await options.onSuccess?.(result);
        return result;
      } }),
    },
    '../../repositories/sessionRepository': { sessionRepository },
    '../../constants/queryKeys': { QUERY_KEYS: { SESSIONS: 'sessions' } },
  });
  const toast = Object.assign(value => toasts.push({ kind: 'warning', value }), {
    error: value => toasts.push({ kind: 'error', value }),
    success: value => toasts.push({ kind: 'success', value }),
  });
  const forbidden = { mutateAsync: () => { throw Error('Unexpected non-pause mutation'); } };
  const handle = handler(view === 'sessions' ? 'src/features/sessions/Sessions.tsx'
    : 'src/features/workspace/components/TopToolbar.tsx', {
    toast, session: { id: '41' }, sessionRepository, queryClient,
    setPendingAction: value => { pending.push(value); trace.push(['pending', value]); },
    pendingTerminations: { current: new Set() }, pauseSession: hooks.usePauseSession(),
    resumeSession: forbidden, terminateSession: forbidden, deleteSession: forbidden,
  }, before);
  return { calls, toasts, invalidations, pending, trace, run: () => handle('pause', '41') };
}

await test('Both actual handlers propagate observed stop-path error without claiming runtime liveness', async () => {
  for (const view of ['sessions', 'toolbar']) {
    const f = page(view); const task = f.run();
    assert.equal(f.calls.length, 1); assert.equal(f.calls[0].url, '/sessions/41/pause');
    assert.equal(f.toasts.length, 0);
    f.calls[0].resolve({ data: { ...report('failed'), raw: 'SIMULATED-PRIVATE-EXCEPTION' } }); await task;
    assert.deepEqual(f.toasts, [{ kind: 'error', value: failedMessage }]);
    assert.equal(f.invalidations.length, view === 'sessions' ? 1 : 2);
    assert.equal(f.calls.length, 1);
    assert.ok(!JSON.stringify(f.toasts).includes('SIMULATED-PRIVATE-EXCEPTION'));
  }
});

await test('Normal, inactive, skipped and empty unverified reports stay unverified in both views', async () => {
  for (const view of ['sessions', 'toolbar']) {
    const f = page(view); const task = f.run();
    f.calls[0].resolve({ data: report() }); await task;
    assert.deepEqual(f.toasts, [{ kind: 'warning', value: unknownMessage }]);
    assert.equal(f.calls.length, 1);
    assert.equal(f.invalidations.length, view === 'sessions' ? 1 : 2);
  }
});

await test('Missing, legacy, malformed, foreign and claimed stopped responses never produce success or failure proof', async () => {
  const values = [undefined, null, true, false, {}, [], 'SIMULATED-PRIVATE-EXCEPTION',
    { ...report('failed'), session_id: 42 }, { ...report('failed'), session_id: '41' },
    { ...report('failed'), session_id: true }, { ...report('failed'), action: 'terminate' },
    { ...report('failed'), reason: 'SIMULATED-PRIVATE-EXCEPTION' },
    { ...report('failed'), runtime_state: 'stopped' }, { ...report('failed'), status: 'stopped' },
    { ...report('failed'), status: 'success' }, { ...report('failed'), status: [] }];
  for (const view of ['sessions', 'toolbar']) {
    for (const data of values) {
      const f = page(view); const task = f.run();
      f.calls[0].resolve({ data }); await task;
      assert.deepEqual(f.toasts, [{ kind: 'warning', value: unknownMessage }]);
      assert.equal(f.calls.length, 1);
      assert.equal(f.invalidations.length, view === 'sessions' ? 1 : 2);
    }
    const f = page(view); const task = f.run(); f.calls[0].resolve(undefined); await task;
    assert.deepEqual(f.toasts, [{ kind: 'warning', value: unknownMessage }]);
  }
});

await test('Unavailable transport stays unknown, never retries, preserves rejection invalidation/pending behavior', async () => {
  for (const view of ['sessions', 'toolbar']) {
    const f = page(view); const task = f.run();
    f.calls[0].reject(new Error('SIMULATED-PRIVATE-EXCEPTION')); await task;
    assert.deepEqual(f.toasts, [{ kind: 'error', value: unavailableMessage }]);
    assert.equal(f.invalidations.length, 0); assert.equal(f.calls.length, 1);
    assert.deepEqual(f.pending, view === 'toolbar' ? ['pause', null] : []);
  }
});

if (preimages) {
  await test('Exact preimage handlers preserve application request, invalidation and pending traces', async () => {
    for (const view of ['sessions', 'toolbar']) {
      for (const rejected of [false, true]) {
        const traces = [];
        for (const before of [true, false]) {
          const f = page(view, before); const task = f.run();
          if (rejected) f.calls[0].reject(new Error('SIMULATED unavailable'));
          else f.calls[0].resolve({ data: report('failed') });
          await task; traces.push(f.trace);
        }
        assert.deepEqual(traces[0], traces[1]);
      }
    }
  });
}

console.log(JSON.stringify({ passed: results.length, tests: results,
  evidence: 'Actual source repository/hooks and AST-selected handlers; fake HTTP/query/React; no browser or runtime' }));
