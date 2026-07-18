import type { IFrameworkGenerator } from '../registry/generatorRegistry';
import type { GenerationContext } from '../generationContext';
import { VirtualDirectory } from '../filesystem/virtualDirectory';
import type { BuilderNode } from '../../types/builder/builderNode';

export class OdooWebsiteGenerator implements IFrameworkGenerator {
  generate(context: GenerationContext): VirtualDirectory {
    const moduleName = context.manifest.metadata.name.toLowerCase().replace(/[^a-z0-9_]/g, '_');
    const root = new VirtualDirectory(moduleName);
    
    root.addFile({ path: '', name: '__manifest__.py', content: this.generateManifest(context, moduleName) });
    root.addFile({ path: '', name: '__init__.py', content: '' });
    
    const viewsDir = new VirtualDirectory('views');
    root.addDirectory(viewsDir);

    // Combine all pages into a single XML file
    const xmlContent = this.generateViewsXml(context.document, moduleName);
    viewsDir.addFile({ path: '', name: 'pages.xml', content: xmlContent });

    const staticDir = new VirtualDirectory('static');
    root.addDirectory(staticDir);
    const srcDir = new VirtualDirectory('src');
    staticDir.addDirectory(srcDir);
    const cssDir = new VirtualDirectory('css');
    srcDir.addDirectory(cssDir);
    cssDir.addFile({ path: '', name: 'style.css', content: '/* Custom Odoo Styles */\n' });

    return root;
  }

  private generateManifest(context: GenerationContext, moduleName: string): string {
    return `{
    'name': '${context.manifest.metadata.name}',
    'description': 'Generated Odoo Website Module',
    'version': '1.0',
    'depends': ['website'],
    'data': [
        'views/pages.xml',
    ],
    'assets': {
        'web.assets_frontend': [
            '/${moduleName}/static/src/css/style.css',
        ],
    },
    'installable': True,
    'application': False,
}`;
  }

  private generateViewsXml(document: BuilderNode, moduleName: string): string {
    const renderNode = (node: BuilderNode): string => {
      // In Odoo, we use standard HTML with classes. Inline styles converted to string.
      const styles = Object.entries(node.properties || {}).map(([k, v]) => `${k}:${v}`).join(';');
      const styleAttr = styles ? ` style="${styles}"` : '';

      if (node.type === 'section') {
        const children = node.children.map(renderNode).join('\n            ');
        return `<section id="${node.id}"${styleAttr}>\n            ${children}\n          </section>`;
      }
      
      if (node.type === 'component') {
        const text = node.properties.text || '';
        return `<div id="${node.id}"${styleAttr}>${text}</div>`;
      }
      return '';
    };

    const pages = document.children.filter(c => c.type === 'page');
    const records = pages.map((pageNode, idx) => {
      const content = pageNode.children.map(renderNode).join('\n          ');
      const url = idx === 0 ? '/' : `/page${idx}`;
      return `    <record id="page_${idx}" model="website.page">
        <field name="name">${pageNode.name || `Page ${idx}`}</field>
        <field name="url">${url}</field>
        <field name="is_published">True</field>
        <field name="type">qweb</field>
        <field name="key">${moduleName}.page_${idx}</field>
        <field name="arch" type="xml">
            <t name="${pageNode.name || `Page ${idx}`}" t-name="${moduleName}.page_${idx}">
                <t t-call="website.layout">
                    <div id="wrap" class="oe_structure oe_empty">
                        <div style="${Object.entries(pageNode.properties || {}).map(([k,v]) => `${k}:${v}`).join(';')}">
                          ${content}
                        </div>
                    </div>
                </t>
            </t>
        </field>
    </record>`;
    }).join('\n\n');

    return `<?xml version="1.0" encoding="utf-8"?>
<odoo>
<data>
${records}
</data>
</odoo>`;
  }
}
