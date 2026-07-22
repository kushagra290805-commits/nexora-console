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
    MISSION_CONTROL: '/workspace',
    WORKSPACE: '/workspace/:sessionId',
    SETTINGS: '/settings',
  },
} as const;
