// Exercise the real toolbar callback and repository transport without a server.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function load(path, imports) {
  const source = fs.readFileSync(path, 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  } });
  const module = { exports: {} };
  vm.runInNewContext(outputText, { module, exports: module.exports, require(name) {
    assert.ok(name in imports, `Unexpected import: ${name}`);
    return imports[name];
  } }, { filename: path });
  return module.exports;
}
const requests = [];
const repository = load('src/repositories/sessionRepository.ts', {
  '../api/client': { apiClient: { post: async path => { requests.push(path); } } },
});
const jsx = (type, props) => ({ type, props: props || {} });
const React = { useState: () => [null, () => {}], useEffect: () => {} };
const { TopToolbar } = load('src/features/workspace/components/TopToolbar.tsx', {
  'react': { __esModule: true, default: React, ...React },
  'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
  '../../../components/ui/Badge': { Badge: 'Badge' },
  '../../../components/ui/Button': { Button: 'Button' },
  'lucide-react': Object.fromEntries(['Play','Pause','RotateCw','Square','Settings','Activity','ArrowLeft','Undo','Redo'].map(x => [x, x])),
  '../../../repositories/sessionRepository': repository,
  '@tanstack/react-query': { useQueryClient: () => ({ invalidateQueries() {} }) },
  'react-hot-toast': { __esModule: true, default: { error(message) { throw Error(message); } } },
  'react-router-dom': { useNavigate: () => () => {} },
  '../../../constants/routes': { ROUTES: { PRIVATE: {} } },
});
const tree = TopToolbar({ session: { id: 'isolated-stop-fixture', runtimeState: 'running' } });
function find(node) {
  if (!node || typeof node !== 'object') return null;
  if (node.props?.['aria-label'] === 'Stop Runtime') return node;
  for (const child of [node.props?.children].flat(Infinity)) { const found = find(child); if (found) return found; }
  return null;
}
const stop = find(tree);
assert.ok(stop, 'Stop Runtime control exists');
assert.equal(stop.props.disabled, false);
await stop.props.onClick();
assert.deepEqual(requests, ['/sessions/isolated-stop-fixture/pause']);
console.log('PASS: Stop Runtime invokes the existing non-destructive stop boundary; terminate is never called.');
