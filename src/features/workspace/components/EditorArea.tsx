import React, { useEffect, useLayoutEffect, useState, useRef, useCallback } from 'react';
import { Editor } from '@monaco-editor/react';
import { FileCode2, Code2, X, Save } from 'lucide-react';
import { workspaceRepository, type WorkspaceFile, WorkspaceError } from '../../../repositories/workspaceRepository';
import { LoadingSpinner } from '../../../components/feedback/Loading';
import toast from 'react-hot-toast';
import { authService } from '../../../services/authService';
import { useAuthStore } from '../../../stores/authStore';
import { ReviewFixtureControl } from './ReviewFixtureControl';

interface EditorAreaProps {
  sessionId: string;
  activeFile: string | null;
  onFileClose: (path: string) => void;
  onFileSelect: (path: string) => void;
  onFileSaved: (path: string) => void;
}

interface EditorEpoch {
  token: symbol;
  sessionId: string;
}

interface FileLoad {
  token: symbol;
  epoch: EditorEpoch;
  baselineRevision: number;
  editRevision: number;
}

interface OpenFile {
  id: symbol;
  path: string;
  file?: WorkspaceFile;
  loading: boolean;
  error?: string;
  dirtyContent?: string; // If undefined, file is not dirty
  baselineRevision: number;
  editRevision: number;
  load?: FileLoad;
}

interface FileSave {
  token: symbol;
  epoch: EditorEpoch;
  entryId: symbol;
  path: string;
  submitted: string;
  toastId?: string;
}

const updateEntry = (files: OpenFile[], id: symbol, transition: (file: OpenFile) => OpenFile): OpenFile[] => {
  const index = files.findIndex(file => file.id === id);
  if (index === -1) return files;
  const next = transition(files[index]);
  return next === files[index] ? files : files.map((file, i) => i === index ? next : file);
};

const settleLoad = (files: OpenFile[], id: symbol, load: FileLoad, file?: WorkspaceFile, error?: string): OpenFile[] =>
  updateEntry(files, id, current => {
    if (current.load !== load) return current;
    const finished = { ...current, load: undefined, loading: false };
    // Stale data still finishes its own bookkeeping, never a newer load's.
    if (current.baselineRevision !== load.baselineRevision || current.editRevision !== load.editRevision) return finished;
    if (!file) return { ...finished, error };
    return {
      ...finished, file: { ...file }, error: undefined,
      dirtyContent: current.dirtyContent === file.content ? undefined : current.dirtyContent,
      baselineRevision: current.baselineRevision + 1,
    };
  });

const acknowledgeSave = (files: OpenFile[], save: FileSave): OpenFile[] =>
  updateEntry(files, save.entryId, current => {
    if (!current.file) return current;
    const latest = current.dirtyContent !== undefined ? current.dirtyContent : current.file.content;
    return {
      ...current, file: { ...current.file, content: save.submitted },
      dirtyContent: latest === save.submitted ? undefined : latest,
      baselineRevision: current.baselineRevision + 1,
    };
  });

const optionalNotification = (action: () => unknown, onFailure: () => void = () => undefined) => {
  const fail = () => { try { onFailure(); } catch { /* Notification cleanup is optional too. */ } };
  try { void Promise.resolve(action()).catch(fail); } catch { fail(); }
};

const dismissSaveToast = (save: FileSave) => {
  const id = save.toastId;
  if (id !== undefined) optionalNotification(() => toast.dismiss(id));
};

