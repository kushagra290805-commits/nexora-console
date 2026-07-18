import type { ComponentMetadata } from './componentMetadata';

export const COMPONENT_REGISTRY: ComponentMetadata[] = [
  {
    id: 'Container',
    category: 'Layout',
    displayName: 'Container',
    icon: 'box',
    defaultProperties: {
      padding: '1rem',
      backgroundColor: 'transparent'
    },
    editableProperties: [
      { name: 'padding', type: 'string', displayName: 'Padding', defaultValue: '1rem' },
      { name: 'backgroundColor', type: 'color', displayName: 'Background Color', defaultValue: 'transparent' }
    ],
    allowedChildren: 'any',
    supportedFrameworks: ['react', 'nextjs', 'odoo-website'],
    validationRules: [],
    renderStrategy: 'static',
    registryVersion: '1.0'
  },
  {
    id: 'Heading',
    category: 'Typography',
    displayName: 'Heading',
    icon: 'type',
    defaultProperties: {
      text: 'Heading',
      level: 2,
      color: 'inherit'
    },
    editableProperties: [
      { name: 'text', type: 'string', displayName: 'Text', defaultValue: 'Heading', validation: { required: true } },
      { name: 'level', type: 'number', displayName: 'Level', defaultValue: 2, validation: { min: 1, max: 6 } },
      { name: 'color', type: 'color', displayName: 'Color', defaultValue: 'inherit' }
    ],
    allowedChildren: 'none',
    supportedFrameworks: ['react', 'nextjs', 'odoo-website'],
    validationRules: [],
    renderStrategy: 'static',
    registryVersion: '1.0'
  }
];
