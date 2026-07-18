import type { BuilderNode } from '../types/builder/builderNode';
import type { BuilderProperties } from '../types/builder/builderProperties';
import { useBuilderStore } from '../stores/builderStore';
import { emitNodeCreated, emitNodeDeleted, emitNodeUpdated, emitSelectionChanged } from '../events/workspaceEvents';

export interface ICommand {
  execute(): void;
  undo(): void;
}

export class CreateNodeCommand implements ICommand {
  constructor(public node: BuilderNode, public parentId: string) {}

  execute(): void {
    useBuilderStore.getState().addNode(this.node, this.parentId);
    emitNodeCreated({ nodeId: this.node.id });
  }

  undo(): void {
    useBuilderStore.getState().removeNode(this.node.id);
    emitNodeDeleted({ nodeId: this.node.id });
  }
}

export class DeleteNodeCommand implements ICommand {
  private deletedNode: BuilderNode | null = null;

  constructor(public nodeId: string) {}

  execute(): void {
    const node = useBuilderStore.getState().getNode(this.nodeId);
    if (node) {
      this.deletedNode = node;
      useBuilderStore.getState().removeNode(this.nodeId);
      emitNodeDeleted({ nodeId: this.nodeId });
    }
  }

  undo(): void {
    if (this.deletedNode && this.deletedNode.parentId) {
      useBuilderStore.getState().addNode(this.deletedNode, this.deletedNode.parentId);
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
      // Store old properties for undo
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

export class SelectNodeCommand implements ICommand {
  private previousSelectionId: string | null = null;

  constructor(public nodeId: string | null) {}

  execute(): void {
    this.previousSelectionId = useBuilderStore.getState().selectedNodeId;
    useBuilderStore.getState().setSelectedNode(this.nodeId);
    emitSelectionChanged({ nodeId: this.nodeId });
  }

  undo(): void {
    useBuilderStore.getState().setSelectedNode(this.previousSelectionId);
    emitSelectionChanged({ nodeId: this.previousSelectionId });
  }
}

export const builderCommands = {
  executeCommand: (command: ICommand) => {
    command.execute();
    useBuilderStore.getState().pushUndo(command);
  },
  
  undo: () => {
    useBuilderStore.getState().popUndo();
  },
  
  redo: () => {
    useBuilderStore.getState().popRedo();
  }
};
