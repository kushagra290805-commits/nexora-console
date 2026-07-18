import type { IDEContext } from './ideContext';

export interface IDERequest<T = any> {
  id: string;
  action: 'Connect' | 'Disconnect' | 'OpenWorkspace' | 'SyncFiles' | 'SyncDiagnostics';
  payload?: T;
  context: IDEContext;
}
