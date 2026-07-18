export const StructuredSchemas = {
  ArchitectureRecommendation: {
    type: 'object',
    properties: {
      frontendFramework: { type: 'string' },
      capabilities: { type: 'array', items: { type: 'string' } },
      reasoning: { type: 'string' }
    },
    required: ['frontendFramework', 'capabilities', 'reasoning']
  },
  
  BuilderChanges: {
    type: 'object',
    properties: {
      mutations: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            action: { type: 'string', enum: ['add', 'update', 'delete'] },
            nodeId: { type: 'string' },
            payload: { type: 'object' }
          }
        }
      }
    },
    required: ['mutations']
  },

  ContentSuggestions: {
    type: 'object',
    properties: {
      suggestions: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            nodeId: { type: 'string' },
            property: { type: 'string' },
            suggestedValue: { type: 'string' }
          }
        }
      }
    }
  },
  
  ReviewResults: {
    type: 'object',
    properties: {
      issues: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            severity: { type: 'string', enum: ['high', 'medium', 'low'] },
            description: { type: 'string' },
            recommendation: { type: 'string' }
          }
        }
      },
      approved: { type: 'boolean' }
    }
  },

  ErrorAnalysis: {
    type: 'object',
    properties: {
      rootCause: { type: 'string' },
      proposedFix: { type: 'string' },
      filesInvolved: { type: 'array', items: { type: 'string' } }
    }
  }
};
