export interface ToolResult<T = any> {
  success: boolean;
  status: 'Completed' | 'Failed' | 'Cancelled';
  durationMs: number;
  data?: T;
  warnings?: string[];
  errors?: string[];
  updatedResources?: string[];
  eventsPublished?: string[];
}
