export const ROUTES = {
  PUBLIC: {
    LOGIN: '/login',
  },
  PRIVATE: {
    DASHBOARD: '/dashboard',
    PROJECTS: '/projects',
    PROJECT_DETAIL: '/projects/:id',
    TEMPLATES: '/templates',
    SESSIONS: '/sessions',
    WORKSPACE: '/workspace',
    SETTINGS: '/settings',
  },
} as const;
