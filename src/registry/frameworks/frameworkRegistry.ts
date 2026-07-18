export interface FrameworkModel {
  id: string;
  displayName: string;
  description: string;
}

export const FRAMEWORKS_REGISTRY: FrameworkModel[] = [
  {
    id: 'react',
    displayName: 'React',
    description: 'React 19 Single Page Application'
  },
  {
    id: 'nextjs',
    displayName: 'Next.js',
    description: 'Next.js Server-Side Rendered Application'
  },
  {
    id: 'odoo-website',
    displayName: 'Odoo Website',
    description: 'Odoo Native Website Builder format'
  }
];
