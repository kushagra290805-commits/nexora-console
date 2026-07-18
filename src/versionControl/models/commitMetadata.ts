export interface CommitMetadata {
  id: string; // Commit ID / hash
  timestamp: string;
  author: string;
  message: string;
  
  // Builder specific references
  relatedBuilderVersion?: string;
  relatedManifestVersion?: string;
  relatedGenerationVersion?: string;
}
