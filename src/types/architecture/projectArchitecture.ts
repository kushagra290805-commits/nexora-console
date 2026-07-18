export type ProjectType = 'StaticWebsite' | 'WebApp' | 'Ecommerce' | 'AdminPanel' | 'ERP' | 'LandingPage';

export interface ProjectArchitecture {
  projectType: ProjectType;
  frontendFramework: string;
  backendEnabled: boolean;
  databaseEnabled: boolean;
  authenticationEnabled: boolean;
  erpEnabled: boolean;
  deploymentProfileId: string;
  hostingProfileId: string;
  gitProviderId?: string;
  requiredCapabilities: string[];
}
