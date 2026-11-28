import React, { useState, useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { Session } from '../../types/session';
import { TopToolbar } from './components/TopToolbar';
import { FileExplorer } from './components/FileExplorer';
import { EditorArea } from './components/EditorArea';
import { BottomPanelArea } from './components/BottomPanelArea';
import { PreviewPanel } from './components/PreviewPanel';
import { AIAssistantPanel } from './components/AIAssistantPanel';
import { PlanningWorkspace } from './components/PlanningWorkspace';
import { ActivityBar, type SidebarView } from './components/ActivityBar';
import { SourceControlPanel } from './components/SourceControlPanel';
import { InspectorPanel } from './components/InspectorPanel';
import { useBuilderStore } from '../../stores/builderStore';
import { workspaceRepository } from '../../repositories/workspaceRepository';
import { QUERY_KEYS } from '../../constants/queryKeys';
import toast from 'react-hot-toast';
import './IDEWorkspace.css';

interface BuilderWorkspaceProps {
  session: Session;
}

export const BuilderWorkspace: React.FC<BuilderWorkspaceProps> = ({ session }) => {
  const queryClient = useQueryClient();
  const [activeFile, setActiveFile] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'visual' | 'code'>('visual');
  const [activeSidebarView, setActiveSidebarView] = useState<SidebarView>('inspector');
  const [isPlanningMode, setIsPlanningMode] = useState(false);
  const [previewRefreshTrigger, setPreviewRefreshTrigger] = useState(0);
  const [explorerRefreshTrigger, setExplorerRefreshTrigger] = useState(0);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const [themeData, setThemeData] = useState<any>(null);
  const opCounterRef = useRef(0);
  const activeOpsRef = useRef<Set<number>>(new Set());
  const opTimersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());
  const compositionSeqRef = useRef(0);
  const reviewKey = [QUERY_KEYS.SESSIONS, session.id];
  const reviewQuery = queryClient.getQueryState(reviewKey);
  const reviewSession = queryClient.getQueryData<Session>(reviewKey);
  const reviewConfirmed = reviewQuery?.status === 'success' && reviewQuery.fetchStatus === 'idle' &&
    reviewSession?.id === session.id && reviewSession.review === session.review &&
    reviewSession.activeVersionId === session.activeVersionId;
  
  const invalidateComposition = React.useCallback(() => { ++compositionSeqRef.current; }, []);
  const fetchComposition = React.useCallback(async (clearOnError = false) => {
    const seq = ++compositionSeqRef.current;
    const targetSessionId = session.id;
    try {
      const composition = await workspaceRepository.getComposition(targetSessionId);
      if (seq !== compositionSeqRef.current) return;
      const layoutData = composition.layout_data || {};
      const treeData = composition.component_tree_data || {};
      const editorProps = treeData.editor_props || {};
      setThemeData(composition.theme_data || null);
      
      const rootDoc: any = {
        id: 'root',
        type: 'document',
        schemaVersion: '1.0',
        children: []
      };
      const validNodeIds = new Set<string>(['root']);
      
      Object.entries(layoutData).forEach(([pageId, pageData]: [string, any]) => {
        if (pageData && pageData.type === 'page') {
          validNodeIds.add(pageId);
          const pageNode: any = {
            id: pageId,
            type: 'page',
            name: pageData.path,
            parentId: 'root',
            children: []
          };
          
          const sections = pageData.sections || [];
          const instances = pageData.section_instances || [];
          
          for (let i = 0; i < instances.length; i++) {
            const instId = instances[i];
            const provider = sections[i];
            validNodeIds.add(instId);
            pageNode.children.push({
              id: instId,
              type: 'section',
              name: provider,
              parentId: pageId,
              children: [],
              properties: editorProps[instId] || {}
            });
          }
          rootDoc.children.push(pageNode);
        }
      });
      
      useBuilderStore.setState((prev) => ({
        activeDocument: rootDoc,
        selectedNodeIds: prev.selectedNodeIds.filter((id) => validNodeIds.has(id)),
        hoveredNodeId: prev.hoveredNodeId && validNodeIds.has(prev.hoveredNodeId) ? prev.hoveredNodeId : null,
      }));
      setCanUndo(!!composition.can_undo);
      setCanRedo(!!composition.can_redo);
    } catch (err) {
      if (seq !== compositionSeqRef.current) return;
      if (clearOnError) {
        setThemeData(null);
        setCanUndo(false);
        setCanRedo(false);
        useBuilderStore.setState({
          activeDocument: null,
          selectedNodeIds: [],
          hoveredNodeId: null,
        });
      }
      console.error("Failed to hydrate canonical composition", err);
    }
  }, [session.id]);

  // Isolate state to the current session
  useEffect(() => {
    setActiveFile(null);
    setIsPlanningMode(false);
    setThemeData(null);
    setCanUndo(false);
    setCanRedo(false);
    useBuilderStore.setState({
      activeDocument: null,
      selectedNodeIds: [],
      hoveredNodeId: null,
    });
    void fetchComposition(true);
    return invalidateComposition;
  }, [session.id, fetchComposition, invalidateComposition]);

  useEffect(() => {
    if (viewMode === 'visual') {
      setActiveSidebarView('inspector');
    } else {
      setActiveSidebarView('explorer');
    }
  }, [viewMode]);

  // Each in-flight operation receives a unique opId so late responses or timeouts
  // cannot clear state for newer operations.
  const beginMutation = (): number => {
    const reviewKey = [QUERY_KEYS.SESSIONS, session.id];
    void queryClient.cancelQueries({ queryKey: reviewKey });
    queryClient.setQueryData<Session | null>(reviewKey, current => current ? { ...current, review: null } : current);
    const opId = ++opCounterRef.current;
    activeOpsRef.current.add(opId);
    setIsMutating(true);

    const timer = setTimeout(async () => {
      if (activeOpsRef.current.has(opId)) {
        activeOpsRef.current.delete(opId);
        opTimersRef.current.delete(opId);
        // Explicitly report local timeout with unknown server outcome (not a confirmed server error)
        toast.error(
          'Mutation timed out with an unknown server outcome. Reconciling with server...',
          { duration: 4000 }
        );
        // Safely reconcile client state with canonical server state before permitting un-reconciled mutations
        try {
          await fetchComposition();
          setPreviewRefreshTrigger(Date.now());
        } catch (e) {
          console.error('Reconciliation after timeout failed', e);
        } finally {
          void queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.SESSIONS, session.id] });
          setIsMutating(activeOpsRef.current.size > 0);
        }
      }
    }, 35000);

    opTimersRef.current.set(opId, timer);
    return opId;
  };

  const endMutation = (opId?: number): boolean => {
    if (opId !== undefined) {
      const timer = opTimersRef.current.get(opId);
      if (timer) {
        clearTimeout(timer);
        opTimersRef.current.delete(opId);
      }
      if (!activeOpsRef.current.has(opId)) {
        // Late response from an operation that already timed out or was reconciled;
        // Do NOT decrement or clear state for newer operations!
        return false;
      }
      activeOpsRef.current.delete(opId);
    } else {
      const first = activeOpsRef.current.values().next().value;
      if (first !== undefined) {
        const timer = opTimersRef.current.get(first);
        if (timer) clearTimeout(timer);
        opTimersRef.current.delete(first);
        activeOpsRef.current.delete(first);
      }
    }
    void queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.SESSIONS, session.id] });
    setIsMutating(activeOpsRef.current.size > 0);
    return true;
  };

  useEffect(() => () => {
    opTimersRef.current.forEach(timer => clearTimeout(timer));
    opTimersRef.current.clear();
  }, []);

  const refreshCanonicalState = () => {
    try {
      void fetchComposition();
      setPreviewRefreshTrigger(Date.now());
    } catch (err) {
      console.error('Refresh after mutation failed', err);
    }
  };

  const handleMutationSuccess = (opId?: number) => {
    const wasActive = endMutation(opId);
    if (wasActive) {
      refreshCanonicalState();
    }
  };

  // Rejected: restore canonical state in client and release the loading state.
  const handleMutationError = (_err?: any, opId?: number) => {
    const wasActive = endMutation(opId);
    if (wasActive) {
      void fetchComposition();
    }
  };

  const handleFileClose = (path: string) => {
    if (activeFile === path) {
      setActiveFile(null);
    }
  };

  const handleFileSaved = (_path: string) => {
    setPreviewRefreshTrigger(Date.now());
  };

  const handleFileSystemChanged = () => {
    setExplorerRefreshTrigger(Date.now());
  };

  const runHistoryOperation = async (
    op: (id: string) => Promise<void>,
    successMessage: string,
    failureMessage: string
  ) => {
    if (historyLoading || activeOpsRef.current.size > 0) return;
    setHistoryLoading(true);
    const opId = beginMutation();
    let ok = false;
    try {
      await op(session.id);
      ok = true;
    } catch (err: any) {
      // Selection is intentionally left untouched on failure.
      toast.error(err?.message || failureMessage);
      void fetchComposition();
    } finally {
      endMutation(opId);
      setHistoryLoading(false);
    }
    if (ok) {
      refreshCanonicalState();
      toast.success(successMessage);
    }
  };

  const handleUndo = () =>
    runHistoryOperation(workspaceRepository.undoComposition, 'Reverted to previous version', 'Undo failed');

  const handleRedo = () =>
    runHistoryOperation(workspaceRepository.redoComposition, 'Restored version', 'Redo failed');

  const reconcileWorkspaceState = () => {
    void fetchComposition();
    setPreviewRefreshTrigger(Date.now());
    setExplorerRefreshTrigger(Date.now());
    void queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.SESSIONS] });
  };

  const handleReturnFromPlanning = () => {
    setIsPlanningMode(false);
  };

  const handleGenerationComplete = () => {
    setIsPlanningMode(false);
    setViewMode('visual');
    setActiveSidebarView('inspector');
    reconcileWorkspaceState();
  };

  if (isPlanningMode) {
    return (
      <PlanningWorkspace 
        sessionId={session.id.toString()} 
        initialBusinessName={session.projectId || session.name}
        onReturnToIDE={handleReturnFromPlanning}
        onGenerationComplete={handleGenerationComplete}
      />
    );
  }

  return (
    <div className="nx-ide-layout">
      <div className="nx-ide-topbar">
        <TopToolbar 
          session={session} 
          onGenerateWebsite={() => setIsPlanningMode(true)}
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={handleUndo}
          onRedo={handleRedo}
          historyLoading={historyLoading}
          reviewPending={!reviewConfirmed || isMutating || historyLoading || themeData === null}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
        />
      </div>
      
      <div className="nx-ide-body">
        {/* IDE Activity Bar */}
        <ActivityBar activeView={activeSidebarView} onViewChange={setActiveSidebarView} />
        
        {/* Left Sidebar Pane */}
        <div className="nx-ide-sidebar" style={{ display: 'flex', flexDirection: 'column' }}>
          {activeSidebarView === 'explorer' && (
            <FileExplorer 
              key={`explorer-${session.id}`} 
              sessionId={session.id} 
              onFileSelect={setActiveFile} 
              refreshTrigger={explorerRefreshTrigger}
              onFileSystemChanged={handleFileSystemChanged}
            />
          )}
          {activeSidebarView === 'source-control' && (
            <SourceControlPanel 
              key={`sc-${session.id}`} 
              sessionId={session.id} 
            />
          )}
          {activeSidebarView === 'inspector' && (
            <InspectorPanel 
              key={`inspector-${session.id}`} 
              sessionId={session.id.toString()}
              themeData={themeData}
              onMutationStart={beginMutation}
              onMutationSuccess={handleMutationSuccess}
              onMutationError={handleMutationError}
            />
          )}
        </div>
        
        <div className="nx-ide-center" style={{ display: viewMode === 'code' ? 'flex' : 'none', flexDirection: 'column' }}>
          <EditorArea 
            key={`editor-${session.id}`} 
            sessionId={session.id} 
            activeFile={activeFile} 
            onFileSelect={setActiveFile}
            onFileClose={handleFileClose}
            onFileSaved={handleFileSaved}
          />
          <div className="nx-ide-bottom-panel">
            <BottomPanelArea key={`bottom-${session.id}`} sessionId={session.id} />
          </div>
        </div>

        <div className="nx-ide-center" style={{ display: viewMode === 'visual' ? 'flex' : 'none', flexDirection: 'column', backgroundColor: 'var(--bg-secondary)' }}>
          {viewMode === 'visual' && (
            <PreviewPanel 
              key={`preview-center-${session.id}`} 
              session={session} 
              refreshTrigger={previewRefreshTrigger}
              isMutating={isMutating}
              onMutationStart={beginMutation}
              onMutationSuccess={handleMutationSuccess}
              onMutationError={handleMutationError}
            />
          )}
        </div>
        
        <div className="nx-ide-rightbar" style={{ display: 'flex', flexDirection: 'column' }}>
          {viewMode === 'code' && (
            <div style={{ flex: '1 1 auto', overflow: 'hidden', minHeight: '200px', borderBottom: '1px solid var(--border-color)' }}>
              <PreviewPanel 
                key={`preview-sidebar-${session.id}`} 
                session={session} 
                refreshTrigger={previewRefreshTrigger}
                isMutating={isMutating}
                onMutationStart={beginMutation}
                onMutationSuccess={handleMutationSuccess}
                onMutationError={handleMutationError}
              />
            </div>
          )}
          <div style={{ flex: '1 1 auto', overflow: 'hidden', minHeight: viewMode === 'code' ? '300px' : 'auto' }}>
            <AIAssistantPanel 
              key={`assistant-${session.id}`} 
              sessionId={session.id} 
              activeFile={activeFile} 
            />
          </div>
        </div>
      </div>
    </div>
  );
};
