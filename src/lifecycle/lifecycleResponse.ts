export interface LifecycleResponse {
  actionId: string;
  success: boolean;
  data?: any;
  diagnostics: {
    warnings: string[];
    errors: string[];
  };
}
