import type { BuilderProperties } from '../../types/builder/builderProperties';

export interface ComponentPropertyMetadata {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'color' | 'select' | 'object';
  displayName: string;
  defaultValue?: unknown;
  options?: { label: string; value: string | number }[]; // For select type
  validation?: {
    required?: boolean;
    min?: number;
    max?: number;
    pattern?: string;
  };
  visibilityCondition?: string; // Evaluated at runtime
  enableCondition?: string; // Evaluated at runtime
}

export interface ComponentMetadata {
  id: string;
  category: 'Layout' | 'Typography' | 'Media' | 'Forms' | 'Advanced';
  displayName: string;
  icon: string;
  defaultProperties: BuilderProperties;
  editableProperties: ComponentPropertyMetadata[];
  allowedChildren: string[] | 'any' | 'none';
  supportedFrameworks: string[];
  requiredCapability?: string;
  validationRules: string[];
  renderStrategy: 'static' | 'dynamic' | 'server';
  registryVersion: string;
}
