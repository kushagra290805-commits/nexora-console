import React, { useState, useEffect } from 'react';
import type { Session } from '../../types/session';
import { TopToolbar } from './components/TopToolbar';
import { FileExplorer } from './components/FileExplorer';
import { EditorArea } from './components/EditorArea';
import { BottomPanelArea } from './components/BottomPanelArea';
import { PreviewPanel } from './components/PreviewPanel';
import { RuntimeStatusPanel } from './components/RuntimeStatusPanel';
import { AIAssistantPanel } from './components/AIAssistantPanel';
import { PlanningWorkspace } from './components/PlanningWorkspace';
import { ActivityBar, type SidebarView } from './components/ActivityBar';
import { SourceControlPanel } from './components/SourceControlPanel';
import './IDEWorkspace.css';

interface BuilderWorkspaceProps {
  session: Session;
}

export const BuilderWorkspace: React.FC<BuilderWorkspaceProps> = ({ session }) => {
  const [activeFile, setActiveFile] = useState<string | null>(null);
  const [activeSidebarView, setActiveSidebarView] = useState<SidebarView>('explorer');
  const [isPlanningMode, setIsPlanningMode] = useState(false);
  const [previewRefreshTrigger, setPreviewRefreshTrigger] = useState(0);
  const [explorerRefreshTrigger, setExplorerRefreshTrigger] = useState(0);
  
  // Isolate state to the current session
  useEffect(() => {
    setActiveFile(null);
  }, [session.id]);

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

  if (isPlanningMode) {
    return (
      <PlanningWorkspace 
        sessionId={session.id.toString()} 
        onReturnToIDE={() => setIsPlanningMode(false)} 
      />
    );
  }

  return (
    <div className="nx-ide-layout">
      <div className="nx-ide-topbar">
        <TopToolbar 
          session={session} 
          onGenerateWebsite={() => setIsPlanningMode(true)}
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
        </div>
        
        <div className="nx-ide-center">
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
        
        <div className="nx-ide-rightbar" style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ flex: '0 0 auto', maxHeight: '20%' }}>
            <RuntimeStatusPanel key={`status-${session.id}`} session={session} />
          </div>
          <div style={{ flex: '1 1 auto', overflow: 'hidden', minHeight: '200px', borderBottom: '1px solid var(--border-color)' }}>
            <PreviewPanel 
              key={`preview-${session.id}`} 
              session={session} 
              refreshTrigger={previewRefreshTrigger}
            />
          </div>
          <div style={{ flex: '1 1 auto', overflow: 'hidden', minHeight: '300px' }}>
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
