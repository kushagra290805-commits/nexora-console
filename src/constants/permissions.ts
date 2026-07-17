export const PERMISSIONS = {
  WORKSPACE: {
    CREATE: 'workspace:create',
    READ: 'workspace:read',
    UPDATE: 'workspace:update',
    DELETE: 'workspace:delete',
  },
  PROJECT: {
    CREATE: 'project:create',
    READ: 'project:read',
    UPDATE: 'project:update',
    DELETE: 'project:delete',
  },
  TEMPLATE: {
    CREATE: 'template:create',
    READ: 'template:read',
    UPDATE: 'template:update',
    DELETE: 'template:delete',
  },
  SESSION: {
    CREATE: 'session:create',
    READ: 'session:read',
    UPDATE: 'session:update',
    DELETE: 'session:delete',
  }
} as const;
