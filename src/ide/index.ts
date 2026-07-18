import { IDE_REGISTRY } from './registry/ideRegistry';
import { AntigravityProvider } from './providers/antigravityProvider';
import { VSCodeProvider } from './providers/vscodeProvider';
import { CursorProvider } from './providers/cursorProvider';
import { WindsurfProvider } from './providers/windsurfProvider';

IDE_REGISTRY.register(new AntigravityProvider());
IDE_REGISTRY.register(new VSCodeProvider());
IDE_REGISTRY.register(new CursorProvider());
IDE_REGISTRY.register(new WindsurfProvider());

export * from './ideContext';
export * from './ideRequest';
export * from './ideResponse';
export * from './ideResult';
export * from './ideSession';
export * from './ideContextBuilder';
export * from './workspaceSync';
export * from './ideManager';
