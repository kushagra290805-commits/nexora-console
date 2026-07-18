import { create } from 'zustand';
import type { ProjectArchitecture } from '../types/architecture/projectArchitecture';
import type { BuilderDocument } from '../types/builder/builderDocument';
import type { BuilderNode } from '../types/builder/builderNode';
import type { BuilderProperties } from '../types/builder/builderProperties';
import type { ICommand } from '../commands/builderCommands';
import type { ProjectManifest } from '../types/architecture/projectManifest';
import { emitHistoryChanged } from '../events/workspaceEvents';

export interface DragState {
  isDragging: boolean;
  draggedNodeIds: string[];
  dropTargetId: string | null;
  dropIndex: number | null;
}

export interface ResizeState {
  isResizing: boolean;
  nodeId: string;
  direction: string;
}

interface BuilderState {
  activeWorkspaceId: string | null;
  activeProjectId: string | null;
  activeManifest: ProjectManifest | null;
  activeArchitecture: ProjectArchitecture | null;
  activeDocument: BuilderDocument | null;
  
  // Selection
  selectedNodeIds: string[];
  hoveredNodeId: string | null;
  
  // Clipboard
  clipboard: BuilderNode[];
  
  // Interaction States
  interactionMode: 'select' | 'drag' | 'resize' | 'pan';
  dragState: DragState | null;
  resizeState: ResizeState | null;
  activeGuides: any[];
  
  dirty: boolean;
  undoStack: ICommand[];
  redoStack: ICommand[];

  // Actions
  addNode: (node: BuilderNode, parentId: string, index?: number) => void;
  removeNode: (nodeId: string) => void;
  moveNode: (nodeId: string, newParentId: string, index?: number) => void;
  updateNodeProperties: (nodeId: string, properties: BuilderProperties) => void;
  getNode: (nodeId: string) => BuilderNode | null;
  
  setSelectedNodes: (nodeIds: string[]) => void;
  setHoveredNode: (nodeId: string | null) => void;
  setClipboard: (nodes: BuilderNode[]) => void;
  setDragState: (state: DragState | null) => void;
  setResizeState: (state: ResizeState | null) => void;
  setInteractionMode: (mode: 'select' | 'drag' | 'resize' | 'pan') => void;
  
  pushUndo: (command: ICommand) => void;
  popUndo: () => void;
  popRedo: () => void;
}

const findNodeAndParent = (root: BuilderNode, id: string): { node: BuilderNode, parent: BuilderNode | null, index: number } | null => {
  if (root.id === id) return { node: root, parent: null, index: -1 };
  for (let i = 0; i < root.children.length; i++) {
    const child = root.children[i];
    if (child.id === id) return { node: child, parent: root, index: i };
    const found = findNodeAndParent(child, id);
    if (found) return found;
  }
  return null;
};

export const useBuilderStore = create<BuilderState>((set, get) => ({
  activeWorkspaceId: null,
  activeProjectId: null,
  activeManifest: null,
  activeArchitecture: null,
  activeDocument: null,
  
  selectedNodeIds: [],
  hoveredNodeId: null,
  clipboard: [],
  
  interactionMode: 'select',
  dragState: null,
  resizeState: null,
  activeGuides: [],
  
  dirty: false,
  undoStack: [],
  redoStack: [],

  addNode: (node, parentId, index) => set((state) => {
    if (!state.activeDocument) return state;
    const doc = JSON.parse(JSON.stringify(state.activeDocument));
    const parentRes = findNodeAndParent(doc, parentId);
    if (parentRes) {
      if (index !== undefined && index >= 0) {
        parentRes.node.children.splice(index, 0, node);
      } else {
        parentRes.node.children.push(node);
      }
      return { activeDocument: doc, dirty: true, redoStack: [] };
    }
    return state;
  }),

  removeNode: (nodeId) => set((state) => {
    if (!state.activeDocument) return state;
    const doc = JSON.parse(JSON.stringify(state.activeDocument));
    const res = findNodeAndParent(doc, nodeId);
    if (res && res.parent) {
      res.parent.children = res.parent.children.filter((c: BuilderNode) => c.id !== nodeId);
      return { activeDocument: doc, dirty: true, redoStack: [] };
    }
    return state;
  }),

  moveNode: (nodeId, newParentId, index) => set((state) => {
    if (!state.activeDocument) return state;
    const doc = JSON.parse(JSON.stringify(state.activeDocument));
    const sourceRes = findNodeAndParent(doc, nodeId);
    const destRes = findNodeAndParent(doc, newParentId);
    
    if (sourceRes && sourceRes.parent && destRes) {
      // Remove from source
      sourceRes.parent.children = sourceRes.parent.children.filter(c => c.id !== nodeId);
      // Add to dest
      if (index !== undefined && index >= 0) {
        destRes.node.children.splice(index, 0, sourceRes.node);
      } else {
        destRes.node.children.push(sourceRes.node);
      }
      return { activeDocument: doc, dirty: true, redoStack: [] };
    }
    return state;
  }),

  updateNodeProperties: (nodeId, properties) => set((state) => {
    if (!state.activeDocument) return state;
    const doc = JSON.parse(JSON.stringify(state.activeDocument));
    const res = findNodeAndParent(doc, nodeId);
    if (res) {
      res.node.properties = { ...res.node.properties, ...properties };
      return { activeDocument: doc, dirty: true, redoStack: [] };
    }
    return state;
  }),

  getNode: (nodeId) => {
    const doc = get().activeDocument;
    if (!doc) return null;
    const res = findNodeAndParent(doc, nodeId);
    return res ? res.node : null;
  },

  setSelectedNodes: (nodeIds) => set({ selectedNodeIds: nodeIds }),
  setHoveredNode: (nodeId) => set({ hoveredNodeId: nodeId }),
  setClipboard: (nodes) => set({ clipboard: nodes }),
  setDragState: (state) => set({ dragState: state }),
  setResizeState: (state) => set({ resizeState: state }),
  setInteractionMode: (mode) => set({ interactionMode: mode }),

  pushUndo: (command) => set((state) => {
    const newState = {
      undoStack: [...state.undoStack, command],
      redoStack: []
    };
    emitHistoryChanged();
    return newState;
  }),

  popUndo: () => {
    const state = get();
    if (state.undoStack.length === 0) return;
    const command = state.undoStack[state.undoStack.length - 1];
    command.undo();
    set({
      undoStack: state.undoStack.slice(0, -1),
      redoStack: [...state.redoStack, command]
    });
    emitHistoryChanged();
  },

  popRedo: () => {
    const state = get();
    if (state.redoStack.length === 0) return;
    const command = state.redoStack[state.redoStack.length - 1];
    command.execute();
    set({
      redoStack: state.redoStack.slice(0, -1),
      undoStack: [...state.undoStack, command]
    });
    emitHistoryChanged();
  }
}));
