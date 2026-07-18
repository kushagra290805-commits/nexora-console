export interface IDEResponse<T = any> {
  data?: T;
  message?: string;
  syncTimestamp?: number;
}
