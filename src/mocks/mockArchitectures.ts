import type { ProjectArchitecture } from '../types/architecture/projectArchitecture';

export const MOCK_ARCHITECTURES: Record<string, ProjectArchitecture> = {
  staticPortfolio: {
    projectType: 'StaticWebsite',
    frontendFramework: 'react',
    backendEnabled: false,
    databaseEnabled: false,
    authenticationEnabled: false,
    erpEnabled: false,
    deploymentProfileId: 'static-hosting',
    hostingProfileId: 'static-profile',
    requiredCapabilities: ['static-website']
  },
  businessWebsite: {
    projectType: 'WebApp',
    frontendFramework: 'nextjs',
    backendEnabled: true,
    databaseEnabled: true,
    authenticationEnabled: false,
    erpEnabled: false,
    deploymentProfileId: 'node-hosting',
    hostingProfileId: 'node-profile',
    requiredCapabilities: ['backend-api', 'database', 'cms']
  },
  clinicAppointment: {
    projectType: 'WebApp',
    frontendFramework: 'react',
    backendEnabled: true,
    databaseEnabled: true,
    authenticationEnabled: true,
    erpEnabled: false,
    deploymentProfileId: 'node-hosting',
    hostingProfileId: 'node-profile',
    requiredCapabilities: ['appointment-booking', 'email', 'authentication']
  },
  erpWebsite: {
    projectType: 'ERP',
    frontendFramework: 'odoo-website',
    backendEnabled: true,
    databaseEnabled: true,
    authenticationEnabled: true,
    erpEnabled: true,
    deploymentProfileId: 'erp',
    hostingProfileId: 'erp-profile',
    requiredCapabilities: ['erp-integration', 'crm', 'inventory']
  }
};
