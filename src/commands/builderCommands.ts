import type { BuilderNode } from '../types/builder/builderNode';
import type { BuilderProperties } from '../types/builder/builderProperties';
import { useBuilderStore } from '../stores/builderStore';
import { 
  emitNodeCreated, 
  emitNodeDeleted, 
  emitNodeUpdated, 
  emitSelectionChanged,
  emitNodeMoved,
  emitNodeResized,
  emitClipboardChanged
} from '../events/workspaceEvents';

export interface ICommand {
  execute(): void;
  undo(): void;
}

export class CreateNodeCommand implements ICommand {
  constructor(public node: BuilderNode, public parentId: string, public index?: number) {}

  execute(): void {
    useBuilderStore.getState().addNode(this.node, this.parentId, this.index);
    emitNodeCreated({ nodeId: this.node.id });
  }

  undo(): void {
    useBuilderStore.getState().removeNode(this.node.id);
    emitNodeDeleted({ nodeId: this.node.id });
  }
}

export class DeleteNodeCommand implements ICommand {
  private deletedNode: BuilderNode | null = null;
  private parentId: string | null = null;
  private index: number = -1;

  constructor(public nodeId: string) {}

  execute(): void {
    const doc = useBuilderStore.getState().activeDocument;
    if (!doc) return;
    
    // Find node and parent before deleting to save for undo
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
    
    const res = findNodeAndParent(doc, this.nodeId);
    if (res && res.parent) {
      this.deletedNode = res.node;
      this.parentId = res.parent.id;
      this.index = res.index;
      useBuilderStore.getState().removeNode(this.nodeId);
      emitNodeDeleted({ nodeId: this.nodeId });
    }
  }

  undo(): void {
    if (this.deletedNode && this.parentId) {
      useBuilderStore.getState().addNode(this.deletedNode, this.parentId, this.index);
      emitNodeCreated({ nodeId: this.deletedNode.id });
    }
  }
}

export class UpdatePropertyCommand implements ICommand {
  private oldProperties: BuilderProperties = {};

  constructor(public nodeId: string, public newProperties: BuilderProperties) {}

  execute(): void {
    const node = useBuilderStore.getState().getNode(this.nodeId);
    if (node) {
      this.oldProperties = {};
      Object.keys(this.newProperties).forEach(k => {
        this.oldProperties[k] = node.properties[k];
      });
      useBuilderStore.getState().updateNodeProperties(this.nodeId, this.newProperties);
      emitNodeUpdated({ nodeId: this.nodeId });
    }
  }

  undo(): void {
    useBuilderStore.getState().updateNodeProperties(this.nodeId, this.oldProperties);
    emitNodeUpdated({ nodeId: this.nodeId });
  }
}

export class MoveNodeCommand implements ICommand {
  private oldParentId: string | null = null;
  private oldIndex: number = -1;

  constructor(public nodeId: string, public newParentId: string, public newIndex?: number) {}

  execute(): void {
    const doc = useBuilderStore.getState().activeDocument;
    if (!doc) return;
    
    const findNodeAndParent = (root: BuilderNode, id: string): { node: BuilderNode, parent: BuilderNode | null, index: number } | null => {
      if (root.id === id) return { node: root, parent: null, index: -1 };
      for (let i = 0; i < root.children.length; i++) {
        if (root.children[i].id === id) return { node: root.children[i], parent: root, index: i };
        const found = findNodeAndParent(root.children[i], id);
        if (found) return found;
      }
      return null;
    };

    const res = findNodeAndParent(doc, this.nodeId);
    if (res && res.parent) {
      this.oldParentId = res.parent.id;
      this.oldIndex = res.index;
      useBuilderStore.getState().moveNode(this.nodeId, this.newParentId, this.newIndex);
      emitNodeMoved({ nodeId: this.nodeId, newParentId: this.newParentId, index: this.newIndex || 0 });
    }
  }

  undo(): void {
    if (this.oldParentId !== null && this.oldIndex !== -1) {
      useBuilderStore.getState().moveNode(this.nodeId, this.oldParentId, this.oldIndex);
      emitNodeMoved({ nodeId: this.nodeId, newParentId: this.oldParentId, index: this.oldIndex });
    }
  }
}

