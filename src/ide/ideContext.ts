export interface IDEContext {
  workspaceId: string;
  projectId: string;
  
  // States exposed to IDE
  builderDocumentId?: string;
  runtimeState?: string;
  vcsCurrentBranch?: string;
  previewUrl?: string;
}
