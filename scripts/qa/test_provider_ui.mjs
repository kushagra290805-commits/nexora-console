import { build } from 'vite';
import react from '@vitejs/plugin-react';
import { spawnSync } from 'node:child_process';
const outDir = 'node_modules/.cache/provider-ui-tests';
await build({ configFile: false, plugins: [react()], logLevel: 'warn', build: {
  ssr: 'scripts/qa/provider_ui_states.tsx', outDir, emptyOutDir: true,
  rollupOptions: { output: { entryFileNames: 'states.mjs' } },
} });
const result = spawnSync(process.execPath, [`${outDir}/states.mjs`], { stdio: 'inherit' });
process.exitCode = result.status ?? 1;
