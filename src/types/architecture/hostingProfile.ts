export interface HostingProfile {
  id: string;
  name: string;
  description: string;
  type: 'static' | 'node' | 'docker' | 'serverless' | 'vps' | 'erp';
  supportsDatabase: boolean;
  supportsBackend: boolean;
  estimatedMonthlyCostUSD: number;
}
