export interface GeneratedMediaMetadata {
  providerId: string;
  model: string;
  seed: number;
  generationTimeMs: number;
  costEstimateUsd: number;
  promptVersion: string;
}

export interface MediaResponse {
  assetId: string;
  mediaUrl: string; // Internal VFS path or external mock URL
  metadata: GeneratedMediaMetadata;
  diagnostics: {
    warnings: string[];
    errors: string[];
  };
}
