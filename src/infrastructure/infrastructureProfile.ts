export interface InfrastructureProfile {
  id: string;
  compute: {
    frontend: string; // e.g., 'serverless', 'static'
    backend: string;  // e.g., 'container', 'serverless'
  };
  runtime: {
    nodeVersion?: string;
    pythonVersion?: string;
  };
  database: {
    required: boolean;
    type: string; // e.g., 'postgres', 'mysql'
  };
  storage: {
    required: boolean;
    type: string; // e.g., 's3', 'r2'
  };
  cdn: {
    provider: string; // e.g., 'cloudflare', 'vercel-edge'
  };
  dns: {
    managed: boolean;
  };
  ssl: {
    managed: boolean;
  };
  monitoring: {
    enabled: boolean;
  };
  logging: {
    retentionDays: number;
  };
  scaling: {
    autoScale: boolean;
    minInstances: number;
    maxInstances: number;
  };
  backup: {
    enabled: boolean;
    frequency: 'daily' | 'weekly';
  };
  secrets: string[]; // List of required secret keys (not actual values)
}
