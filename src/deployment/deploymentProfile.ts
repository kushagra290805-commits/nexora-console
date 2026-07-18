export type DeploymentTarget = 'Static Hosting' | 'Node Hosting' | 'Docker' | 'VPS' | 'Serverless' | 'ERP';

export interface DeploymentProfile {
  id: string;
  name: string;
  description: string;
  target: DeploymentTarget;
  supportedFrameworks: string[];
}

export const DEPLOYMENT_PROFILES: DeploymentProfile[] = [
  {
    id: 'static-hosting',
    name: 'Static Web Hosting',
    description: 'Deploys static files (HTML, CSS, JS) to a CDN.',
    target: 'Static Hosting',
    supportedFrameworks: ['react', 'nextjs'] // next export
  },
  {
    id: 'node-hosting',
    name: 'Node Application Hosting',
    description: 'Managed Node.js runtime environment.',
    target: 'Node Hosting',
    supportedFrameworks: ['react', 'nextjs']
  },
  {
    id: 'erp',
    name: 'Nexora ERP Native',
    description: 'Deploys as an Odoo module directly into the ERP environment.',
    target: 'ERP',
    supportedFrameworks: ['odoo-website']
  }
];
