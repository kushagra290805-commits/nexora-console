export interface ClientApiAvailability {
  available: boolean;
  reason: string;
}

export interface LeadEnvironmentBinding {
  operation?: string;
  environmentId: string | null;
  hasCredential: boolean;
  hasActiveCredential: boolean;
  expiresAt: string | null;
}

export interface BackendStatus {
  available: boolean;
  reason: string;
  backendRequired: boolean | null;
  capabilities: string[] | null;
}

export interface ClientEnvironment {
  id: string;
  projectId: string | null;
  name: string;
  status: string;
  errorMessage: string | null;
  moduleProvisioningState: string;
  modulePlan: {
    schemaVersion?: string;
    capabilities?: string[];
    modules?: Array<{ name: string; sourceCapabilities?: string[]; reason?: string }>;
    unresolvedCapabilities?: unknown[];
    supported?: boolean;
  } | null;
  moduleProvisioningResult: {
    installed?: string[];
    skipped?: string[];
    postStates?: Record<string, string>;
    unresolvedCapabilities?: unknown[];
  } | null;
  moduleProvisioningError: string | null;
  clientApi: ClientApiAvailability;
  backendStatus: BackendStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ClientEnvironmentListResponse {
  data: ClientEnvironment[];
  total: number;
}

export interface ProjectCapabilities {
  available: boolean;
  reason: string;
  backendRequired: boolean | null;
  capabilities: string[] | null;
  environments: Array<{
    id: string;
    name: string;
    status: string;
    moduleProvisioningState: string;
    backendStatus: BackendStatus;
  }>;
}
