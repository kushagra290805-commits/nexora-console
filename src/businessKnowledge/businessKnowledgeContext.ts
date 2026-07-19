export interface BusinessKnowledgeContext {
  workspaceId: string;
  projectId: string;
  seedData?: {
    businessName?: string;
    websiteUrl?: string;
    manualInputs?: Record<string, any>;
  };
  timestamp: number;
}
