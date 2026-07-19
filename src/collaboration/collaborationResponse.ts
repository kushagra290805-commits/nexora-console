export interface CollaborationResponse {
  actionId: string;
  success: boolean;
  data?: any;
  diagnostics: {
    warnings: string[];
    errors: string[];
  };
}
