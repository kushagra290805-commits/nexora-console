import type { IFrameworkGenerator } from '../registry/generatorRegistry';
import type { GenerationContext } from '../generationContext';
import { VirtualDirectory } from '../filesystem/virtualDirectory';
import type { BuilderNode } from '../../types/builder/builderNode';

export class NextGenerator implements IFrameworkGenerator {
  generate(context: GenerationContext): VirtualDirectory {
    const root = new VirtualDirectory(context.manifest.metadata.name || 'next-app');
    
    root.addFile({ path: '', name: 'package.json', content: this.generatePackageJson(context) });
    root.addFile({ path: '', name: 'next.config.js', content: this.generateNextConfig() });
    
    const appDir = new VirtualDirectory('app');
    root.addDirectory(appDir);
    
    appDir.addFile({ path: '', name: 'layout.tsx', content: this.generateLayoutTsx() });

    // In Next.js app router, page 0 is page.tsx, page 1 is page1/page.tsx
    context.document.children.filter(c => c.type === 'page').forEach((pageNode, idx) => {
      if (idx === 0) {
        appDir.addFile({ path: '', name: 'page.tsx', content: this.generatePage(pageNode) });
      } else {
        const routeDir = new VirtualDirectory(`page${idx}`);
        appDir.addDirectory(routeDir);
        routeDir.addFile({ path: '', name: 'page.tsx', content: this.generatePage(pageNode) });
      }
    });

    return root;
  }

  private generatePackageJson(context: GenerationContext): string {
    return JSON.stringify({
      name: context.manifest.metadata.name.toLowerCase().replace(/\s+/g, '-'),
      version: "1.0.0",
      dependencies: {
        "next": "latest",
        "react": "latest",
        "react-dom": "latest"
      },
      scripts: {
        "dev": "next dev",
        "build": "next build",
        "start": "next start"
      }
    }, null, 2);
  }

  private generateNextConfig(): string {
    return `/** @type {import('next').NextConfig} */
const nextConfig = {}
module.exports = nextConfig
`;
  }

  private generateLayoutTsx(): string {
    return `export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
`;
  }

  private generatePage(pageNode: BuilderNode): string {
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

    return `export default function Page() {
  return (
    <div style={${JSON.stringify(pageNode.properties || {})}}>
      ${content}
    </div>
  );
}
`;
  }
}
