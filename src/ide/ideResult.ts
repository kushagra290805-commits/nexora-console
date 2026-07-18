import type { IDEResponse } from './ideResponse';

export interface IDEResult<T = any> {
  success: boolean;
  response?: IDEResponse<T>;
  errors?: string[];
  warnings?: string[];
}
