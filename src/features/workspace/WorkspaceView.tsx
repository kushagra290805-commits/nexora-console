import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { PageLayout } from '../../components/layout/PageLayout';
import { LoadingSpinner } from '../../components/feedback/Loading';
import { useSession } from '../../hooks/queries/useSessions';
import { BuilderWorkspace } from './BuilderWorkspace';
import { ROUTES } from '../../constants/routes';
import { useWebSocketStore } from '../../stores/webSocketStore';
import { AlertCircle } from 'lucide-react';

export const WorkspaceView = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { connect } = useWebSocketStore();
  
  const { data: session, isLoading, error } = useSession(sessionId || '');

  useEffect(() => {
    connect();
  }, [connect]);

  if (!sessionId) {
    navigate(ROUTES.PRIVATE.MISSION_CONTROL);
    return null;
  }

  if (isLoading) {
    return (
      <PageLayout>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
          <LoadingSpinner />
        </div>
      </PageLayout>
    );
  }

  if (error || !session) {
    return (
      <PageLayout>
        <div className="nx-empty-state nx-py-12">
          <AlertCircle size={48} className="text-danger opacity-50 nx-mb-4" />
          <h3 className="nx-empty-title">Session Not Found</h3>
          <p className="nx-empty-desc">The requested builder session could not be loaded or you do not have access.</p>
          <button className="nx-btn nx-btn-secondary nx-mt-4" onClick={() => navigate(ROUTES.PRIVATE.SESSIONS)}>
            Back to Sessions
          </button>
        </div>
      </PageLayout>
    );
  }

  return <BuilderWorkspace session={session} />;
};
