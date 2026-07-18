export interface GraphNode {
  id: string;
  type: 'page' | 'component' | 'asset' | 'runtime' | 'environment' | 'dependency' | 'route' | 'api' | 'deployment';
  metadata: Record<string, any>;
  dependencies: string[]; // IDs of nodes this node depends on
}

export class CompositionGraph {
  public nodes = new Map<string, GraphNode>();

  public addNode(node: GraphNode) {
    this.nodes.set(node.id, node);
  }

  public getNode(id: string): GraphNode | undefined {
    return this.nodes.get(id);
  }

  public getNodesByType(type: GraphNode['type']): GraphNode[] {
    return Array.from(this.nodes.values()).filter(n => n.type === type);
  }

  public validateReferences(): string[] {
    const errors: string[] = [];
    for (const node of this.nodes.values()) {
      for (const depId of node.dependencies) {
        if (!this.nodes.has(depId)) {
          errors.push(`Node '${node.id}' references missing dependency '${depId}'`);
        }
      }
    }
    return errors;
  }
}
