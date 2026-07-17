import { apiClient } from '../api/client';
import type { AuditLogsResponse, GenericResponse } from '../types/auth';

export const auditService = {
  getLogs: (
    limit = 50,
    offset = 0,
  ): Promise<GenericResponse<AuditLogsResponse>> =>
    apiClient.post('/api/v1/audit', { limit, offset }).then((r) => r.data),
};
