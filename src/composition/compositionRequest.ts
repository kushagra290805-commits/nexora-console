import type { CompositionContext } from './compositionContext';

export interface CompositionRequest {
  id: string;
  context: CompositionContext;
  exportProfile?: 'react' | 'nextjs' | 'static' | 'odoo' | 'docker' | 'vps' | 'kubernetes';
}
