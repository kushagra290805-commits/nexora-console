import type { IFrameworkGenerator } from '../registry/generatorRegistry';
import type { GenerationContext } from '../generationContext';
import { VirtualDirectory } from '../filesystem/virtualDirectory';
import type { BuilderNode } from '../../types/builder/builderNode';

export class ReactGenerator implements IFrameworkGenerator {
  generate(context: GenerationContext): VirtualDirectory {
    const root = new VirtualDirectory(context.manifest.metadata.name || 'react-app');
    
    // 1. Config Files
    root.addFile({ path: '', name: 'package.json', content: this.generatePackageJson(context) });
    root.addFile({ path: '', name: 'tsconfig.json', content: this.generateTsConfig() });
    root.addFile({ path: '', name: 'vite.config.ts', content: this.generateViteConfig() });
    root.addFile({ path: '', name: 'index.html', content: this.generateIndexHtml(context) });
    
    // 2. Src folder
    const src = new VirtualDirectory('src');
    root.addDirectory(src);
    
    src.addFile({ path: '', name: 'main.tsx', content: this.generateMainTsx() });
    src.addFile({ path: '', name: 'App.tsx', content: this.generateAppTsx(context.document) });
    
    // 3. Components / Pages
    const pages = new VirtualDirectory('pages');
    src.addDirectory(pages);

    context.document.children.filter(c => c.type === 'page').forEach((pageNode, idx) => {
      pages.addFile({
        path: '',
        name: `Page${idx}.tsx`,
        content: this.generatePage(pageNode, `Page${idx}`)
      });
    });

    // 4. Assets
    const assets = new VirtualDirectory('assets');
    src.addDirectory(assets);
    
    // 5. Manifest
    root.addFile({ path: '', name: 'nexora-manifest.json', content: JSON.stringify(context.manifest, null, 2) });

    return root;
  }

  private generatePackageJson(context: GenerationContext): string {
    return JSON.stringify({
      name: context.manifest.metadata.name.toLowerCase().replace(/\s+/g, '-'),
      version: "1.0.0",
      private: true,
      dependencies: {
        "react": "^18.2.0",
        "react-dom": "^18.2.0",
        "react-router-dom": "^6.14.0"
      },
      scripts: {
        "dev": "vite",
        "build": "tsc && vite build"
      }
    }, null, 2);
  }

  private generateTsConfig(): string {
    return JSON.stringify({
      compilerOptions: {
        target: "ES2020",
        useDefineForClassFields: true,
        lib: ["ES2020", "DOM", "DOM.Iterable"],
        module: "ESNext",
        skipLibCheck: true,
        moduleResolution: "bundler",
        allowImportingTsExtensions: true,
        resolveJsonModule: true,
        isolatedModules: true,
        noEmit: true,
        jsx: "react-jsx",
        strict: true
      },
      include: ["src"]
    }, null, 2);
  }

  private generateViteConfig(): string {
    return `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
});
`;
  }

  private generateIndexHtml(context: GenerationContext): string {
    return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${context.manifest.metadata.name}</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>`;
  }

  private generateMainTsx(): string {
    return `import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
`;
  }

  private generateAppTsx(document: BuilderNode): string {
    const pages = document.children.filter(c => c.type === 'page');
    const imports = pages.map((_, i) => `import Page${i} from './pages/Page${i}';`).join('\n');
    
    // Simplistic routing logic for react-router-dom
    const routes = pages.map((_, i) => `        <Route path="${i === 0 ? '/' : '/page' + i}" element={<Page${i} />} />`).join('\n');

    return `import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
${imports}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
${routes}
      </Routes>
    </BrowserRouter>
  );
}
`;
  }

  private generatePage(pageNode: BuilderNode, componentName: string): string {
    const renderNode = (node: BuilderNode): string => {
      const styleProps = JSON.stringify(node.properties || {}).replace(/"([^"]+)":/g, '$1:');
      
      if (node.type === 'section') {
        const children = node.children.map(renderNode).join('\n        ');
        return `<section id="${node.id}" style={${styleProps}}>
        ${children}
      </section>`;
      }
      
      if (node.type === 'component') {
        const text = node.properties.text || '';
        return `<div id="${node.id}" style={${styleProps}}>${text}</div>`;
      }
      return '';
    };

    const content = pageNode.children.map(renderNode).join('\n      ');

    return `import React from 'react';

export default function ${componentName}() {
  return (
    <div style={${JSON.stringify(pageNode.properties || {})}}>
      ${content}
    </div>
  );
}
`;
  }
}

