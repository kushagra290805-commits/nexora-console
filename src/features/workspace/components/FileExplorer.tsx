import React, { useEffect, useState } from 'react';
import { FolderTree, FileCode, Folder, FolderOpen, AlertCircle, FilePlus, FolderPlus, Edit2, Trash2 } from 'lucide-react';
import { workspaceRepository, type WorkspaceNode, type WorkspaceState, WorkspaceError } from '../../../repositories/workspaceRepository';
import { LoadingSpinner } from '../../../components/feedback/Loading';
import toast from 'react-hot-toast';

interface FileExplorerProps {
  sessionId: string;
  onFileSelect: (path: string) => void;
  refreshTrigger?: number;
  onFileSystemChanged?: () => void;
}

export const FileExplorer: React.FC<FileExplorerProps> = ({ sessionId, onFileSelect, refreshTrigger = 0, onFileSystemChanged }) => {
  const [tree, setTree] = useState<WorkspaceNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorState, setErrorState] = useState<{ state: WorkspaceState; message: string } | null>(null);
  const [activePath, setActivePath] = useState<string | null>(null);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());

  const fetchTree = () => {
    let mounted = true;
    setLoading(true);
    workspaceRepository.getFileTree(sessionId)
      .then(data => {
        if (mounted) {
          setTree(data);
          setErrorState(null);
        }
      })
      .catch(err => {
        if (mounted) {
          if (err instanceof WorkspaceError) {
            setErrorState({ state: err.state, message: err.message });
          } else {
            setErrorState({ state: 'NETWORK_ERROR', message: err.message });
          }
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
      
    return () => { mounted = false; };
  };

  useEffect(() => {
    fetchTree();
  }, [sessionId, refreshTrigger]);

  const handleSelect = (node: WorkspaceNode) => {
    if (node.type === 'folder') {
      const nextExpanded = new Set(expandedFolders);
      if (nextExpanded.has(node.path)) {
        nextExpanded.delete(node.path);
      } else {
        nextExpanded.add(node.path);
      }
      setExpandedFolders(nextExpanded);
      setActivePath(node.path);
    } else {
      setActivePath(node.path);
      onFileSelect(node.path);
    }
  };

  const handleCreate = async (isFolder: boolean) => {
    let basePath = '';
    if (activePath) {
      const activeNode = findNode(tree, activePath);
      if (activeNode?.type === 'folder') {
        basePath = activePath;
      } else {
        basePath = activePath.substring(0, activePath.lastIndexOf('/'));
      }
    }

    const name = prompt(`Enter new ${isFolder ? 'folder' : 'file'} name:`);
    if (!name) return;

    const newPath = basePath ? `${basePath}/${name}` : name;
    
    try {
      await workspaceRepository.createNode(sessionId, newPath, isFolder);
      onFileSystemChanged?.();
    } catch (err: any) {
      toast.error(err.message || 'Failed to create');
    }
  };

  const handleRename = async (path: string) => {
    const name = path.split('/').pop();
    const newName = prompt('Enter new name:', name);
    if (!newName || newName === name) return;

    const basePath = path.substring(0, path.lastIndexOf('/'));
    const newPath = basePath ? `${basePath}/${newName}` : newName;

    try {
      await workspaceRepository.renameNode(sessionId, path, newPath);
      onFileSystemChanged?.();
      // If we rename the active path, we should probably update it, but for now we just rely on refresh
    } catch (err: any) {
      toast.error(err.message || 'Failed to rename');
    }
  };

  const handleDelete = async (path: string) => {
    if (!confirm(`Are you sure you want to delete ${path}?`)) return;

    try {
      await workspaceRepository.deleteNode(sessionId, path);
      if (activePath === path) setActivePath(null);
      onFileSystemChanged?.();
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete');
    }
  };

  const findNode = (nodes: WorkspaceNode[], path: string): WorkspaceNode | null => {
    for (const node of nodes) {
      if (node.path === path) return node;
      if (node.children) {
        const found = findNode(node.children, path);
        if (found) return found;
      }
    }
    return null;
  };

  const renderNode = (node: WorkspaceNode, level: number = 0) => {
    const isFolder = node.type === 'folder';
    const isActive = activePath === node.path;
    const isExpanded = expandedFolders.has(node.path);
    
    return (
      <div key={node.path}>
        <div 
          className={`nx-ide-tree-item ${isActive ? 'active' : ''}`}
          style={{ paddingLeft: `${12 + level * 16}px`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', flex: 1, overflow: 'hidden' }} onClick={() => handleSelect(node)}>
            {isFolder ? (
              isExpanded ? <FolderOpen size={14} className="nx-text-blue" /> : <Folder size={14} className="nx-text-blue" />
            ) : (
              <FileCode size={14} className="nx-text-secondary" />
            )}
            <span style={{ marginLeft: 6, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{node.name}</span>
          </div>
          
          {isActive && (
            <div className="nx-ide-tree-actions flex gap-1 px-1">
              <span onClick={(e) => { e.stopPropagation(); handleRename(node.path); }} className="hover:text-white cursor-pointer" title="Rename">
                <Edit2 size={12} />
              </span>
              <span onClick={(e) => { e.stopPropagation(); handleDelete(node.path); }} className="hover:text-danger cursor-pointer" title="Delete">
                <Trash2 size={12} />
              </span>
            </div>
          )}
        </div>
        {isFolder && isExpanded && node.children && (
          <div>
            {node.children.map(child => renderNode(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  const renderError = () => {
    if (!errorState) return null;
    let message = errorState.message;
    if (errorState.state === 'FEATURE_UNAVAILABLE') {
      message = 'Workspace file system is not ready or unavailable.';
    } else if (errorState.state === 'PERMISSION_DENIED') {
      message = 'You do not have permission to view this workspace.';
    }
    return (
      <div className="nx-empty-state" style={{ padding: '24px 16px' }}>
        <AlertCircle size={24} className="text-secondary opacity-50 nx-mb-2" />
        <span className="text-secondary text-sm text-center" style={{ display: 'block' }}>
          {message}
        </span>
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="nx-ide-panel-header flex justify-between">
        <div className="flex items-center gap-2">
          <FolderTree size={14} /> Explorer
        </div>
        <div className="flex items-center gap-2">
          <span className="cursor-pointer hover:text-white" title="New File" onClick={() => handleCreate(false)}>
            <FilePlus size={14} />
          </span>
          <span className="cursor-pointer hover:text-white" title="New Folder" onClick={() => handleCreate(true)}>
            <FolderPlus size={14} />
          </span>
        </div>
      </div>
      
      <div style={{ flex: 1, overflowY: 'auto', padding: '8px 0' }}>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '24px 0' }}>
            <LoadingSpinner />
          </div>
        ) : errorState ? (
          renderError()
        ) : tree.length === 0 ? (
          <div className="nx-empty-state" style={{ padding: '24px 16px' }}>
            <span className="text-secondary text-sm">Workspace is empty.</span>
          </div>
        ) : (
          tree.map(node => renderNode(node, 0))
        )}
      </div>
    </div>
  );
};
