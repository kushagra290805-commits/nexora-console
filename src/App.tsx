import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './providers/AuthProvider';
import { ProtectedRoute, PublicRoute } from './routes/guards';
import { AppLayout } from './layouts/AppLayout';
import { Toaster } from 'react-hot-toast';
import { LoadingSpinner } from './components/feedback/Loading';
import { queryClient } from './api/queryClient';

const Dashboard = lazy(() => import('./features/dashboard').then(m => ({ default: m.Dashboard })));
const Projects = lazy(() => import('./features/projects').then(m => ({ default: m.Projects })));
const ProjectDetail = lazy(() => import('./features/projects').then(m => ({ default: m.ProjectDetail })));
const Templates = lazy(() => import('./features/templates').then(m => ({ default: m.Templates })));
const Sessions = lazy(() => import('./features/sessions').then(m => ({ default: m.Sessions })));
const MissionControlView = lazy(() => import('./features/workspace').then(m => ({ default: m.MissionControlView })));
const WorkspaceView = lazy(() => import('./features/workspace').then(m => ({ default: m.WorkspaceView })));
const Settings = lazy(() => import('./pages/Settings').then(m => ({ default: m.Settings })));
const AIOperations = lazy(() => import('./pages/AIOperations'));
const Login = lazy(() => import('./pages/Login'));
const Consultations = lazy(() => import('./pages/Consultations'));

import { ROUTES } from './constants/routes';

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route element={<PublicRoute />}>
              <Route path={ROUTES.PUBLIC.LOGIN} element={
                <Suspense fallback={<LoadingSpinner />}><Login /></Suspense>
              } />
            </Route>
            
            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path={ROUTES.PRIVATE.DASHBOARD} element={<Dashboard />} />
                <Route path={ROUTES.PRIVATE.PROJECTS} element={<Projects />} />
                <Route path={ROUTES.PRIVATE.PROJECT_DETAIL} element={<ProjectDetail />} />
                <Route path={ROUTES.PRIVATE.TEMPLATES} element={<Templates />} />
                <Route path={ROUTES.PRIVATE.SESSIONS} element={<Sessions />} />
                <Route path={ROUTES.PRIVATE.MISSION_CONTROL} element={<MissionControlView />} />
                <Route path={ROUTES.PRIVATE.WORKSPACE} element={<WorkspaceView />} />
                <Route path={ROUTES.PRIVATE.SETTINGS} element={<Settings />} />
                <Route path="/ai-operations" element={<AIOperations />} />
                <Route path="/consultations" element={<Consultations />} />
                <Route path="/consultations/:id" element={<Consultations />} />
                <Route path="*" element={<Navigate to={ROUTES.PRIVATE.DASHBOARD} replace />} />
              </Route>
            </Route>
          </Routes>
          <Toaster position="bottom-right" />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
