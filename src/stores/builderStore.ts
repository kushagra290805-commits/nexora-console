import { create } from 'zustand';
import type { ProjectArchitecture } from '../types/architecture/projectArchitecture';
import type { BuilderDocument } from '../types/builder/builderDocument';
import type { BuilderNode } from '../types/builder/builderNode';
import type { BuilderProperties } from '../types/builder/builderProperties';
import type { ICommand } from '../commands/builderCommands';
import type { ProjectManifest } from '../types/architecture/projectManifest';

interface BuilderState {
  activeWorkspaceId: string | null;
  activeProjectId: string | null;
  activeManifest: ProjectManifest | null;
  activeArchitecture: ProjectArchitecture | null;
  activeDocument: BuilderDocument | null;
  selectedNodeId: string | null;
  hoveredNodeId: string | null;
  clipboard: BuilderNode | null;
  dirty: boolean;
  
  // Command History
  undoStack: ICommand[];
  redoStack: ICommand[];

  // Mutations
  addNode: (node: BuilderNode, parentId: string) => void;
  removeNode: (nodeId: string) => void;
  updateNodeProperties: (nodeId: string, properties: BuilderProperties) => void;
  getNode: (nodeId: string) => BuilderNode | null;
  setSelectedNode: (nodeId: string | null) => void;
  
  pushUndo: (command: ICommand) => void;
  popUndo: () => void;
  popRedo: () => void;
}

const findNodeAndParent = (root: BuilderNode, id: string): { node: BuilderNode, parent: BuilderNode | null } | null => {
  if (root.id === id) return { node: root, parent: null };
  for (const child of root.children) {
    if (child.id === id) return { node: child, parent: root };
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
  selectedNodeId: null,
  hoveredNodeId: null,
  clipboard: null,
  dirty: false,
  undoStack: [],
  redoStack: [],

  addNode: (node, parentId) => set((state) => {
    if (!state.activeDocument) return state;
    const doc = JSON.parse(JSON.stringify(state.activeDocument)); // Deep copy for immutability
    const parentRes = findNodeAndParent(doc, parentId);
    if (parentRes) {
      parentRes.node.children.push(node);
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

  setSelectedNode: (nodeId) => set({ selectedNodeId: nodeId }),

  pushUndo: (command) => set((state) => ({
    undoStack: [...state.undoStack, command],
    redoStack: []
  })),

  popUndo: () => {
    const state = get();
    if (state.undoStack.length === 0) return;
    const command = state.undoStack[state.undoStack.length - 1];
    command.undo();
    set({
      undoStack: state.undoStack.slice(0, -1),
      redoStack: [...state.redoStack, command]
    });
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
  }
}));