export class MultiSelectCommand implements ICommand {
  private previousSelectionIds: string[] = [];

  constructor(public nodeIds: string[]) {}

  execute(): void {
    this.previousSelectionIds = [...useBuilderStore.getState().selectedNodeIds];
    useBuilderStore.getState().setSelectedNodes(this.nodeIds);
    emitSelectionChanged({ nodeId: this.nodeIds.length > 0 ? this.nodeIds[0] : null }); // Legacy compatibility
  }

  undo(): void {
    useBuilderStore.getState().setSelectedNodes(this.previousSelectionIds);
    emitSelectionChanged({ nodeId: this.previousSelectionIds.length > 0 ? this.previousSelectionIds[0] : null });
  }
}

export class ResizeNodeCommand implements ICommand {
  private oldDimensions: any;

  constructor(public nodeId: string, public dimensions: { width?: string, height?: string }) {}

  execute(): void {
    const node = useBuilderStore.getState().getNode(this.nodeId);
    if (node) {
      this.oldDimensions = {
        width: node.properties.width,
        height: node.properties.height
      };
      useBuilderStore.getState().updateNodeProperties(this.nodeId, this.dimensions);
      emitNodeResized({ nodeId: this.nodeId, dimensions: this.dimensions });
    }
  }

  undo(): void {
    if (this.oldDimensions) {
      useBuilderStore.getState().updateNodeProperties(this.nodeId, this.oldDimensions);
      emitNodeResized({ nodeId: this.nodeId, dimensions: this.oldDimensions });
    }
  }
}

export class CutNodeCommand implements ICommand {
  private deletedCommand: DeleteNodeCommand;

  constructor(public nodeId: string) {
    this.deletedCommand = new DeleteNodeCommand(nodeId);
  }

  execute(): void {
    const node = useBuilderStore.getState().getNode(this.nodeId);
    if (node) {
      useBuilderStore.getState().setClipboard([JSON.parse(JSON.stringify(node))]);
      emitClipboardChanged({ nodes: [node] });
      this.deletedCommand.execute();
    }
  }

  undo(): void {
    this.deletedCommand.undo();
  }
}

export class PasteNodeCommand implements ICommand {
  private createdCommands: CreateNodeCommand[] = [];

  constructor(public parentId: string, public index?: number) {}

  execute(): void {
    const clipboard = useBuilderStore.getState().clipboard;
    if (!clipboard || clipboard.length === 0) return;

    this.createdCommands = [];
    clipboard.forEach((node, i) => {
      // Create fresh clone with new ID to prevent duplicates
      const newNode = JSON.parse(JSON.stringify(node));
      newNode.id = `node-${Date.now()}-${i}`;
      
      const cmd = new CreateNodeCommand(newNode, this.parentId, this.index !== undefined ? this.index + i : undefined);
      cmd.execute();
      this.createdCommands.push(cmd);
    });
  }

  undo(): void {
    // Undo in reverse order
    [...this.createdCommands].reverse().forEach(cmd => cmd.undo());
  }
}

export const builderCommands = {
  executeCommand: (command: ICommand) => {
    command.execute();
  },
  
  undo: () => {
    // Deprecated: canonical history is managed via workspaceRepository
  },
  
  redo: () => {
    // Deprecated: canonical history is managed via workspaceRepository
  },

  generateProject: () => {
    const state = useBuilderStore.getState();
    if (!state.activeArchitecture || !state.activeDocument || !state.activeManifest) {
      console.error('Cannot generate project: Missing architecture, document, or manifest in state.');
      return null;
    }
    
    // Static import at the file level is better, but since it's an action, we can use import()
    import('../generator/generationPipeline').then(({ generationPipeline }) => {
      const context = {
        architecture: state.activeArchitecture!,
        document: state.activeDocument!,
        manifest: state.activeManifest!,
        resolvedCapabilities: []
      };

      const result = generationPipeline.execute(context);
      console.log('[BuilderCommands] Generation Result:', result);
      return result;
    });
  }
};