const useEditorFiles = ({ sessionId, activeFile, onFileClose, onFileSaved }: Omit<EditorAreaProps, 'onFileSelect'>) => {
  const filesRef = useRef<OpenFile[]>([]);
  const filesSessionRef = useRef(sessionId);
  const epochRef = useRef<EditorEpoch | null>(null);
  const saveRef = useRef<FileSave | null>(null);
  const callbacksRef = useRef({ sessionId, onFileClose, onFileSaved });
  const [openFiles, setOpenFiles] = useState<OpenFile[]>([]);
  const [epoch, setEpoch] = useState<EditorEpoch | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const publish = useCallback((transition: (files: OpenFile[]) => OpenFile[]) => {
    const previous = filesRef.current;
    const next = transition(previous);
    filesRef.current = next;
    if (epochRef.current && next !== previous) setOpenFiles(next);
  }, []);

  useLayoutEffect(() => {
    callbacksRef.current = { sessionId, onFileClose, onFileSaved };
  }, [sessionId, onFileClose, onFileSaved]);

  useLayoutEffect(() => {
    const currentEpoch = { token: Symbol('editor-epoch'), sessionId };
    epochRef.current = currentEpoch;
    if (filesSessionRef.current !== sessionId) {
      filesRef.current = [];
      filesSessionRef.current = sessionId;
    }
    setEpoch(currentEpoch);
    setOpenFiles(filesRef.current);
    setIsSaving(saveRef.current !== null);
    return () => {
      if (epochRef.current !== currentEpoch) return;
      epochRef.current = null;
      // Retire loads, but keep an unsettled save's gate through effect replay.
      filesRef.current = filesRef.current.map(file => file.load?.epoch === currentEpoch
        ? { ...file, load: undefined, loading: false } : file);
      const pending = saveRef.current;
      if (pending?.epoch === currentEpoch) dismissSaveToast(pending);
    };
  }, [sessionId]);

  useEffect(() => {
    if (!activeFile || !epoch || epochRef.current !== epoch) return;
    let entry = filesRef.current.find(file => file.path === activeFile);
    if (!entry) {
      entry = { id: Symbol('open-file'), path: activeFile, loading: false, baselineRevision: 0, editRevision: 0 };
      const created = entry;
      publish(files => [...files, created]);
    }
    if (entry.file || entry.load) return;
    const id = entry.id;
    const load = {
      token: Symbol('file-load'), epoch,
      baselineRevision: entry.baselineRevision, editRevision: entry.editRevision,
    };
    publish(files => updateEntry(files, id, current => ({ ...current, load, loading: true, error: undefined })));
    const read = async () => {
      let file: WorkspaceFile | undefined;
      let error: string | undefined;
      try { file = await workspaceRepository.getFileContent(epoch.sessionId, activeFile); }
      catch (err: any) { error = err instanceof WorkspaceError ? err.message : err?.message || 'Failed to load file'; }
      if (epochRef.current === epoch) publish(files => settleLoad(files, id, load, file, error));
    };
    void read();
  }, [activeFile, epoch, publish]);

  const ownsEntry = useCallback((owner: EditorEpoch | null, id: symbol | undefined) =>
    owner !== null && epochRef.current === owner && id !== undefined && filesRef.current.some(file => file.id === id), []);

  const handleClose = useCallback((e: React.MouseEvent, owner: EditorEpoch | null, id: symbol) => {
    e.stopPropagation();
    if (!ownsEntry(owner, id)) return;
    const entry = filesRef.current.find(file => file.id === id)!;
    publish(files => files.filter(file => file.id !== id));
    const pending = saveRef.current;
    if (pending?.entryId === id) dismissSaveToast(pending);
    callbacksRef.current.onFileClose(entry.path);
  }, [ownsEntry, publish]);

  const handleChange = useCallback((owner: EditorEpoch | null, id: symbol | undefined, value: string | undefined) => {
    if (value === undefined || !ownsEntry(owner, id)) return;
    publish(files => updateEntry(files, id!, current => current.file ? {
      ...current, dirtyContent: value === current.file.content ? undefined : value,
      editRevision: current.editRevision + 1,
    } : current));
  }, [ownsEntry, publish]);

  const save = useCallback(async (owner: EditorEpoch | null, id: symbol | undefined) => {
    if (!ownsEntry(owner, id) || saveRef.current) return false;
    const entry = filesRef.current.find(file => file.id === id)!;
    if (!entry.file || entry.dirtyContent === undefined) return false;
    const operation: FileSave = {
      token: Symbol('file-save'), epoch: owner!, entryId: entry.id,
      path: entry.path, submitted: entry.dirtyContent,
    };
    saveRef.current = operation;
    setIsSaving(true);
    const ownsAcknowledgment = () => saveRef.current === operation && ownsEntry(operation.epoch, operation.entryId);
    try {
      try { operation.toastId = toast.loading('Saving...'); } catch { /* Saving does not depend on notifications. */ }
      let failed = false;
      let failure: any;
      try { await workspaceRepository.saveFile(operation.epoch.sessionId, operation.path, operation.submitted); }
      catch (err) { failed = true; failure = err; }
      if (!ownsAcknowledgment()) {
        dismissSaveToast(operation);
        return;
      }
      if (failed) {
        optionalNotification(() => toast.error(failure?.message || 'Failed to save', { id: operation.toastId }),
          () => dismissSaveToast(operation));
        return failure instanceof WorkspaceError && failure.state === 'SAVE_REAUTH_REQUIRED';
      } else {
        publish(files => acknowledgeSave(files, operation));
        optionalNotification(() => toast.success('Saved', { id: operation.toastId }), () => dismissSaveToast(operation));
        if (ownsAcknowledgment() && callbacksRef.current.sessionId === operation.epoch.sessionId) {
          const callback = callbacksRef.current.onFileSaved;
          optionalNotification(() => callback(operation.path));
        }
      }
    } finally {
      if (saveRef.current === operation) {
        saveRef.current = null;
        if (epochRef.current) setIsSaving(false);
      }
    }
  }, [ownsEntry, publish]);

  return { openFiles, epoch, isSaving, handleClose, handleChange, save };
};

