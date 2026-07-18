import type { ProjectArchitecture } from '../types/architecture/projectArchitecture';

export const architectureValidator = {
  validate: (architecture: ProjectArchitecture): { valid: boolean; errors: string[] } => {
    const errors: string[] = [];

    if (architecture.authenticationEnabled && !architecture.backendEnabled) {
      errors.push('Authentication cannot be enabled without a Backend.');
    }

    if (architecture.erpEnabled && !architecture.databaseEnabled) {
      errors.push('ERP cannot be enabled without a Database.');
    }

    const requiresBackendCapabilities = ['Appointment Booking', 'Backend API', 'Payments', 'Authentication', 'File Upload', 'ERP Integration'];
    const missingBackendCaps = architecture.requiredCapabilities.filter(cap => 
      requiresBackendCapabilities.includes(cap) && !architecture.backendEnabled
    );
    
    if (missingBackendCaps.length > 0) {
      errors.push(`Backend required for capabilities: ${missingBackendCaps.join(', ')}`);
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }
};
