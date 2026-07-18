import { COMPONENT_REGISTRY } from './componentRegistry';

export const componentValidators = {
  validateParent: (childType: string, parentType: string): boolean => {
    const parentMeta = COMPONENT_REGISTRY.find(c => c.id === parentType);
    if (!parentMeta) return false;
    
    if (parentMeta.allowedChildren === 'any') return true;
    if (parentMeta.allowedChildren === 'none') return false;
    
    return parentMeta.allowedChildren.includes(childType);
  },

  validateRequiredCapability: (componentType: string, availableCapabilities: string[]): boolean => {
    const meta = COMPONENT_REGISTRY.find(c => c.id === componentType);
    if (!meta) return false;
    if (!meta.requiredCapability) return true;

    return availableCapabilities.includes(meta.requiredCapability);
  }
};