export const EditorArea: React.FC<EditorAreaProps> = ({ sessionId, activeFile, onFileClose, onFileSelect, onFileSaved }) => {
  const { openFiles, epoch, isSaving, handleClose, handleChange, save } = useEditorFiles({ sessionId, activeFile, onFileClose, onFileSaved });
  const activeFileData = openFiles.find(f => f.path === activeFile);
  const [reauth, setReauth] = useState<{ epoch: EditorEpoch; username: string; role: string; token: string } | null>(null);
  const [reauthBusy, setReauthBusy] = useState(false);
  const [reauthError, setReauthError] = useState('');
  const reauthPending = useRef(false);
  const activeEpoch = useRef(epoch);
  useLayoutEffect(() => { activeEpoch.current = epoch; }, [epoch]);
  const handleSave = useCallback(async () => {
    const actor = useAuthStore.getState().user;
    const token = localStorage.getItem('nexora_token');
    if (await save(epoch, activeFileData?.id) && actor && token && epoch === activeEpoch.current) {
      setReauthError('');
      setReauth({ epoch: epoch!, username: actor.username, role: actor.role, token });
    }
  }, [save, epoch, activeFileData?.id]);
  const handleReauth = useCallback(async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (reauthPending.current || !reauth || activeEpoch.current !== reauth.epoch) return;
    const form = event.currentTarget;
    const password = form.elements.namedItem('save-password') as HTMLInputElement;
    const value = password.value;
    if (!value) return;
    password.value = '';
    const isCurrent = () => activeEpoch.current === reauth.epoch &&
      localStorage.getItem('nexora_token') === reauth.token &&
      useAuthStore.getState().user?.username === reauth.username &&
      useAuthStore.getState().user?.role === reauth.role;
    reauthPending.current = true;
    setReauthBusy(true);
    setReauthError('');
    try {
      if (!isCurrent()) throw new Error('Session changed');
      const result = await authService.login({ username: reauth.username, password: value });
      if (!isCurrent() || result?.username !== reauth.username || result.role !== reauth.role || !result.access_token) {
        throw new Error('Session changed');
      }
      localStorage.setItem('nexora_token', result.access_token);
      setReauth(null);
      toast.success('Signed in. Click Save to submit your draft.');
    } catch {
      if (activeEpoch.current === reauth.epoch) setReauthError('Could not renew this session. Your draft has not been submitted.');
    } finally {
      reauthPending.current = false;
      setReauthBusy(false);
    }
  }, [reauth]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSave]);

  const getLanguage = (path: string) => {
    const ext = path.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'js': case 'jsx': return 'javascript';
      case 'ts': case 'tsx': return 'typescript';
      case 'json': return 'json';
      case 'html': return 'html';
      case 'css': return 'css';
      case 'md': return 'markdown';
      case 'py': return 'python';
      default: return 'plaintext';
    }
  };

  const isDirty = activeFileData?.dirtyContent !== undefined;

  return (
    <div className="nx-ide-editor-area">
      <div className="nx-ide-tabs" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1e1e1e' }}>
        <div style={{ display: 'flex', flex: 1, overflowX: 'auto' }}>
          {openFiles.map(f => {
            const isTabDirty = f.dirtyContent !== undefined;
            return (
              <div 
                key={f.path} 
                className={`nx-ide-tab ${f.path === activeFile ? 'active' : ''}`}
                onClick={() => onFileSelect(f.path)}
              >
                <FileCode2 size={14} className={f.path === activeFile ? "nx-text-blue" : "nx-text-secondary"} />
                {f.path.split('/').pop()}
                {isTabDirty && <span className="nx-text-blue nx-ml-1" style={{ fontSize: 16, lineHeight: 1 }}>*</span>}
                <span 
                  className="nx-ml-2 hover:bg-gray-700 rounded p-1 cursor-pointer flex items-center justify-center" 
                  onClick={(e) => handleClose(e, epoch, f.id)}
                >
                  <X size={12} />
                </span>
              </div>
            );
          })}
        </div>
        {activeFile && (
          <div style={{ padding: '0 8px' }}>
            <button 
              className={`nx-btn nx-btn-ghost nx-btn-sm ${!isDirty ? 'opacity-50' : ''}`} 
              onClick={handleSave}
              disabled={!isDirty || isSaving}
              title="Save (Ctrl+S)"
            >
              <Save size={14} className="nx-mr-1" />
              Save
            </button>
          </div>
        )}
      </div>
      
      <ReviewFixtureControl key={sessionId} sessionId={sessionId} />
      {reauth && reauth.epoch === epoch && (
        <form onSubmit={handleReauth} aria-label="Sign in again to save">
          <p>{'Sign in again as ' + reauth.username + '. Your unsaved edits will stay here.'}</p>
          <label>
            Password
            <input name="save-password" type="password" autoComplete="current-password" required disabled={reauthBusy} />
          </label>
          <button type="submit" disabled={reauthBusy}>{reauthBusy ? 'Signing in…' : 'Sign in again'}</button>
          <button type="button" disabled={reauthBusy} onClick={() => setReauth(null)}>Not now</button>
          {reauthError && <p role="alert">{reauthError}</p>}
        </form>
      )}
      <div style={{ flex: 1, position: 'relative' }}>
        {!activeFile ? (
          <div className="nx-empty-state" style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <Code2 size={48} className="text-secondary opacity-30 nx-mb-4" />
            <span className="text-secondary opacity-70">Select a file to start coding</span>
          </div>
        ) : activeFileData?.loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
            <LoadingSpinner />
          </div>
        ) : activeFileData?.error ? (
          <div className="nx-empty-state" style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <span className="text-danger">{activeFileData.error}</span>
          </div>
        ) : (
          <Editor
            height="100%"
            path={activeFile} // Enables Monaco multi-model tracking automatically
            language={getLanguage(activeFile)}
            theme="vs-dark"
            value={activeFileData?.dirtyContent !== undefined ? activeFileData.dirtyContent : (activeFileData?.file?.content || '')}
            onChange={(value) => handleChange(epoch, activeFileData?.id, value)}
            options={{
              minimap: { enabled: false },
              fontSize: 13,
              fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
              padding: { top: 16 },
              readOnly: activeFileData?.file?.readonly || false,
              wordWrap: 'on'
            }}
          />
        )}
      </div>
    </div>
  );
};
