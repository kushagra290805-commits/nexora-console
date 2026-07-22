import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Editor } from '@monaco-editor/react';
import { FileCode2, Code2, X, Save } from 'lucide-react';
import { workspaceRepository, type WorkspaceFile, WorkspaceError } from '../../../repositories/workspaceRepository';
import { LoadingSpinner } from '../../../components/feedback/Loading';
import toast from 'react-hot-toast';

interface EditorAreaProps {
  sessionId: string;
  activeFile: string | null;
  onFileClose: (path: string) => void;
  onFileSelect: (path: string) => void;
  onFileSaved: (path: string) => void;
}

interface OpenFile {
  path: string;
  file?: WorkspaceFile;
  loading: boolean;
  error?: string;
  dirtyContent?: string; // If undefined, file is not dirty
}

export const EditorArea: React.FC<EditorAreaProps> = ({ sessionId, activeFile, onFileClose, onFileSelect, onFileSaved }) => {
  const [openFiles, setOpenFiles] = useState<OpenFile[]>([]);
  const loadingPaths = useRef<Set<string>>(new Set());
  const [isSaving, setIsSaving] = useState(false);


  useEffect(() => {
    if (!activeFile) return;

    setOpenFiles(prev => {
      if (prev.find(f => f.path === activeFile)) return prev;
      return [...prev, { path: activeFile, loading: true }];
    });

    if (!loadingPaths.current.has(activeFile)) {
      let needsFetch = true;
      setOpenFiles(prev => {
        const existing = prev.find(f => f.path === activeFile);
        if (existing && !existing.loading && existing.file) {
          needsFetch = false;
        }
        return prev;
      });

      if (needsFetch) {
        loadingPaths.current.add(activeFile);
        workspaceRepository.getFileContent(sessionId, activeFile)
          .then(file => {
            setOpenFiles(prev => prev.map(f => f.path === activeFile ? { ...f, file, loading: false } : f));
          })
          .catch(err => {
            let errMsg = err.message;
            if (err instanceof WorkspaceError) errMsg = err.message;
            setOpenFiles(prev => prev.map(f => f.path === activeFile ? { ...f, error: errMsg, loading: false } : f));
          })
          .finally(() => {
            loadingPaths.current.delete(activeFile);
          });
      }
    }
  }, [activeFile, sessionId]);

  const handleClose = (e: React.MouseEvent, path: string) => {
    e.stopPropagation();
    setOpenFiles(prev => prev.filter(f => f.path !== path));
    onFileClose(path);
  };

  const handleChange = (val: string | undefined) => {
    if (!activeFile || val === undefined) return;
    setOpenFiles(prev => prev.map(f => {
      if (f.path === activeFile && f.file) {
        const isDirty = val !== f.file.content;
        return { ...f, dirtyContent: isDirty ? val : undefined };
      }
      return f;
    }));
  };

  const handleSave = useCallback(async () => {
    if (!activeFile || isSaving) return;
    const currentFile = openFiles.find(f => f.path === activeFile);
    if (!currentFile || currentFile.dirtyContent === undefined) return;

    setIsSaving(true);
    const toastId = toast.loading('Saving...');
    try {
      await workspaceRepository.saveFile(sessionId, activeFile, currentFile.dirtyContent);
      setOpenFiles(prev => prev.map(f => {
        if (f.path === activeFile && f.file) {
          return { ...f, dirtyContent: undefined, file: { ...f.file, content: f.dirtyContent! } };
        }
        return f;
      }));
      toast.success('Saved', { id: toastId });
      onFileSaved(activeFile);
    } catch (err: any) {
      toast.error(err.message || 'Failed to save', { id: toastId });
    } finally {
      setIsSaving(false);
    }
  }, [activeFile, openFiles, sessionId, isSaving, onFileSaved]);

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

  const activeFileData = openFiles.find(f => f.path === activeFile);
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
                  onClick={(e) => handleClose(e, f.path)}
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
            onChange={handleChange}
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
