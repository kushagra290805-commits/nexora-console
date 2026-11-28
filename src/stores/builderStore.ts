import { create } from 'zustand';
import type { ProjectArchitecture } from '../types/architecture/projectArchitecture';
import type { BuilderDocument } from '../types/builder/builderDocument';
import type { BuilderNode } from '../types/builder/builderNode';
import type { BuilderProperties } from '../types/builder/builderProperties';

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
  activeManifest: any | null;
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
      return { activeDocument: doc, dirty: true };
    }
    return state;
  }),

  removeNode: (nodeId) => set((state) => {
    if (!state.activeDocument) return state;
    const doc = JSON.parse(JSON.stringify(state.activeDocument));
    const res = findNodeAndParent(doc, nodeId);
    if (res && res.parent) {
      res.parent.children = res.parent.children.filter((c: BuilderNode) => c.id !== nodeId);
      return { activeDocument: doc, dirty: true };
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
      return { activeDocument: doc, dirty: true };
    }
    return state;
  }),

  updateNodeProperties: (nodeId, properties) => set((state) => {
    if (!state.activeDocument) return state;
    const doc = JSON.parse(JSON.stringify(state.activeDocument));
    const res = findNodeAndParent(doc, nodeId);
    if (res) {
      res.node.properties = { ...res.node.properties, ...properties };
      return { activeDocument: doc, dirty: true };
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
  setInteractionMode: (mode) => set({ interactionMode: mode })
}));

if (typeof window !== 'undefined') {
  (window as any).__BUILDER_STORE__ = useBuilderStore;
}
