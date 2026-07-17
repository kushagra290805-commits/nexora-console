import type { LucideIcon } from 'lucide-react';
import { FolderTree, Settings, Activity, Terminal, GitBranch, LayoutTemplate, Play, MessageSquare } from 'lucide-react';

export interface WorkspacePanelDefinition {
  id: string;
  title: string;
  icon: LucideIcon;
  defaultPosition: 'left' | 'right' | 'bottom' | 'main';
  defaultVisibility: boolean;
  resizable: boolean;
}

export const WORKSPACE_PANELS: Record<string, WorkspacePanelDefinition> = {
  EXPLORER: {
    id: 'explorer',
    title: 'Explorer',
    icon: FolderTree,
    defaultPosition: 'left',
    defaultVisibility: true,
    resizable: true,
  },
  PROPERTIES: {
    id: 'properties',
    title: 'Properties',
    icon: Settings,
    defaultPosition: 'right',
    defaultVisibility: true,
    resizable: true,
  },
  ACTIVITY: {
    id: 'activity',
    title: 'Activity',
    icon: Activity,
    defaultPosition: 'bottom',
    defaultVisibility: true,
    resizable: true,
  },
  OUTPUT: {
    id: 'output',
    title: 'Output',
    icon: Terminal,
    defaultPosition: 'bottom',
    defaultVisibility: false,
    resizable: true,
  },
  // Future panels
  GIT: {
    id: 'git',
    title: 'Source Control',
    icon: GitBranch,
    defaultPosition: 'left',
    defaultVisibility: false,
    resizable: true,
  },
  PREVIEW: {
    id: 'preview',
    title: 'Preview',
    icon: LayoutTemplate,
    defaultPosition: 'main',
    defaultVisibility: false,
    resizable: true,
  },
  DEBUGGER: {
    id: 'debugger',
    title: 'Debugger',
    icon: Play,
    defaultPosition: 'left',
    defaultVisibility: false,
    resizable: true,
  },
  AI_CHAT: {
    id: 'ai-chat',
    title: 'AI Assistant',
    icon: MessageSquare,
    defaultPosition: 'right',
    defaultVisibility: false,
    resizable: true,
  },
};
