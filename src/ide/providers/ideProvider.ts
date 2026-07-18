import type { IDERequest } from '../ideRequest';
import type { IDEResult } from '../ideResult';
import type { IDESession } from '../ideSession';

export interface IIDEProvider {
  id: string;
  name: string;
  
  connect(session: IDESession, request: IDERequest): Promise<IDEResult>;
  disconnect(session: IDESession, request: IDERequest): Promise<IDEResult>;
  openWorkspace(session: IDESession, request: IDERequest): Promise<IDEResult>;
  syncFiles(session: IDESession, request: IDERequest): Promise<IDEResult>;
  syncDiagnostics(session: IDESession, request: IDERequest): Promise<IDEResult>;
}
