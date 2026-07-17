export const ROUTES = {
  PUBLIC: {
    LOGIN: '/login',
  },
  PRIVATE: {
    DASHBOARD: '/',
    PROJECTS: '/projects',
    TEMPLATES: '/templates',
    SESSIONS: '/sessions',
    WORKSPACE: '/workspace',
    SETTINGS: '/settings',
  },
} as const;
