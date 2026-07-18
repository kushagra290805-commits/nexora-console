import { PREVIEW_REGISTRY } from './registry/previewRegistry';
import { ReactPreviewAdapter } from './frameworks/reactPreview';
import { NextPreviewAdapter } from './frameworks/nextPreview';
import { OdooPreviewAdapter } from './frameworks/odooPreview';

PREVIEW_REGISTRY.register('react', new ReactPreviewAdapter());
PREVIEW_REGISTRY.register('nextjs', new NextPreviewAdapter());
PREVIEW_REGISTRY.register('odoo', new OdooPreviewAdapter());

export { previewRuntime } from './previewRuntime';
export type { PreviewContext, PreviewLifecycleState } from './previewContext';
export type { PreviewResult } from './previewResult';
export type { PreviewSession } from './previewSession';
